import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Transparency(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Transparency Report / Villa Social' />
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <Link href='/'>
          <a className='text-sm font-bold text-main-accent hover:underline'>
            &larr; Back to Villa Social
          </a>
        </Link>
        <Link href='/help-center'>
          <a className='text-sm font-semibold text-light-secondary hover:text-main-accent hover:underline dark:text-dark-secondary'>
            Help Centre
          </a>
        </Link>
      </div>

      <h1 className='mt-6 text-3xl font-extrabold'>
        Villa Social Transparency &amp; Annual Safety Report
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        K M Records Ltd (Registered in England and Wales, Company No. 17500487)
        &middot; Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ
        &middot; Reporting Period: Launch Baseline (December 2026)
      </p>

      <div className='mt-8 space-y-8 text-sm leading-relaxed'>
        <section className='rounded-2xl border border-light-border bg-main-sidebar-background p-5 dark:border-dark-border'>
          <h2 className='text-base font-extrabold'>
            Our Commitment to Open Reporting
          </h2>
          <p className='mt-2 text-light-secondary dark:text-dark-secondary'>
            In line with our Online Safety Act 2023 duties and our{' '}
            <Link href='/rules'>
              <a className='text-main-accent underline'>Community Guidelines</a>
            </Link>
            , Villa Social publishes periodic safety, moderation, appeal, and
            legal-request metrics so members can see how we enforce our rules
            while protecting freedom of expression within the law.
          </p>
        </section>

        <section className='grid gap-3 sm:grid-cols-2'>
          <div className='rounded-2xl border border-light-border bg-main-sidebar-background p-4 dark:border-dark-border'>
            <p className='text-xs font-bold uppercase tracking-wide text-light-secondary dark:text-dark-secondary'>
              Intimate Image Takedown SLA
            </p>
            <p className='mt-1 text-2xl font-extrabold text-main-accent'>
              &le; 48 hours
            </p>
            <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
              Prioritised removal SLA under Online Safety Act 2023 s.10(3A).
            </p>
          </div>
          <div className='rounded-2xl border border-light-border bg-main-sidebar-background p-4 dark:border-dark-border'>
            <p className='text-xs font-bold uppercase tracking-wide text-light-secondary dark:text-dark-secondary'>
              Human Appeal Review Target
            </p>
            <p className='mt-1 text-2xl font-extrabold text-main-accent'>
              3&ndash;5 days
            </p>
            <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
              Independent human review for moderation and age-check appeals.
            </p>
          </div>
          <div className='rounded-2xl border border-light-border bg-main-sidebar-background p-4 dark:border-dark-border'>
            <p className='text-xs font-bold uppercase tracking-wide text-light-secondary dark:text-dark-secondary'>
              DPA 2018 s.164A Complaints Ack.
            </p>
            <p className='mt-1 text-2xl font-extrabold text-main-accent'>
              &le; 30 days
            </p>
            <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
              Data protection complaints acknowledged within 30 days.
            </p>
          </div>
          <div className='rounded-2xl border border-light-border bg-main-sidebar-background p-4 dark:border-dark-border'>
            <p className='text-xs font-bold uppercase tracking-wide text-light-secondary dark:text-dark-secondary'>
              Law Enforcement Requests
            </p>
            <p className='mt-1 text-2xl font-extrabold text-main-accent'>
              0 (Launch)
            </p>
            <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
              Requests disclosed only under valid legal process (see{' '}
              <Link href='/law-enforcement'>
                <a className='text-main-accent underline'>guidelines</a>
              </Link>
              ).
            </p>
          </div>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            Proactive Safety Controls Active at Launch
          </h2>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>
              Onboarding 16+ Date of Birth gate and default high-privacy
              settings for users aged 16&ndash;17.
            </li>
            <li>
              Automated scam, spam, link-safety, and Unicode homoglyph name
              checks, plus a 5-@mention cap per post.
            </li>
            <li>
              7-day new-account probation limits (bypassable via optional Yoti
              verification).
            </li>
            <li>
              Public non-logged-in reporting and moderation appeal forms in the{' '}
              <Link href='/help-center'>
                <a className='text-main-accent underline'>Help Centre</a>
              </Link>
              .
            </li>
          </ul>
        </section>

        <section className='space-y-2'>
          <h2 className='text-lg font-extrabold'>Contact &amp; Inquiries</h2>
          <p>
            Safety notices:{' '}
            <a
              href='mailto:safety@villasocial.app'
              className='text-main-accent underline'
            >
              safety@villasocial.app
            </a>{' '}
            &middot; Appeals:{' '}
            <a
              href='mailto:appeals@villasocial.app'
              className='text-main-accent underline'
            >
              appeals@villasocial.app
            </a>{' '}
            &middot; Legal:{' '}
            <a
              href='mailto:legal@villasocial.app'
              className='text-main-accent underline'
            >
              legal@villasocial.app
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
