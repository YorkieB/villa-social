import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { orderBy, Timestamp } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useWindow } from '@lib/context/window-context';
import { useInfiniteScroll } from '@lib/hooks/useInfiniteScroll';
import { tweetsCollection } from '@lib/firebase/collections';
import {
  rankEthicalFeed,
  loadFeedPreferences,
  saveFeedPreferences
} from '@lib/algorithm/ethical-feed';
import { DEFAULT_FEED_PREFERENCES } from '@lib/types/algorithm';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { Input } from '@components/input/input';
import { UpdateUsername } from '@components/home/update-username';
import { MainHeader } from '@components/home/main-header';
import { Tweet } from '@components/tweet/tweet';
import { HeroIcon } from '@components/ui/hero-icon';
import { Loading } from '@components/ui/loading';
import { Error } from '@components/ui/error';
import type { ReactElement, ReactNode } from 'react';
import type { TweetWithUser } from '@lib/types/tweet';
import type { FeedMode, FeedPreferences, RankedTweet } from '@lib/types/algorithm';

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_API_KEY === 'demo-api-key';
const DEMO_TS = Timestamp.fromMillis(1764691200000);

const DEMO_TWEETS: TweetWithUser[] = [
  {
    id: 'demo-1',
    text: 'Welcome to the Villa Social local timeline! Ready to build real friend-making features for music lovers.',
    images: null,
    parent: null,
    userLikes: ['demo-leah'],
    createdBy: 'demo-user-kayleigh',
    createdAt: DEMO_TS,
    updatedAt: null,
    userReplies: 2,
    userRetweets: [],
    user: {
      id: 'demo-user-kayleigh',
      bio: 'Guitarist & founder of KM Records.',
      name: 'Kayleigh Merez',
      theme: 'dark',
      accent: 'orange',
      website: 'https://kmrecords.uk',
      location: 'Penzance, Cornwall',
      username: 'kayleighmerez',
      photoURL: '/villa-avatar.svg',
      verified: true,
      following: [],
      followers: [],
      createdAt: DEMO_TS,
      updatedAt: DEMO_TS,
      totalTweets: 3,
      totalPhotos: 0,
      pinnedTweet: null,
      coverPhotoURL: null,
      isPrivate: false
    }
  },
  {
    id: 'demo-2',
    text: 'Spinning "The Hard Part" on KM Radio UK right now — who else in Villa is listening on Drive with Sam Reid?',
    images: null,
    parent: null,
    userLikes: ['demo-user-kayleigh'],
    createdBy: 'demo-leah',
    createdAt: DEMO_TS,
    updatedAt: null,
    userReplies: 1,
    userRetweets: ['demo-user-kayleigh'],
    user: {
      id: 'demo-leah',
      bio: 'Singer-songwriter — Salt and Gold.',
      name: 'Leah Carter',
      theme: 'light',
      accent: 'yellow',
      website: null,
      location: 'Cornwall & London',
      username: 'leahcarter',
      photoURL: '/villa-avatar.svg',
      verified: true,
      following: [],
      followers: [],
      createdAt: DEMO_TS,
      updatedAt: DEMO_TS,
      totalTweets: 1,
      totalPhotos: 0,
      pinnedTweet: null,
      coverPhotoURL: null,
      isPrivate: false
    }
  },
  {
    id: 'demo-3',
    text: 'Afternoon Drive is rolling live from Penzance! Drop your shoutouts and favourite guitar tracks below.',
    images: null,
    parent: null,
    userLikes: ['demo-user-kayleigh', 'demo-leah'],
    createdBy: 'demo-sam',
    createdAt: DEMO_TS,
    updatedAt: null,
    userReplies: 4,
    userRetweets: [],
    user: {
      id: 'demo-sam',
      bio: 'Drive presenter on KM Radio UK.',
      name: 'Sam Reid',
      theme: 'light',
      accent: 'yellow',
      website: 'https://kmradio.co.uk',
      location: 'Penzance, Cornwall',
      username: 'samreid',
      photoURL: '/villa-avatar.svg',
      verified: true,
      following: [],
      followers: [],
      createdAt: DEMO_TS,
      updatedAt: DEMO_TS,
      totalTweets: 1,
      totalPhotos: 0,
      pinnedTweet: null,
      coverPhotoURL: null,
      isPrivate: false
    }
  }
];

