import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Rules(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Community Guidelines / Villa Social' />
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
        Villa Social Community Guidelines
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        K M Records Ltd (Registered in England and Wales, Company No. 17500487)
        &middot; Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ
        &middot; Effective December 2026
      </p>

      <div className='mt-8 space-y-8 text-sm leading-relaxed'>
        <section className='rounded-2xl border border-light-border bg-main-sidebar-background p-5 dark:border-dark-border'>
          <h2 className='text-base font-extrabold'>Core Principles</h2>
          <p className='mt-2 text-light-secondary dark:text-dark-secondary'>
            Villa Social (<code>villasocial.app</code>) is built for open
            conversation within the law. These Community Guidelines work
            alongside our{' '}
            <Link href='/terms'>
              <a className='text-main-accent underline'>Terms of Service</a>
            </Link>{' '}
            and reflect our statutory safety duties under the UK Online Safety
            Act 2023.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>1. Minimum Age (16+)</h2>
          <p>
            You must be at least <strong>16 years old</strong> to use Villa
            Social. Accounts reasonably believed to belong to someone under 16
            will be suspended. Users aged 16&ndash;17 receive enhanced privacy
            and safety defaults.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            2. Zero Tolerance for Illegal Content
          </h2>
          <p>
            You must never post, share, or link to illegal content, including
            terrorism content, Child Sexual Exploitation and Abuse (CSEA),
            non-consensual intimate images, fraud, harassment/stalking,
            incitement to violence or hatred, human trafficking, or unlawful
            drugs/weapons offences. Non-consensual intimate image reports are
            taken down as soon as reasonably practicable and no later than{' '}
            <strong>48 hours</strong> after receipt.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            3. Protection of Young People (16&ndash;17)
          </h2>
          <p>
            Pornographic content and content encouraging or instructing
            suicide, self-injury, or eating disorders are strictly prohibited
            across the entire platform. Hateful abuse, bullying, graphic
            violence, animal cruelty, and dangerous stunts are also prohibited
            or restricted to protect under-18 users.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            4. Authenticity, Impersonation &amp; Bots
          </h2>
          <p>
            Do not impersonate real people, brands, or organisations in a
            misleading way. Parody, commentary, and automated bot accounts must
            clearly label themselves in their bio or display name.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>5. Reporting &amp; Appeals</h2>
          <p>
            To report illegal or harmful content, use the in-app report menu or
            email{' '}
            <a
              href='mailto:safety@villasocial.app'
              className='text-main-accent underline'
            >
              safety@villasocial.app
            </a>
            . To appeal a moderation decision or age assessment, visit the{' '}
            <Link href='/help-center'>
              <a className='text-main-accent underline'>Help Centre</a>
            </Link>{' '}
            or email{' '}
            <a
              href='mailto:appeals@villasocial.app'
              className='text-main-accent underline'
            >
              appeals@villasocial.app
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
