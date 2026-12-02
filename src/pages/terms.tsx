import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Terms(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Terms of Service / Villa Social' />
      <Link href='/'>
        <a className='text-sm font-bold text-main-accent hover:underline'>
          &larr; Back to Villa Social
        </a>
      </Link>
      <h1 className='mt-6 text-3xl font-extrabold'>Terms of Service</h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        KM Music Group Ltd &middot; Effective 2 December 2026
      </p>
      <div className='mt-6 space-y-4 text-sm leading-relaxed'>
        <p>
          Welcome to Villa Social, operated by KM Music Group Ltd (England &amp;
          Wales). By creating an account or posting content, you agree to treat
          other members respectfully and comply with applicable UK law.
        </p>
        <p>
          You must not post unlawful, abusive, harassing, defamatory, or
          infringing content. We reserve the right to remove content or suspend
          accounts that breach these Terms or UK Online Safety obligations.
        </p>
        <p>
          You retain ownership of the posts and media you share, while granting
          KM Music Group Ltd a non-exclusive licence to display them within
          Villa Social. For support or takedown notices, contact{' '}
          <a
            href='mailto:hello@kmrecords.uk'
            className='text-main-accent underline'
          >
            hello@kmrecords.uk
          </a>
          .
        </p>
      </div>
    </main>
  );
}
