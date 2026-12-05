import { useEffect, useState } from 'react';
import Link from 'next/link';

export type CookieConsent = {
  essential: true;
  analytics: boolean;
  updatedAt: string;
};

const COOKIE_CONSENT_KEY = 'villa_cookie_consent_v1';
const OPEN_EVENT = 'villa-open-cookie-settings';
const CHANGED_EVENT = 'villa-cookie-consent-changed';

export function loadCookieConsent(): CookieConsent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsent>;
    if (typeof parsed.analytics !== 'boolean') return null;
    return {
      essential: true,
      analytics: parsed.analytics,
      updatedAt: parsed.updatedAt ?? new Date().toISOString()
    };
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return loadCookieConsent()?.analytics === true;
}

export function openCookieSettings(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OPEN_EVENT));
  }
}

export function CookieBanner(): JSX.Element | null {
  const [visible, setVisible] = useState(false);
  const [currentConsent, setCurrentConsent] = useState<CookieConsent | null>(
    null
  );

  useEffect(() => {
    const saved = loadCookieConsent();
    setCurrentConsent(saved);
    if (!saved) setVisible(true);

    const handleOpen = (): void => {
      setCurrentConsent(loadCookieConsent());
      setVisible(true);
    };

    window.addEventListener(OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(OPEN_EVENT, handleOpen);
  }, []);

  const saveDecision = (analytics: boolean): void => {
    const next: CookieConsent = {
      essential: true,
      analytics,
      updatedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGED_EVENT));
    } catch {
      // ignore storage errors
    }
    setCurrentConsent(next);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role='dialog'
      aria-label='Cookie consent'
      className='fixed inset-x-0 bottom-16 z-50 mx-auto max-w-2xl px-4 md:bottom-4'
    >
      <div className='rounded-2xl border border-light-border bg-main-sidebar-background p-4 shadow-xl dark:border-dark-border'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div className='space-y-1 text-xs leading-relaxed text-light-secondary dark:text-dark-secondary'>
            <p className='font-bold text-light-primary dark:text-dark-primary'>
              Cookie Preferences
            </p>
            <p>
              We use strictly necessary storage to keep you signed in and
              protect your account. Optional analytics cookies stay blocked
              unless you choose to accept them. Read our{' '}
              <Link href='/cookies'>
                <a className='font-semibold text-main-accent underline'>
                  Cookie Policy
                </a>
              </Link>{' '}
              and{' '}
              <Link href='/privacy'>
                <a className='font-semibold text-main-accent underline'>
                  Privacy Policy
                </a>
              </Link>
              .
              {currentConsent && (
                <span className='ml-1 font-semibold text-light-primary dark:text-dark-primary'>
                  (Current:{' '}
                  {currentConsent.analytics
                    ? 'Essential + Analytics'
                    : 'Essential only'}
                  )
                </span>
              )}
            </p>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <button
              type='button'
              onClick={() => saveDecision(false)}
              className='flex-1 rounded-xl border border-light-border bg-main-background px-4 py-2 text-xs font-bold text-light-primary transition-colors hover:border-main-accent dark:border-dark-border dark:text-dark-primary sm:flex-none'
            >
              Reject non-essential
            </button>
            <button
              type='button'
              onClick={() => saveDecision(true)}
              className='flex-1 rounded-xl border border-light-border bg-main-background px-4 py-2 text-xs font-bold text-light-primary transition-colors hover:border-main-accent dark:border-dark-border dark:text-dark-primary sm:flex-none'
            >
              Accept non-essential
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