export default function Home(): JSX.Element {
  const { user } = useAuth();
  const { isMobile } = useWindow();
  const [mounted, setMounted] = useState(false);
  const [feedTab, setFeedTab] = useState<'forYou' | 'following'>('forYou');
  const [localPosts, setLocalPosts] = useState<TweetWithUser[]>([]);
  const [feedPrefs, setFeedPrefs] = useState<FeedPreferences>(
    DEFAULT_FEED_PREFERENCES
  );
  const [showFeedControls, setShowFeedControls] = useState(false);

  useEffect(() => {
    setMounted(true);
    setFeedPrefs(loadFeedPreferences());
    const onLocalPost = (e: Event): void => {
      const detail = (e as CustomEvent<TweetWithUser>).detail;
      if (!detail) return;
      setLocalPosts((prev) =>
        prev.some((p) => p.id === detail.id) ? prev : [detail, ...prev]
      );
    };
    const onPrefsUpdated = (): void => {
      setFeedPrefs(loadFeedPreferences());
    };
    window.addEventListener('villa-local-post', onLocalPost);
    window.addEventListener('villa-feed-prefs-updated', onPrefsUpdated);
    return () => {
      window.removeEventListener('villa-local-post', onLocalPost);
      window.removeEventListener('villa-feed-prefs-updated', onPrefsUpdated);
    };
  }, []);

  const updatePrefs = (patch: Partial<FeedPreferences>): void => {
    setFeedPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveFeedPreferences(next);
      return next;
    });
  };

  const { data: liveData, loading: liveLoading, LoadMore } = useInfiniteScroll(
    tweetsCollection,
    [orderBy('createdAt', 'desc')],
    { includeUser: true, allowNull: true, preserve: true }
  );
  const showDemoFeed =
    IS_DEMO_MODE ||
    (process.env.NODE_ENV === 'development' &&
      !liveLoading &&
      (!liveData || liveData.length === 0));
  const baseData = showDemoFeed ? (mounted ? DEMO_TWEETS : []) : liveData;
  const dedupedLocal = localPosts.filter(
    (lp) => !(baseData ?? []).some((bp) => bp.id === lp.id)
  );
  const rawData = useMemo(
    () => (baseData ? [...dedupedLocal, ...baseData] : dedupedLocal),
    [baseData, dedupedLocal]
  );

  const data: RankedTweet[] = useMemo(() => {
    if (feedTab === 'following') {
      const followingSet = new Set(user?.following ?? []);
      return rawData
        .filter(
          (p) => p.createdBy === user?.id || followingSet.has(p.createdBy)
        )
        .map((p) => ({
          ...p,
          algorithmReason: feedPrefs.showWhySeeingThis
            ? p.createdBy === user?.id
              ? 'Your post · Chronological'
              : 'Connected · Chronological'
            : undefined
        }));
    }
    return rankEthicalFeed(rawData, user, feedPrefs);
  }, [feedTab, rawData, user, feedPrefs]);

  const loading = IS_DEMO_MODE ? !mounted : liveLoading;

  return (
    <MainContainer>
      <SEO title='Home / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Villa Lounge'
        className='relative flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex items-center gap-2'>
          <div className='inline-flex rounded-full bg-main-background p-0.5 border border-light-border dark:border-dark-border'>
            <button
              type='button'
              onClick={() => setFeedTab('forYou')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                feedTab === 'forYou'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary dark:text-dark-secondary hover:text-light-primary'
              }`}
            >
              For You
            </button>
            <button
              type='button'
              onClick={() => setFeedTab('following')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                feedTab === 'following'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary dark:text-dark-secondary hover:text-light-primary'
              }`}
            >
              Connected
            </button>
          </div>
          <div className='relative'>
            <button
              type='button'
              title='Ethical Feed Controls'
              onClick={() => setShowFeedControls((v) => !v)}
              className='inline-flex items-center gap-1 rounded-full border border-light-border bg-main-background px-2.5 py-1 text-xs font-bold text-light-secondary transition-colors hover:border-main-accent/50 hover:text-main-accent dark:border-dark-border dark:text-dark-secondary'
            >
              <HeroIcon
                className='h-3.5 w-3.5'
                iconName='AdjustmentsHorizontalIcon'
              />
              <span className='hidden sm:inline'>Fair Feed</span>
            </button>
            {showFeedControls && (
              <div className='absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-light-border bg-main-sidebar-background p-4 shadow-xl dark:border-dark-border'>
                <div className='mb-3 flex items-center justify-between'>
                  <span className='text-xs font-extrabold uppercase tracking-wide text-main-accent'>
                    Ethical Feed Controls
                  </span>
                  <button
                    type='button'
                    onClick={() => setShowFeedControls(false)}
                    className='text-xs font-bold text-light-secondary hover:text-light-primary'
                  >
                    Done
                  </button>
                </div>

                <div className='mb-3 flex flex-col gap-1.5'>
                  {(
                    [
                      ['fair_balanced', 'Fair & Balanced', 'Equal reach + anti-rage-bait'],
                      ['chronological', 'Strict Chronological', 'Newest first, zero ranking'],
                      ['new_voices', 'New Voices First', 'Boost small & new creators']
                    ] as [FeedMode, string, string][]
                  ).map(([modeKey, label, desc]) => (
                    <button
                      key={modeKey}
                      type='button'
                      onClick={() => updatePrefs({ mode: modeKey })}
                      className={`flex flex-col rounded-xl border p-2 text-left transition-colors ${
                        feedPrefs.mode === modeKey
                          ? 'border-main-accent bg-main-accent/10'
                          : 'border-light-border hover:border-main-accent/40 dark:border-dark-border'
                      }`}
                    >
                      <span className='text-xs font-bold text-light-primary dark:text-dark-primary'>
                        {label}
                      </span>
                      <span className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                        {desc}
                      </span>
                    </button>
                  ))}
                </div>

                <div className='mb-3'>
                  <div className='mb-1 flex justify-between text-[11px] font-bold'>
                    <span>New Creator Discovery</span>
                    <span className='text-main-accent'>
                      {feedPrefs.newCreatorsBoost}%
                    </span>
                  </div>
                  <input
                    type='range'
                    min={0}
                    max={100}
                    step={10}
                    value={feedPrefs.newCreatorsBoost}
                    onChange={(e) =>
                      updatePrefs({ newCreatorsBoost: Number(e.target.value) })
                    }
                    className='w-full accent-main-accent'
                  />
                </div>

                <label className='mb-2 flex cursor-pointer items-center justify-between text-xs font-semibold'>
                  <span>Show &ldquo;Why you&rsquo;re seeing this&rdquo;</span>
                  <input
                    type='checkbox'
                    checked={feedPrefs.showWhySeeingThis}
                    onChange={(e) =>
                      updatePrefs({ showWhySeeingThis: e.target.checked })
                    }
                    className='h-4 w-4 accent-main-accent'
                  />
                </label>

                <label className='flex cursor-pointer items-center justify-between text-xs font-semibold'>
                  <span>Audio &amp; File craft boost</span>
                  <input
                    type='checkbox'
                    checked={feedPrefs.audioCraftBoost}
                    onChange={(e) =>
                      updatePrefs({ audioCraftBoost: e.target.checked })
                    }
                    className='h-4 w-4 accent-main-accent'
                  />
                </label>

                <p className='mt-3 border-t border-light-border pt-2 text-[10px] leading-snug text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
                  Zero pay-to-win: verified &amp; Villa+ badges have 0× ranking boost.
                </p>
              </div>
            )}
          </div>
          <UpdateUsername />
        </div>
      </MainHeader>
      {!isMobile && (
        <div className='border-b border-light-border dark:border-dark-border'>
          <Input />
        </div>
      )}
      <section className='mt-0'>
        {loading ? (
          <Loading className='mt-5' />
        ) : !data ? (
          <Error message='Something went wrong' />
        ) : data.length === 0 ? (
          <div className='px-6 py-12 text-center'>
            <p className='text-base font-bold text-light-primary dark:text-dark-primary'>
              Welcome to the Villa Lounge
            </p>
            <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
              No posts yet — share the first note above to get the room started.
            </p>
          </div>
        ) : (
          <>
            <AnimatePresence mode='popLayout'>
              {data.map((tweet) => (
                <Tweet {...tweet} key={tweet.id} />
              ))}
            </AnimatePresence>
            {!IS_DEMO_MODE && <LoadMore />}
          </>
        )}
      </section>
    </MainContainer>
  );
}

Home.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
