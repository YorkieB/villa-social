import type { NextApiRequest, NextApiResponse } from 'next';

const ALLOWED_RECIPIENTS = new Set([
  'support@villasocial.app',
  'safety@villasocial.app',
  'appeals@villasocial.app',
  'legal@villasocial.app',
  'copyright@villasocial.app',
  'trademarks@villasocial.app',
  'privacy@villasocial.app'
]);

type SendSupportBody = {
  ticketId?: string;
  topic?: string;
  subject?: string;
  details?: string;
  targetUrl?: string;
  contactEmail?: string;
  routedTo?: string;
  slaBadge?: string;
  username?: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const body = (req.body ?? {}) as SendSupportBody;
  const ticketId = String(body.ticketId ?? `VS-${Date.now()}`).slice(0, 32);
  const topic = String(body.topic ?? 'Account & Login').slice(0, 120);
  const subject = String(body.subject ?? '').trim().slice(0, 200);
  const details = String(body.details ?? '').trim().slice(0, 5000);
  const targetUrl = String(body.targetUrl ?? '').trim().slice(0, 500);
  const contactEmail = String(body.contactEmail ?? '').trim().slice(0, 200);
  const username = String(body.username ?? 'guest').trim().slice(0, 60);
  const slaBadge = String(body.slaBadge ?? '').trim().slice(0, 80);
  const requestedTo = String(body.routedTo ?? 'support@villasocial.app')
    .trim()
    .toLowerCase();

  if (!subject || !details) {
    res.status(400).json({ ok: false, error: 'Subject and details are required' });
    return;
  }

  const toEmail = ALLOWED_RECIPIENTS.has(requestedTo)
    ? requestedTo
    : 'support@villasocial.app';

  const cfToken = process.env.CLOUDFLARE_API_TOKEN;
  const cfAccountId =
    process.env.CLOUDFLARE_ACCOUNT_ID ?? '1a8428a800c31c9ee8d9c82093e92f8e';

  if (!cfToken) {
    res.status(200).json({
      ok: true,
      emailed: false,
      to: toEmail,
      message: 'Saved locally (add CLOUDFLARE_API_TOKEN in .env.local to send live emails).'
    });
    return;
  }

  const emailSubject = `[${ticketId}]${slaBadge ? ` [${slaBadge}]` : ''} ${topic}: ${subject}`;
  const textLines = [
    `Ticket ID: ${ticketId}`,
    `Topic: ${topic}`,
    slaBadge ? `SLA / Priority: ${slaBadge}` : null,
    `Submitted by: @${username}`,
    contactEmail ? `Contact Email: ${contactEmail}` : null,
    targetUrl ? `Target URL / Handle: ${targetUrl}` : null,
    '',
    'Details:',
    details
  ]
    .filter((l): l is string => l !== null)
    .join('\n');

  const escapeHtml = (s: string): string =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `
    <div style="font-family:sans-serif;font-size:14px;line-height:1.5;color:#1f1a17;">
      <p><strong>Ticket ID:</strong> ${escapeHtml(ticketId)}</p>
      <p><strong>Topic:</strong> ${escapeHtml(topic)}</p>
      ${slaBadge ? `<p><strong>SLA / Priority:</strong> ${escapeHtml(slaBadge)}</p>` : ''}
      <p><strong>Submitted by:</strong> @${escapeHtml(username)}</p>
      ${contactEmail ? `<p><strong>Contact Email:</strong> ${escapeHtml(contactEmail)}</p>` : ''}
      ${targetUrl ? `<p><strong>Target URL / Handle:</strong> ${escapeHtml(targetUrl)}</p>` : ''}
      <hr style="border:none;border-top:1px solid #e5dfd5;margin:12px 0;" />
      <p style="white-space:pre-wrap;">${escapeHtml(details)}</p>
    </div>
  `.trim();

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
          from: { address: 'noreply@villasocial.app', name: 'Villa Social Help Centre' },
          to: [toEmail],
          ...(contactEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
            ? { reply_to: contactEmail }
            : {}),
          subject: emailSubject,
          text: textLines,
          html
        })
      }
    );

    const data = (await cfRes.json()) as {
      success?: boolean;
      errors?: Array<{ message?: string }>;
      result?: { message_id?: string };
    };

    if (!cfRes.ok || !data.success) {
      res.status(502).json({
        ok: false,
        error:
          data.errors?.[0]?.message ?? 'Cloudflare Email Sending request failed'
      });
      return;
    }

    res.status(200).json({
      ok: true,
      emailed: true,
      to: toEmail,
      messageId: data.result?.message_id ?? null
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: 'Failed to reach Cloudflare Email Sending API'
    });
  }
}
