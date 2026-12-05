import Link from 'next/link';
import { openCookieSettings } from '@components/common/cookie-banner';

export function LoginFooter(): JSX.Element {
  return (
    <footer
      className='flex flex-col items-center justify-center gap-2 border-t border-zinc-900 px-4 py-4 text-center text-xs text-zinc-500'
      style={{ backgroundColor: '#0b0b10' }}
    >
      <nav
        aria-label='Legal and help links'
        className='flex flex-wrap items-center justify-center gap-x-5 gap-y-2'
      >
        <Link href='/terms'>
          <a className='hover:text-amber-400'>Terms of Service</a>
        </Link>
        <Link href='/rules'>
          <a className='hover:text-amber-400'>Community Guidelines</a>
        </Link>
        <Link href='/privacy'>
          <a className='hover:text-amber-400'>Privacy Policy</a>
        </Link>
        <Link href='/cookies'>
          <a className='hover:text-amber-400'>Cookie Notice</a>
        </Link>
        <Link href='/help-center'>
          <a className='hover:text-amber-400'>Safety &amp; Appeals</a>
        </Link>
        <Link href='/accessibility'>
          <a className='hover:text-amber-400'>Accessibility</a>
        </Link>
        <button
          type='button'
          onClick={openCookieSettings}
          className='hover:text-amber-400'
        >
          Cookie Settings
        </button>
      </nav>
      <p>
        &copy; 2026 K M Records Ltd &middot; Registered in England and Wales
        &middot; Company No. 17500487 &middot; Flat 3, Royale Court, Chyandour
        Cliff, Penzance, TR18 3LQ &middot;{' '}
        <a
          href='mailto:support@villasocial.app'
          className='hover:text-amber-400 underline'
        >
          support@villasocial.app
        </a>{' '}
        &middot; Not VAT-registered
      </p>
    </footer>
  );
}
