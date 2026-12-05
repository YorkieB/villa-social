import Link from 'next/link';
import { openCookieSettings } from '@components/common/cookie-banner';

export function AsideFooter(): JSX.Element {
  return (
    <footer
      className='sticky top-16 flex flex-col gap-2 text-center text-xs
                 text-light-secondary dark:text-dark-secondary'
    >
      <nav
        aria-label='Legal and help links'
        className='flex flex-wrap items-center justify-center gap-x-3 gap-y-1'
      >
        <Link href='/terms'>
          <a className='hover:text-main-accent hover:underline'>
            Terms of Service
          </a>
        </Link>
        <Link href='/rules'>
          <a className='hover:text-main-accent hover:underline'>
            Community Guidelines
          </a>
        </Link>
        <Link href='/privacy'>
          <a className='hover:text-main-accent hover:underline'>
            Privacy Policy
          </a>
        </Link>
        <Link href='/cookies'>
          <a className='hover:text-main-accent hover:underline'>
            Cookie Notice
          </a>
        </Link>
        <Link href='/help-center'>
          <a className='hover:text-main-accent hover:underline'>
            Safety &amp; Help Centre
          </a>
        </Link>
        <Link href='/accessibility'>
          <a className='hover:text-main-accent hover:underline'>
            Accessibility
          </a>
        </Link>
        <button
          type='button'
          onClick={openCookieSettings}
          className='hover:text-main-accent hover:underline'
        >
          Cookie Settings
        </button>
      </nav>
      <p className='leading-relaxed'>
        &copy; 2026 K M Records Ltd &middot; Registered in England and Wales
        &middot; Company No. 17500487
      </p>
      <p className='leading-relaxed'>
        Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ &middot;{' '}
        <a
          href='mailto:support@villasocial.app'
          className='hover:text-main-accent hover:underline'
        >
          support@villasocial.app
        </a>{' '}
        &middot; Not VAT-registered
      </p>
    </footer>
  );
}
