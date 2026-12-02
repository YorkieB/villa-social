import { useState } from 'react';
import Link from 'next/link';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { MainLayout } from '@components/layout/main-layout';
import { ProtectedLayout } from '@components/layout/common-layout';
import { MainHeader } from '@components/home/main-header';
import { SEO } from '@components/common/seo';
import { HeroIcon } from '@components/ui/hero-icon';
import type { ReactElement, ReactNode } from 'react';

type PlanId = 'free' | 'villa_plus' | 'studio_pro';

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
    description: 'Join the Villa Lounge, post updates, and tune into KM Radio.',
    features: [
      'Post notes, polls, and GIFs',
      'Direct messages & Bookmarks',
      'Attach files up to 10 MB',
      'Standard KM Radio UK stream'
    ],
    cta: 'Current Plan'
  },
  {
    id: 'villa_plus',
    name: 'Villa+',
    monthly: '£4.99',
    annual: '£49',
    badge: 'Most Popular',
    description: 'For music fans & community regulars who want more.',
    features: [
      'Verified amber Villa+ badge',
      'Attach files, stems & PDFs up to 50 MB',
      'Ad-free HD KM Radio UK stream',
      'Custom Studio Status & priority replies',
      'Longer 560-character posts & edits'
    ],
    cta: 'Upgrade to Villa+'
  },
  {
    id: 'studio_pro',
    name: 'Studio Pro',
    monthly: '£9.99',
    annual: '£99',
    badge: 'Artists & Creators',
    description: 'Built for independent musicians, bands, and labels.',
    features: [
      'Everything in Villa+',
      'Attach uncompressed WAV stems & press kits (250 MB)',
      'Featured Artist placement on Villa Trends',
      'Direct KM Radio airplay submission badge',
      'Post analytics & fan insights'
    ],
    cta: 'Go Studio Pro'
  }
];

export default function PremiumPage(): JSX.Element {
  const [annual, setAnnual] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('villa_plus');

  const handleSubscribe = (planName: string): void => {
    toast.success(
      `${planName} selected! Connect Stripe Checkout in production to activate billing.`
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
          className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
        >
          <div className='inline-flex rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
            <button
              type='button'
              onClick={() => setAnnual(false)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-bold transition-colors',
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
                'rounded-full px-3 py-1 text-xs font-bold transition-colors',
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
              Support independent music &amp; unlock studio tools
            </h2>
            <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
              Share bigger audio files &amp; PDFs, stand out with a verified
              amber badge, and back KM Music Group artists directly.
            </p>
          </div>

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
                      handleSubscribe(plan.name);
                    }}
                    className={cn(
                      'mt-5 w-full rounded-xl px-4 py-2.5 text-xs font-bold transition-all',
                      plan.id === 'free'
                        ? 'border border-light-border text-light-secondary opacity-60 dark:border-dark-border'
                        : 'bg-main-accent text-white shadow-sm hover:brightness-110'
                    )}
                  >
                    {plan.cta}
                  </button>
                </div>
              );
            })}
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
