import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Privacy(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Privacy Policy / Villa Social' />
      <Link href='/'>
        <a className='text-sm font-bold text-main-accent hover:underline'>
          &larr; Back to Villa Social
        </a>
      </Link>
      <h1 className='mt-6 text-3xl font-extrabold'>Privacy Policy</h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        KM Music Group Ltd &middot; UK GDPR &amp; Data Protection Act 2018
      </p>
      <div className='mt-6 space-y-4 text-sm leading-relaxed'>
        <p>
          KM Music Group Ltd processes your Google sign-in details (name, email,
          profile image) and the posts, likes, and messages you create on Villa
          Social solely to operate the platform.
        </p>
        <p>
          Data is stored securely on Google Cloud / Firebase. We do not sell
          your personal data to third parties.
        </p>
        <p>
          Under UK GDPR, you have the right to access, correct, or delete your
          personal data at any time. To request data export or account
          deletion, email{' '}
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
