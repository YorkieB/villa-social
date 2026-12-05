import Link from 'next/link';
import { SEO } from '@components/common/seo';
import { openCookieSettings } from '@components/common/cookie-banner';

export default function Cookies(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Cookie Policy / Villa Social' />
      <Link href='/'>
        <a className='text-sm font-bold text-main-accent hover:underline'>
          &larr; Back to Villa Social
        </a>
      </Link>

      <h1 className='mt-6 text-3xl font-extrabold'>
        Villa Social Cookie Policy
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        K M Records Ltd (Registered in England and Wales, Company No. 17500487)
        &middot; Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ
        &middot; Effective December 2026
      </p>

      <div className='mt-8 space-y-8 text-sm leading-relaxed'>
        <section className='rounded-2xl border border-light-border bg-main-sidebar-background p-5 dark:border-dark-border'>
          <h2 className='text-base font-extrabold'>At a Glance</h2>
          <ul className='mt-3 list-disc space-y-2 pl-5 text-light-secondary dark:text-dark-secondary'>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                No ad-tracking cookies:
              </strong>{' '}
              Villa Social does not use third-party advertising or cross-site
              tracking cookies.
            </li>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                Strictly necessary, preferences &amp; optional analytics:
              </strong>{' '}
              We use essential browser storage to keep you signed in and
              protect your account, preference storage for your settings, and
              optional analytics only if you explicitly accept them.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>1. What Are Cookies &amp; Local Storage?</h2>
          <p>
            Cookies are small text files placed on your device by websites you
            visit. Modern web apps also use browser local storage and IndexedDB
            for similar purposes—such as keeping your session active and saving
            your interface preferences.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>2. How Villa Social Uses Them</h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>Strictly Necessary (Authentication &amp; Security):</strong>{' '}
              Used by Firebase Authentication and our security checks to keep
              you signed in, protect against unauthorised access, and prevent
              automated spam or abuse. Because these are essential to run the
              service, Villa Social cannot function properly without them.
            </li>
            <li>
              <strong>Preferences &amp; Functionality:</strong> Stored locally
              in your browser to remember your theme (light or dark), accent
              colour, feed preferences (such as Fair Feed and custom feeds),
              saved post drafts, and safety/age-check settings. You can adjust
              or clear these preferences at any time, free of charge, via
              in-app Settings or your browser controls.
            </li>
            <li>
              <strong>Optional Analytics (Consent-Based):</strong> Blocked by
              default unless you click &ldquo;Accept non-essential&rdquo; in our
              Cookie Banner. Used solely to understand aggregate feature usage
              and improve Villa Social. You can withdraw consent at any time
              using the button below.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>3. Third-Party Services</h2>
          <p>
            When you sign in with Google or view embedded media (such as GIFs),
            those providers may set their own strictly necessary or functional
            cookies under their own policies. We do not allow third-party ad
            networks to place tracking cookies on Villa Social.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>4. Managing Your Preferences</h2>
          <p>
            You can view, block, or clear cookies and site storage at any time
            through your browser settings, or update your non-essential cookie
            choice directly below. Please note that blocking or clearing
            essential authentication storage will sign you out of Villa Social.
          </p>
          <button
            type='button'
            onClick={openCookieSettings}
            className='rounded-xl border border-main-accent px-4 py-2 text-xs font-bold text-main-accent transition-colors hover:bg-main-accent/10'
          >
            Manage Cookie Preferences
          </button>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>5. Contact Us</h2>
          <p>
            If you have questions about this Cookie Policy or our{' '}
            <Link href='/privacy'>
              <a className='text-main-accent underline'>Privacy Policy</a>
            </Link>
            , email{' '}
            <a
              href='mailto:privacy@villasocial.app'
              className='text-main-accent underline'
            >
              privacy@villasocial.app
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
