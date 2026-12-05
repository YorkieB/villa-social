import { useState, useEffect } from 'react';
import Link from 'next/link';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { MainLayout } from '@components/layout/main-layout';
import { ProtectedLayout } from '@components/layout/common-layout';
import { MainHeader } from '@components/home/main-header';
import { SEO } from '@components/common/seo';
import { HeroIcon } from '@components/ui/hero-icon';
import { VillaShield } from '@components/user/user-name';
import { useAuth } from '@lib/context/auth-context';
import { loadAgeSafetyState } from '@lib/safety/age-safety';
import type { ShieldColor, ShieldEmblem } from '@components/user/user-name';
import type { ReactElement, ReactNode } from 'react';

type PlanId = 'free' | 'villa_plus' | 'villa_pro';

export type VillaSubscription = {
  planId: PlanId;
  planName: string;
  price: string;
  interval: 'monthly' | 'annual';
  status: 'active' | 'cancelled';
  startedAt: string;
  cancelledAt?: string;
};

export const SUBSCRIPTION_STORAGE_KEY = 'villa_social_subscription_v1';

const PLANS: {
  id: PlanId;
  name: string;
  monthly: string;
  annual: string;
  badge?: string;
  description: string;
  features: string[];
  cta: string;
}[] = [
  {
    id: 'free',
    name: 'Villa Free',
    monthly: '£0',
    annual: '£0',
    description: 'Everything you need to connect, share updates, and join Circles.',
    features: [
      'Post updates, polls, Reels, and GIFs',
      'Encrypted Direct Messages & Bookmarks',
      'Attach files up to 10 MB',
      'Join public & private Circles'
    ],
    cta: 'Current Plan'
  },
  {
    id: 'villa_plus',
    name: 'Villa+',
    monthly: '£4.99',
    annual: '£49',
    badge: 'Most Popular',
    description: 'For everyday members who want more freedom, reach, and customization.',
    features: [
      'Coloured Amber Villa+ Shield (customisable)',
      'Longer 1,000-character posts & 30-min edit window',
      'Attach files, videos & PDFs up to 50 MB',
      'Ad-free browsing & priority replies',
      'Custom Profile Status & Bookmark folders'
    ],
    cta: 'Upgrade to Villa+'
  },
  {
    id: 'villa_pro',
    name: 'Villa Pro',
    monthly: '£9.99',
    annual: '£99',
    badge: 'Creators & Communities',
    description: 'Built for writers, community leaders, and power creators.',
    features: [
      'Everything in Villa+ (plus Teal Pro Shield)',
      'Large media & document uploads up to 250 MB',
      'Publish subscriber-only Articles & private Circles',
      'Post & Article analytics + audience insights',
      'Featured creator placement on Villa Trends'
    ],
    cta: 'Go Villa Pro'
  }
];

