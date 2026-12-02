import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import type { ReactElement, ReactNode } from 'react';

type FediversePost = {
  id: string;
  authorName: string;
  fediverseHandle: string;
  instance: string;
  text: string;
  createdAt: string;
  likes: number;
};

const FEDIVERSE_POSTS: FediversePost[] = [
  {
    id: 'fedi-1',
    authorName: 'Mastodon Indie Music',
    fediverseHandle: '@indiemusic@mastodon.social',
    instance: 'mastodon.social',
    text: 'Welcome to the open Fediverse! Artists on Villa Social can now be discovered and followed across Mastodon, Threads, and PeerTube via ActivityPub.',
    createdAt: '12m ago',
    likes: 42
  },
  {
    id: 'fedi-2',
    authorName: 'Cornwall Vinyl Collective',
    fediverseHandle: '@cornwallvinyl@pixelfed.social',
    instance: 'pixelfed.social',
    text: 'Test pressing arrived for our winter acoustic compilation — 180g warm amber vinyl.',
    createdAt: '1h ago',
    likes: 31
  },
  {
    id: 'fedi-3',
    authorName: 'KM Radio UK (Federated)',
    fediverseHandle: '@kmradiouk@threads.net',
    instance: 'threads.net',
    text: 'Now spinning new independent British guitar music live from Penzance. Say hello from anywhere in the Fediverse!',
    createdAt: '3h ago',
    likes: 64
  }
];

const FEDI_STORAGE_KEY = 'villa_social_fediverse_enabled_v1';

export default function FediversePage(): JSX.Element {
  const { user } = useAuth();
  const [federated, setFederated] = useState(false);

  useEffect(() => {
    try {
      setFederated(localStorage.getItem(FEDI_STORAGE_KEY) === '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const username = user?.username ?? 'member';
  const fediverseHandle = `@${username}@villasocial.uk`;

  const toggleFederation = (): void => {
    const next = !federated;
    setFederated(next);
    try {
      localStorage.setItem(FEDI_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    toast.success(
      next
        ? `Fediverse sharing enabled for ${fediverseHandle}`
        : 'Fediverse sharing paused'
    );
  };

  const copyHandle = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(fediverseHandle);
      toast.success(`Copied ${fediverseHandle}`);
    } catch {
      toast.error('Could not copy handle');
    }
  };

  return (
    <MainContainer>
      <SEO title='Fediverse / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Fediverse'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <span className='inline-flex items-center gap-1.5 rounded-full bg-main-accent/15 px-3 py-1 text-xs font-bold text-main-accent'>
          <HeroIcon className='h-3.5 w-3.5' iconName='GlobeAltIcon' />
          ActivityPub
        </span>
      </MainHeader>

      <section className='border-b border-light-border bg-main-background/60 p-5 dark:border-dark-border'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='max-w-md'>
            <h2 className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
              Join the Open Fediverse
            </h2>
            <p className='mt-1 text-xs leading-relaxed text-light-secondary dark:text-dark-secondary'>
              Connect your Villa Social profile to Mastodon, Threads, Pixelfed,
              and PeerTube via ActivityPub &amp; WebFinger so people outside
              Villa can follow your posts and music drops.
            </p>
          </div>
          <button
            type='button'
            onClick={toggleFederation}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
              federated
                ? 'border border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-main-accent text-white hover:brightness-95'
            }`}
          >
            {federated ? '✓ Fediverse Active' : 'Join Fediverse'}
          </button>
        </div>

        <div className='mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-light-border bg-main-sidebar-background px-3.5 py-2.5 text-xs dark:border-dark-border'>
          <div className='min-w-0'>
            <span className='text-light-secondary dark:text-dark-secondary'>
              Your Fediverse address:{' '}
            </span>
            <strong className='font-mono text-light-primary dark:text-dark-primary'>
              {fediverseHandle}
            </strong>
          </div>
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={() => void copyHandle()}
              className='rounded-full border border-light-border px-3 py-1 text-[11px] font-bold hover:border-main-accent dark:border-dark-border'
            >
              Copy handle
            </button>
            <a
              href={`/api/ap/actor/${encodeURIComponent(username)}`}
              target='_blank'
              rel='noreferrer'
              className='rounded-full border border-main-accent/40 px-3 py-1 text-[11px] font-bold text-main-accent hover:bg-main-accent/10'
            >
              Actor JSON
            </a>
          </div>
        </div>
      </section>

      <section className='divide-y divide-light-border dark:divide-dark-border'>
        {FEDIVERSE_POSTS.map((post) => (
          <article key={post.id} className='p-4'>
            <div className='flex items-center justify-between gap-2 text-xs'>
              <div className='flex min-w-0 items-center gap-1.5'>
                <span className='truncate font-extrabold text-light-primary dark:text-dark-primary'>
                  {post.authorName}
                </span>
                <span className='truncate text-light-secondary dark:text-dark-secondary'>
                  {post.fediverseHandle}
                </span>
              </div>
              <span className='shrink-0 rounded-full border border-light-border px-2 py-0.5 text-[10px] font-semibold text-light-secondary dark:border-dark-border'>
                {post.instance} · {post.createdAt}
              </span>
            </div>
            <p className='mt-1.5 text-sm leading-relaxed text-light-primary dark:text-dark-primary'>
              {post.text}
            </p>
            <p className='mt-2 text-xs font-semibold text-light-secondary dark:text-dark-secondary'>
              ♥ {post.likes} federated likes
            </p>
          </article>
        ))}
      </section>
    </MainContainer>
  );
}

FediversePage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
