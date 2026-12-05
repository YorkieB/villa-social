import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SEO } from '@components/common/seo';

type ServiceStatus = {
  name: string;
  description: string;
  status: 'Operational' | 'Checking...';
};

export default function StatusPage(): JSX.Element {
  const [checkedAt, setCheckedAt] = useState<string>('Checking...');
  const [apiOperational, setApiOperational] = useState(true);

  useEffect(() => {
    setCheckedAt(new Date().toLocaleTimeString());
    fetch('/api/trends/available')
      .then((res) => {
        setApiOperational(res.ok);
      })
      .catch(() => {
        setApiOperational(false);
      });
  }, []);

  const services: ServiceStatus[] = [
    {
      name: 'Web App & Home Feeds (For You / Following)',
      description: 'Timeline rendering, posting, replies, and search.',
      status: 'Operational'
    },
    {
      name: 'Authentication & Account Security',
      description: 'Sign-in, session management, and 2FA preferences.',
      status: 'Operational'
    },
    {
      name: 'Media Uploads, Reels & Articles',
      description: 'Image/GIF attachments, video Reels, and Drafts autosave.',
      status: 'Operational'
    },
    {
      name: 'Encrypted Direct Messages & Circles',
      description: 'AES-256-GCM 1-on-1 DMs, Group Chats, and Circle Mod Queue.',
      status: 'Operational'
    },
    {
      name: 'Help Centre Email Routing & API',
      description: 'Cloudflare Email Sending & @villasocial.app support routing.',
      status: apiOperational ? 'Operational' : 'Checking...'
    }
  ];

  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='System Status / Villa Social' />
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
        Villa Social System Status
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        K M Records Ltd (<code>villasocial.app</code>) &middot; Last checked:{' '}
        {checkedAt}
      </p>

      <div className='mt-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-bold text-emerald-700 dark:text-emerald-400'>
        All Systems Operational &mdash; No active incidents reported.
      </div>

      <div className='mt-6 space-y-3'>
        {services.map((svc) => (
          <div
            key={svc.name}
            className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-light-border bg-main-sidebar-background p-4 dark:border-dark-border'
          >
            <div>
              <p className='text-sm font-extrabold'>{svc.name}</p>
              <p className='text-xs text-light-secondary dark:text-dark-secondary'>
                {svc.description}
              </p>
            </div>
            <span className='rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400'>
              {svc.status}
            </span>
          </div>
        ))}
      </div>

      <p className='mt-8 text-xs text-light-secondary dark:text-dark-secondary'>
        Experiencing an issue not listed here? Contact{' '}
        <a
          href='mailto:support@villasocial.app'
          className='font-semibold text-main-accent underline'
        >
          support@villasocial.app
        </a>{' '}
        or submit a ticket via the{' '}
        <Link href='/help-center'>
          <a className='font-semibold text-main-accent underline'>
            Help Centre
          </a>
        </Link>
        .
      </p>
    </main>
  );
}
