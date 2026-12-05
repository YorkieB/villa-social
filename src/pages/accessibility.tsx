import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Accessibility(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Accessibility / Villa Social' />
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
        Accessibility at Villa Social
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        K M Records Ltd (Registered in England and Wales, Company No. 17500487)
        &middot; Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ
        &middot; Updated December 2026
      </p>

      <div className='mt-8 space-y-6 text-sm leading-relaxed'>
        <p>
          We want everyone to be able to read, post, and connect comfortably on
          Villa Social (<code>villasocial.app</code>).
        </p>

        <section className='space-y-2'>
          <h2 className='text-lg font-extrabold'>
            Built-In Display &amp; Accessibility Controls
          </h2>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>
              <strong>Background Themes:</strong> Default (Light), Dim, and
              Lights out (Dark) modes in{' '}
              <Link href='/settings'>
                <a className='text-main-accent underline'>
                  Settings &gt; Display &amp; Accessibility
                </a>
              </Link>
              .
            </li>
            <li>
              <strong>Font Size Scaling:</strong> Small, Default, Large, and
              Extra Large text sizing across the interface.
            </li>
            <li>
              <strong>High Contrast &amp; Reduce Motion:</strong> Dedicated
              toggles to boost border/text contrast and limit animations.
            </li>
            <li>
              <strong>Image ALT Text Reminders:</strong> Prompts to add image
              descriptions when uploading photos.
            </li>
          </ul>
        </section>

        <section className='space-y-2'>
          <h2 className='text-lg font-extrabold'>Feedback &amp; Support</h2>
          <p>
            If you encounter any accessibility barrier or need content in an
            alternative format, please email{' '}
            <a
              href='mailto:support@villasocial.app'
              className='text-main-accent underline'
            >
              support@villasocial.app
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
