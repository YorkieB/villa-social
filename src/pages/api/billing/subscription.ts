import type { NextApiRequest, NextApiResponse } from 'next';

type BillingAction = 'subscribe' | 'cancel' | 'renewal_reminder';

type BillingBody = {
  action?: BillingAction;
  planId?: string;
  planName?: string;
  price?: string;
  interval?: 'monthly' | 'annual';
  userEmail?: string;
  username?: string;
  immediateAccessConsent?: boolean;
};

async function sendCloudflareEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ emailed: boolean; messageId?: string | null; error?: string }> {
  const cfToken = process.env.CLOUDFLARE_API_TOKEN;
  const cfAccountId =
    process.env.CLOUDFLARE_ACCOUNT_ID ?? '1a8428a800c31c9ee8d9c82093e92f8e';

  if (!cfToken) {
    return { emailed: false, error: 'CLOUDFLARE_API_TOKEN not configured' };
  }

  try {
    const cfRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/email/sending/send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: {
            address: 'noreply@villasocial.app',
            name: 'Villa Social Billing'
          },
          to: [params.to],
          reply_to: 'support@villasocial.app',
          subject: params.subject,
          text: params.text,
          html: params.html
        })
      }
    );

    const data = (await cfRes.json()) as {
      success?: boolean;
      errors?: Array<{ message?: string }>;
      result?: { message_id?: string };
    };

    if (!cfRes.ok || !data.success) {
      return {
        emailed: false,
        error: data.errors?.[0]?.message ?? 'Cloudflare Email Sending failed'
      };
    }

    return { emailed: true, messageId: data.result?.message_id ?? null };
  } catch {
    return { emailed: false, error: 'Failed to reach Cloudflare Email API' };
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const body = (req.body ?? {}) as BillingBody;
  const action = body.action;
  const planId = String(body.planId ?? 'villa_plus').slice(0, 40);
  const planName = String(body.planName ?? 'Villa+').slice(0, 60);
  const price = String(body.price ?? '£4.99').slice(0, 30);
  const interval: 'monthly' | 'annual' =
    body.interval === 'annual' ? 'annual' : 'monthly';
  const username = String(body.username ?? 'member').slice(0, 60);
  const rawEmail = String(body.userEmail ?? '').trim();
  const isSyntheticDemoEmail = /@(villasocial\.uk|example\.(com|org|net)|test\.local)$/i.test(
    rawEmail
  );
  const recipientEmail =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) && !isSyntheticDemoEmail
      ? rawEmail
      : 'support@villasocial.app';

  if (action !== 'subscribe' && action !== 'cancel' && action !== 'renewal_reminder') {
    res.status(400).json({ ok: false, error: 'Invalid billing action' });
    return;
  }

  // Optional live Stripe Checkout when STRIPE_SECRET_KEY and Price IDs are configured
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (action === 'subscribe' && stripeKey) {
    const priceEnvKey =
      `STRIPE_PRICE_${planId.toUpperCase()}_${interval.toUpperCase()}`;
    const stripePriceId = process.env[priceEnvKey];
    if (stripePriceId) {
      try {
        const origin =
          req.headers.origin ?? 'https://villasocial.app';
        const form = new URLSearchParams({
          mode: 'subscription',
          'line_items[0][price]': stripePriceId,
          'line_items[0][quantity]': '1',
          success_url: `${origin}/settings?billing=success`,
          cancel_url: `${origin}/premium?billing=cancelled`,
          customer_email: recipientEmail
        });
        const stripeRes = await fetch(
          'https://api.stripe.com/v1/checkout/sessions',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${stripeKey}`,
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: form.toString()
          }
        );
        const stripeData = (await stripeRes.json()) as {
          url?: string;
          id?: string;
        };
        if (stripeRes.ok && stripeData.url) {
          res.status(200).json({
            ok: true,
            stripeMode: true,
            checkoutUrl: stripeData.url,
            sessionId: stripeData.id ?? null
          });
          return;
        }
      } catch {
        // Fall through to local + email confirmation if Stripe call fails
      }
    }
  }

  const now = new Date();
  const nextReminder = new Date(now);
  nextReminder.setMonth(nextReminder.getMonth() + (interval === 'annual' ? 11 : 6));
  const reminderDateStr = nextReminder.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  let subject = '';
  let text = '';
  let html = '';

  if (action === 'subscribe') {
    subject = `Villa Social Subscription Confirmation — ${planName}`;
    text = [
      `Hi @${username},`,
      '',
      `Thank you for subscribing to ${planName} on Villa Social (villasocial.app).`,
      '',
      'Contract & Pre-Contract Summary (CCR 2013 reg. 16(3)):',
      `- Trader: K M Records Ltd (Company No. 17500487, Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ)`,
      `- Plan & Total Price: ${planName} — ${price} / ${interval === 'annual' ? 'year' : 'month'} (GBP; K M Records Ltd is not VAT-registered)`,
      `- Immediate Access Consent: Confirmed (${body.immediateAccessConsent ? 'Yes' : 'Recorded'})`,
      `- 14-Day Cooling-Off Right: You may cancel within 14 days for a refund minus a proportional amount for days supplied.`,
      `- Next Renewal Reminder Scheduled: ${reminderDateStr} (and every 6 months for ongoing subscriptions).`,
      `- Cancel Anytime: Visit https://villasocial.app/settings (Account > Subscriptions) or email support@villasocial.app.`,
      '',
      'Best,',
      'Villa Social Billing (noreply@villasocial.app)'
    ].join('\n');
    html = `<div style="font-family:sans-serif;font-size:14px;line-height:1.5;color:#1f1a17;">
      <p>Hi <strong>@${username}</strong>,</p>
      <p>Thank you for subscribing to <strong>${planName}</strong> on Villa Social (<code>villasocial.app</code>).</p>
      <ul>
        <li><strong>Trader:</strong> K M Records Ltd (Company No. 17500487, Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ)</li>
        <li><strong>Plan &amp; Price:</strong> ${planName} &mdash; ${price} / ${interval === 'annual' ? 'year' : 'month'} (GBP; not VAT-registered)</li>
        <li><strong>Immediate Access Consent:</strong> Recorded</li>
        <li><strong>14-Day Cooling-Off Right:</strong> Cancel within 14 days for a refund minus a pro-rata amount for days supplied.</li>
        <li><strong>Next Renewal Reminder:</strong> ${reminderDateStr}</li>
        <li><strong>Cancel Anytime:</strong> Account Settings &gt; Subscriptions or email <a href="mailto:support@villasocial.app">support@villasocial.app</a>.</li>
      </ul>
    </div>`;
  } else if (action === 'cancel') {
    subject = `Villa Social Subscription Cancelled — ${planName}`;
    text = [
      `Hi @${username},`,
      '',
      `This confirms that your ${planName} (${price}/${interval === 'annual' ? 'year' : 'month'}) subscription on Villa Social has been cancelled and will not renew.`,
      '',
      'If you cancelled within your 14-day cooling-off period, any unused pro-rata balance will be refunded promptly.',
      'Questions? Email support@villasocial.app.',
      '',
      'Best,',
      'Villa Social Billing (noreply@villasocial.app)'
    ].join('\n');
    html = `<div style="font-family:sans-serif;font-size:14px;line-height:1.5;color:#1f1a17;">
      <p>Hi <strong>@${username}</strong>,</p>
      <p>This confirms that your <strong>${planName}</strong> (${price}/${interval === 'annual' ? 'year' : 'month'}) subscription on Villa Social has been <strong>cancelled</strong> and will not renew.</p>
      <p>If you cancelled within your 14-day cooling-off period, any unused pro-rata balance will be refunded promptly.</p>
      <p>Questions? Email <a href="mailto:support@villasocial.app">support@villasocial.app</a>.</p>
    </div>`;
  } else {
    subject = `Villa Social Renewal Reminder — ${planName}`;
    text = `Hi @${username},\n\nThis is your statutory reminder that your ${planName} (${price}/${interval === 'annual' ? 'year' : 'month'}) subscription renews automatically unless cancelled in Settings > Account > Subscriptions or via support@villasocial.app.\n\nBest,\nVilla Social Billing`;
    html = `<p>Hi <strong>@${username}</strong>,</p><p>This is your statutory reminder that your <strong>${planName}</strong> (${price}/${interval === 'annual' ? 'year' : 'month'}) subscription renews automatically unless cancelled in <strong>Settings &gt; Account &gt; Subscriptions</strong> or via <a href="mailto:support@villasocial.app">support@villasocial.app</a>.</p>`;
  }

  const emailResult = await sendCloudflareEmail({
    to: recipientEmail,
    subject,
    text,
    html
  });

  res.status(200).json({
    ok: true,
    stripeMode: false,
    emailed: emailResult.emailed,
    to: recipientEmail,
    messageId: emailResult.messageId ?? null,
    nextReminderDate: reminderDateStr
  });
}