export default function PremiumPage(): JSX.Element {
  const { user } = useAuth();
  const [annual, setAnnual] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('villa_plus');
  const [shieldColor, setShieldColor] = useState<ShieldColor>('amber');
  const [shieldEmblem, setShieldEmblem] = useState<ShieldEmblem>('star');
  const [isMinor16To17, setIsMinor16To17] = useState(false);
  const [guardianAuthorised, setGuardianAuthorised] = useState(false);
  const [immediateAccessConsent, setImmediateAccessConsent] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [activeSub, setActiveSub] = useState<VillaSubscription | null>(null);

  useEffect(() => {
    const localAge = loadAgeSafetyState().ageGroup;
    setIsMinor16To17(user?.ageGroup === 'under_18' || localAge === 'under_18');
    try {
      const savedSub = localStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
      if (savedSub) {
        setActiveSub(JSON.parse(savedSub) as VillaSubscription);
      }
      const saved = localStorage.getItem('villa_social_shield_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as {
          color?: ShieldColor;
          emblem?: ShieldEmblem;
        };
        if (parsed.color) setShieldColor(parsed.color);
        if (parsed.emblem) setShieldEmblem(parsed.emblem);
      }
    } catch {
      // ignore storage errors
    }
  }, [user?.ageGroup]);

  const saveShieldPref = (color: ShieldColor, emblem: ShieldEmblem): void => {
    setShieldColor(color);
    setShieldEmblem(emblem);
    try {
      localStorage.setItem(
        'villa_social_shield_v1',
        JSON.stringify({ color, emblem })
      );
    } catch {
      // ignore storage errors
    }
  };

  const selectedPlanObj =
    PLANS.find((p) => p.id === selectedPlan) ?? PLANS[1];
  const selectedPrice = annual
    ? selectedPlanObj.annual
    : selectedPlanObj.monthly;

  const handleSubscribe = async (
    planId: PlanId,
    planName: string
  ): Promise<void> => {
    if (planId === 'free') return;
    if (isMinor16To17 && !guardianAuthorised) {
      toast.error(
        'Parent or legal guardian authorisation is required for users aged 16–17.'
      );
      return;
    }
    if (!immediateAccessConsent) {
      toast.error(
        'Please tick the immediate access & 14-day cancellation acknowledgement first.'
      );
      return;
    }
    setSubscribing(true);
    let emailed = false;
    try {
      const res = await fetch('/api/billing/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'subscribe',
          planId,
          planName,
          price: selectedPrice,
          interval: annual ? 'annual' : 'monthly',
          userEmail: (user as { email?: string } | null)?.email,
          username: user?.username ?? 'member',
          immediateAccessConsent: true
        })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        checkoutUrl?: string;
        emailed?: boolean;
      };
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      emailed = Boolean(data.ok && data.emailed);
    } catch {
      // fallback to local subscription state if offline
    } finally {
      setSubscribing(false);
    }

    const sub: VillaSubscription = {
      planId,
      planName,
      price: selectedPrice,
      interval: annual ? 'annual' : 'monthly',
      status: 'active',
      startedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(sub));
    } catch {
      // ignore storage errors
    }
    setActiveSub(sub);
    toast.success(
      emailed
        ? `${planName} active! Confirmation email sent. Cancel anytime in Settings > Subscriptions.`
        : `${planName} (${selectedPrice}/${annual ? 'year' : 'month'}) active! Manage or cancel anytime in Settings > Subscriptions.`
    );
  };

  return (
    <>
      <SEO title='Villa+ Premium / Villa Social' />
      <main className='hover-animation flex min-h-screen min-w-0 flex-1 max-w-3xl flex-col overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background pb-16 shadow-sm dark:border-dark-border'>
        <MainHeader
          title='Villa+ Premium'
          useActionButton
          iconName='ArrowLeftIcon'
          tip='Back'
          action={() => window.history.back()}
          className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'
        >
          <div className='inline-flex shrink-0 rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
            <button
              type='button'
              onClick={() => setAnnual(false)}
              className={cn(
                'whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition-colors',
                !annual
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary dark:text-dark-secondary'
              )}
            >
              Monthly
            </button>
            <button
              type='button'
              onClick={() => setAnnual(true)}
              className={cn(
                'whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition-colors',
                annual
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary dark:text-dark-secondary'
              )}
            >
              Annual (Save 18%)
            </button>
          </div>
        </MainHeader>

        <div className='p-6'>
          <div className='rounded-2xl border border-main-accent/30 bg-main-accent/10 p-5'>
            <div className='flex items-center gap-2 text-main-accent'>
              <HeroIcon className='h-6 w-6' iconName='SparklesIcon' />
              <span className='text-xs font-extrabold uppercase tracking-wider'>
                Villa Social Membership
              </span>
            </div>
            <h2 className='mt-1 text-2xl font-extrabold text-light-primary dark:text-dark-primary'>
              Get more out of Villa Social
            </h2>
            <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
              Unlock longer posts, larger file uploads, custom Coloured Shields,
              ad-free browsing, and creator analytics across Villa Social.
            </p>
          </div>

          {isMinor16To17 && (
            <div className='mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs'>
              <p className='font-bold text-light-primary dark:text-dark-primary'>
                Parent / Legal Guardian Authorisation Required (Ages 16&ndash;17)
              </p>
              <p className='mt-1 text-light-secondary dark:text-dark-secondary'>
                Under our Terms of Service (Section 1), users aged 16&ndash;17
                may not purchase Paid Subscriptions unless a parent or legal
                guardian completes or expressly authorises the payment.
              </p>
              <label className='mt-3 flex cursor-pointer items-start gap-2.5 font-medium text-light-primary dark:text-dark-primary'>
                <input
                  type='checkbox'
                  checked={guardianAuthorised}
                  onChange={(e) => setGuardianAuthorised(e.target.checked)}
                  className='mt-0.5 h-4 w-4 shrink-0 accent-main-accent'
                />
                <span>
                  I confirm a parent or legal guardian is completing or has
                  expressly authorised this payment and accepts responsibility
                  for it.
                </span>
              </label>
            </div>
          )}

          <div className='mt-6 grid gap-4 md:grid-cols-3'>
            {PLANS.map((plan) => {
              const isSelected = selectedPlan === plan.id;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={cn(
                    'flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-all',
                    isSelected
                      ? 'border-main-accent bg-main-background/70 shadow-sm ring-2 ring-main-accent/20'
                      : 'border-light-border bg-main-background/30 hover:border-main-accent/40 dark:border-dark-border'
                  )}
                >
                  <div>
                    <div className='flex items-center justify-between gap-2'>
                      <h3 className='text-lg font-extrabold'>{plan.name}</h3>
                      {plan.badge && (
                        <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 text-[11px] font-bold text-main-accent'>
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p className='mt-2 text-3xl font-black'>
                      {annual ? plan.annual : plan.monthly}
                      <span className='text-xs font-medium text-light-secondary dark:text-dark-secondary'>
                        {plan.id === 'free'
                          ? ''
                          : annual
                          ? ' / year'
                          : ' / month'}
                      </span>
                    </p>
                    <p className='mt-2 text-xs text-light-secondary dark:text-dark-secondary'>
                      {plan.description}
                    </p>
                    <ul className='mt-4 space-y-2 text-xs'>
                      {plan.features.map((f) => (
                        <li key={f} className='flex items-start gap-2'>
                          <HeroIcon
                            className='h-4 w-4 shrink-0 text-emerald-600'
                            iconName='CheckCircleIcon'
                          />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type='button'
                    disabled={plan.id === 'free'}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlan(plan.id);
                    }}
                    className={cn(
                      'mt-5 w-full rounded-xl px-4 py-2.5 text-xs font-bold transition-all',
                      plan.id === 'free'
                        ? 'border border-light-border text-light-secondary opacity-60 dark:border-dark-border'
                        : isSelected
                        ? 'bg-main-accent text-white shadow-sm hover:brightness-110'
                        : 'border border-main-accent text-main-accent hover:bg-main-accent/10'
                    )}
                  >
                    {plan.id === 'free'
                      ? plan.cta
                      : isSelected
                      ? `Selected: ${plan.name}`
                      : `Select ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Pre-Contract Summary & Checkout (DMCCA 2024 & CCR 2013) */}
          {selectedPlanObj.id !== 'free' && (
            <section
              aria-label='Pre-contract summary and checkout'
              className='mt-6 rounded-2xl border border-main-accent/40 bg-main-background/70 p-5'
            >
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Pre-Contract Summary &amp; Checkout
                </h3>
                {activeSub?.status === 'active' && (
                  <span className='rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400'>
                    Active: {activeSub.planName} ({activeSub.price}/
                    {activeSub.interval === 'annual' ? 'yr' : 'mo'})
                  </span>
                )}
              </div>

              <dl className='mt-3 grid gap-2 text-xs text-light-secondary dark:text-dark-secondary sm:grid-cols-2'>
                <div>
                  <dt className='font-bold text-light-primary dark:text-dark-primary'>
                    Total Price
                  </dt>
                  <dd>
                    {selectedPlanObj.name} &mdash;{' '}
                    <strong>
                      {selectedPrice} / {annual ? 'year' : 'month'}
                    </strong>{' '}
                    (GBP; K M Records Ltd is not VAT-registered)
                  </dd>
                </div>
                <div>
                  <dt className='font-bold text-light-primary dark:text-dark-primary'>
                    Renewal &amp; Reminders
                  </dt>
                  <dd>
                    Auto-renews {annual ? 'annually' : 'monthly'} until
                    cancelled. Renewal reminders sent before annual renewals and
                    every 6 months.
                  </dd>
                </div>
                <div>
                  <dt className='font-bold text-light-primary dark:text-dark-primary'>
                    14-Day Cooling-Off Right
                  </dt>
                  <dd>
                    Cancel within 14 days for a refund minus a pro-rata amount
                    for days supplied.
                  </dd>
                </div>
                <div>
                  <dt className='font-bold text-light-primary dark:text-dark-primary'>
                    How to Cancel Anytime
                  </dt>
                  <dd>
                    Online in one step via{' '}
                    <Link href='/settings'>
                      <a className='font-semibold text-main-accent underline'>
                        Account Settings &gt; Subscriptions
                      </a>
                    </Link>{' '}
                    or email{' '}
                    <a
                      href='mailto:support@villasocial.app'
                      className='font-semibold text-main-accent underline'
                    >
                      support@villasocial.app
                    </a>
                    .
                  </dd>
                </div>
                <div>
                  <dt className='font-bold text-light-primary dark:text-dark-primary'>
                    Minimum Commitment &amp; Payment
                  </dt>
                  <dd>
                    {annual ? '12 months (annual)' : '1 month (monthly)'},
                    subject to your 14-day cooling-off right. Accepted methods:
                    major debit/credit cards (Apple Pay / Google Pay where
                    supported).
                  </dd>
                </div>
                <div>
                  <dt className='font-bold text-light-primary dark:text-dark-primary'>
                    Complaints &amp; Trader Details
                  </dt>
                  <dd>
                    Operated by K M Records Ltd (Company No. 17500487).
                    Complaints:{' '}
                    <a
                      href='mailto:complaints@villasocial.app'
                      className='font-semibold text-main-accent underline'
                    >
                      complaints@villasocial.app
                    </a>{' '}
                    (see{' '}
                    <Link href='/terms'>
                      <a className='font-semibold text-main-accent underline'>
                        Terms Section 7
                      </a>
                    </Link>
                    ).
                  </dd>
                </div>
              </dl>

              <div className='mt-4 space-y-2 border-t border-light-border pt-3 text-xs dark:border-dark-border'>
                <label className='flex cursor-pointer items-start gap-2.5 font-medium text-light-primary dark:text-dark-primary'>
                  <input
                    type='checkbox'
                    checked={immediateAccessConsent}
                    onChange={(e) =>
                      setImmediateAccessConsent(e.target.checked)
                    }
                    className='mt-0.5 h-4 w-4 shrink-0 accent-main-accent'
                  />
                  <span>
                    I request immediate access to my paid membership and
                    understand I can still cancel within 14 days for a pro-rata
                    refund.
                  </span>
                </label>
                <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                  Note: For one-off virtual items (digital content), the 14-day
                  cancellation right ends once immediate download/access begins
                  with your express consent.
                </p>
              </div>

              <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
                <div className='flex flex-wrap items-center gap-3'>
                  <button
                    type='button'
                    disabled={subscribing}
                    onClick={() =>
                      void handleSubscribe(selectedPlanObj.id, selectedPlanObj.name)
                    }
                    className='rounded-xl bg-main-accent px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all hover:brightness-110 disabled:opacity-60'
                  >
                    {subscribing ? 'Processing...' : 'Subscribe and Pay'}
                  </button>
                  <span className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                    {selectedPrice} / {annual ? 'year' : 'month'}
                  </span>
                </div>
                <Link href='/settings'>
                  <a className='text-xs font-semibold text-main-accent hover:underline'>
                    Manage or cancel in Settings &rarr;
                  </a>
                </Link>
              </div>
            </section>
          )}

          {/* Customisable Coloured Shields Showcase */}
          <div className='mt-6 rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div>
                <p className='text-xs font-extrabold text-light-primary dark:text-dark-primary'>
                  Customise Your Coloured Shield
                </p>
                <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                  Pick any shield colour and choose what sits in the middle.
                </p>
              </div>
              <div className='inline-flex items-center gap-2 rounded-full border border-light-border bg-main-sidebar-background px-3 py-1.5 text-xs font-bold dark:border-dark-border'>
                <span>Preview:</span>
                <VillaShield
                  color={shieldColor}
                  emblem={shieldEmblem}
                  className='h-6 w-6'
                />
                <span className='capitalize'>
                  {shieldColor} · {shieldEmblem}
                </span>
              </div>
            </div>

            <div className='mt-3 grid gap-3 sm:grid-cols-2'>
              <div>
                <p className='mb-1.5 text-[11px] font-bold uppercase tracking-wide text-light-secondary dark:text-dark-secondary'>
                  1. Shield Colour
                </p>
                <div className='flex flex-wrap gap-1.5'>
                  {(
                    [
                      ['amber', 'Amber'],
                      ['teal', 'Teal'],
                      ['purple', 'Purple'],
                      ['rose', 'Rose']
                    ] as const
                  ).map(([color, label]) => (
                    <button
                      key={color}
                      type='button'
                      onClick={() => saveShieldPref(color, shieldEmblem)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                        shieldColor === color
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border bg-main-sidebar-background dark:border-dark-border'
                      )}
                    >
                      <VillaShield
                        color={color}
                        emblem={shieldEmblem}
                        className='h-4 w-4'
                      />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className='mb-1.5 text-[11px] font-bold uppercase tracking-wide text-light-secondary dark:text-dark-secondary'>
                  2. Centre Emblem
                </p>
                <div className='flex flex-wrap gap-1.5'>
                  {(
                    [
                      ['star', 'Star'],
                      ['rose', 'Rose'],
                      ['heart', 'Heart'],
                      ['crown', 'Crown'],
                      ['bolt', 'Bolt'],
                      ['wave', 'Wave']
                    ] as const
                  ).map(([emblem, label]) => (
                    <button
                      key={emblem}
                      type='button'
                      onClick={() => saveShieldPref(shieldColor, emblem)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                        shieldEmblem === emblem
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border bg-main-sidebar-background dark:border-dark-border'
                      )}
                    >
                      <VillaShield
                        color={shieldColor}
                        emblem={emblem}
                        className='h-4 w-4'
                      />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <p className='mt-6 text-center text-xs text-light-secondary dark:text-dark-secondary'>
            Cancel anytime. By subscribing you agree to Villa Social&apos;s{' '}
            <Link href='/terms'>
              <a className='text-main-accent underline'>Terms of Service</a>
            </Link>
            .
          </p>
        </div>
      </main>
    </>
  );
}

PremiumPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>{page}</MainLayout>
  </ProtectedLayout>
);
