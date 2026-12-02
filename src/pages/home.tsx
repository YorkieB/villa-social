import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { orderBy, Timestamp } from 'firebase/firestore';
import { useWindow } from '@lib/context/window-context';
import { useInfiniteScroll } from '@lib/hooks/useInfiniteScroll';
import { tweetsCollection } from '@lib/firebase/collections';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { Input } from '@components/input/input';
import { UpdateUsername } from '@components/home/update-username';
import { MainHeader } from '@components/home/main-header';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { Error } from '@components/ui/error';
import type { ReactElement, ReactNode } from 'react';
import type { TweetWithUser } from '@lib/types/tweet';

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
  const { isMobile } = useWindow();
  const [mounted, setMounted] = useState(false);
  const [feedTab, setFeedTab] = useState<'forYou' | 'following'>('forYou');
  const [localPosts, setLocalPosts] = useState<TweetWithUser[]>([]);
  useEffect(() => {
    setMounted(true);
    const onLocalPost = (e: Event): void => {
      const detail = (e as CustomEvent<TweetWithUser>).detail;
      if (!detail) return;
      setLocalPosts((prev) =>
        prev.some((p) => p.id === detail.id) ? prev : [detail, ...prev]
      );
    };
    window.addEventListener('villa-local-post', onLocalPost);
    return () => window.removeEventListener('villa-local-post', onLocalPost);
  }, []);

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
  const data = baseData ? [...dedupedLocal, ...baseData] : dedupedLocal;
  const loading = IS_DEMO_MODE ? !mounted : liveLoading;

  return (
    <MainContainer>
      <SEO title='Home / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Villa Lounge'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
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
              Following
            </button>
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
