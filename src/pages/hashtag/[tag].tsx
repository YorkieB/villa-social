import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AnimatePresence } from 'framer-motion';
import { arrayRemove, arrayUnion, doc, orderBy, updateDoc } from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { tweetsCollection, usersCollection } from '@lib/firebase/collections';
import { useAuth } from '@lib/context/auth-context';
import { INITIAL_REELS, loadAllReels } from '@lib/reels-data';
import type { ReelItem } from '@lib/reels-data';
import { useCollection } from '@lib/hooks/useCollection';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { HeroIcon } from '@components/ui/hero-icon';
import type { ReactElement, ReactNode } from 'react';
import type { TweetWithUser } from '@lib/types/tweet';

const FOLLOWED_TAGS_KEY = 'villa_social_followed_hashtags_v1';
const TOPIC_NOTIFICATIONS_KEY = 'villa_social_topic_notifications_v1';

export default function HashtagPage(): JSX.Element {
  const { user } = useAuth();
  const {
    query: { tag },
    back
  } = useRouter();

  const cleanTag = typeof tag === 'string' ? tag.replace(/^#/, '').trim() : '';
  const [followedTags, setFollowedTags] = useState<string[]>([]);
  const [topicNotifTags, setTopicNotifTags] = useState<string[]>([]);
  const [localPosts, setLocalPosts] = useState<TweetWithUser[]>([]);
  const [allReels, setAllReels] = useState<ReelItem[]>(INITIAL_REELS);

  useEffect(() => {
    setAllReels(loadAllReels());
    const fromFirestore = Array.isArray(user?.followedTopics)
      ? user?.followedTopics ?? []
      : [];
    let fromStorage: string[] = [];
    try {
      const raw = localStorage.getItem(FOLLOWED_TAGS_KEY);
      if (raw) fromStorage = JSON.parse(raw) as string[];
    } catch {
      // ignore storage errors
    }
    setFollowedTags(
      Array.from(
        new Set([...fromFirestore, ...fromStorage].map((t) => t.toLowerCase()))
      )
    );

    const notifFromFirestore = Array.isArray(user?.topicNotifications)
      ? user?.topicNotifications ?? []
      : [];
    let notifFromStorage: string[] = [];
    try {
      const rawNotif = localStorage.getItem(TOPIC_NOTIFICATIONS_KEY);
      if (rawNotif) notifFromStorage = JSON.parse(rawNotif) as string[];
    } catch {
      // ignore storage errors
    }
    setTopicNotifTags(
      Array.from(
        new Set(
          [...notifFromFirestore, ...notifFromStorage].map((t) =>
            t.toLowerCase()
          )
        )
      )
    );

    const onLocalPost = (e: Event): void => {
      const detail = (e as CustomEvent<TweetWithUser>).detail;
      if (!detail) return;
      setLocalPosts((prev) =>
        prev.some((p) => p.id === detail.id) ? prev : [detail, ...prev]
      );
    };
    window.addEventListener('villa-local-post', onLocalPost);
    return () => window.removeEventListener('villa-local-post', onLocalPost);
  }, [user?.id, user?.followedTopics, user?.topicNotifications]);

  const { data: allPosts, loading } = useCollection(
    tweetsCollection,
    { includeUser: true, allowNull: true }
  );

  const matchingPosts = useMemo(() => {
    if (!cleanTag) return [];
    const needle = `#${cleanTag.toLowerCase()}`;
    const combined = [
      ...localPosts,
      ...(allPosts ?? []).filter(
        (p) => !localPosts.some((lp) => lp.id === p.id)
      )
    ];
    return combined
      .filter((p) => (p.text ?? '').toLowerCase().includes(needle))
      .sort((a, b) => {
        const aMs = a.createdAt?.toMillis?.() ?? 0;
        const bMs = b.createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
  }, [allPosts, localPosts, cleanTag]);

  const matchingReels = useMemo(() => {
    if (!cleanTag) return [];
    const needle = `#${cleanTag.toLowerCase()}`;
    return allReels.filter((r) =>
      `${r.caption} ${r.soundTitle}`.toLowerCase().includes(needle)
    );
  }, [allReels, cleanTag]);

  // Suppress unused orderBy lint warning if needed
  void orderBy;

  const isFollowingTag = followedTags.includes(cleanTag.toLowerCase());
  const isNotifyingTag = topicNotifTags.includes(cleanTag.toLowerCase());

  const toggleFollowTag = (): void => {
    const key = cleanTag.toLowerCase();
    const next = isFollowingTag
      ? followedTags.filter((t) => t !== key)
      : Array.from(new Set([...followedTags, key]));
    setFollowedTags(next);
    try {
      localStorage.setItem(FOLLOWED_TAGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    if (user?.id) {
      void updateDoc(doc(usersCollection, user.id), {
        followedTopics: isFollowingTag ? arrayRemove(key) : arrayUnion(key)
      }).catch(() => undefined);
    }
    toast.success(
      isFollowingTag ? `Unfollowed #${cleanTag}` : `Following #${cleanTag}`
    );
  };

  const toggleTopicNotifications = (): void => {
    const key = cleanTag.toLowerCase();
    const next = isNotifyingTag
      ? topicNotifTags.filter((t) => t !== key)
      : Array.from(new Set([...topicNotifTags, key]));
    setTopicNotifTags(next);
    try {
      localStorage.setItem(TOPIC_NOTIFICATIONS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('villa-topic-notifications-updated'));
    } catch {
      // ignore storage errors
    }
    if (user?.id) {
      void updateDoc(doc(usersCollection, user.id), {
        topicNotifications: isNotifyingTag
          ? arrayRemove(key)
          : arrayUnion(key)
      }).catch(() => undefined);
    }
    toast.success(
      isNotifyingTag
        ? `Side-panel notifications off for #${cleanTag}`
        : `Notifications for #${cleanTag} will appear in your side panel`
    );
  };

  const totalMatchingCount = matchingPosts.length + matchingReels.length;

  return (
    <MainContainer>
      <SEO title={`#${cleanTag || 'Hashtag'} / Villa Social`} />
      <MainHeader
        useActionButton
        title={`#${cleanTag}`}
        action={back}
        className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        {cleanTag && (
          <div className='flex items-center gap-2'>
            <button
              type='button'
              onClick={toggleTopicNotifications}
              aria-pressed={isNotifyingTag}
              title='Send new posts in this topic to Notifications in the side panel'
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                isNotifyingTag
                  ? 'border border-main-accent bg-main-accent/15 text-main-accent'
                  : 'border border-light-border bg-main-background text-light-secondary hover:border-main-accent/50 hover:text-light-primary dark:border-dark-border dark:text-dark-secondary'
              }`}
            >
              <HeroIcon
                className='h-3.5 w-3.5'
                iconName='BellIcon'
                solid={isNotifyingTag}
              />
              <span>{isNotifyingTag ? 'Alerts On' : 'Notify me'}</span>
            </button>
            <button
              type='button'
              onClick={toggleFollowTag}
              aria-pressed={isFollowingTag}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                isFollowingTag
                  ? 'border border-main-accent/40 bg-main-accent/15 text-main-accent'
                  : 'bg-main-accent text-white hover:brightness-95'
              }`}
            >
              {isFollowingTag ? 'Following Topic' : `Follow #${cleanTag}`}
            </button>
          </div>
        )}
      </MainHeader>

      <section className='border-b border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
        <div className='flex items-center gap-2'>
          <span className='flex h-9 w-9 items-center justify-center rounded-xl bg-main-accent/15 text-main-accent'>
            <HeroIcon className='h-5 w-5' iconName='HashtagIcon' />
          </span>
          <div>
            <h1 className='text-lg font-extrabold text-light-primary dark:text-dark-primary'>
              #{cleanTag}
            </h1>
            <p className='text-xs text-light-secondary dark:text-dark-secondary'>
              {totalMatchingCount}{' '}
              {totalMatchingCount === 1 ? 'post' : 'posts'} in Villa Social
              {matchingReels.length > 0
                ? ` (${matchingPosts.length} ${
                    matchingPosts.length === 1 ? 'post' : 'posts'
                  } · ${matchingReels.length} Reel${
                    matchingReels.length === 1 ? '' : 's'
                  })`
                : ''}
            </p>
          </div>
        </div>
      </section>

      {matchingReels.length > 0 && (
        <section className='border-b border-light-border p-4 dark:border-dark-border'>
          <h2 className='mb-3 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
            Reels tagged #{cleanTag}
          </h2>
          <div className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
            {matchingReels.map((reel) => (
              <Link key={reel.id} href={`/reels#${reel.id}`}>
                <a className='group relative aspect-[9/16] overflow-hidden rounded-2xl border border-light-border bg-black shadow-sm transition hover:border-main-accent dark:border-dark-border'>
                  <video
                    src={reel.videoUrl}
                    muted
                    playsInline
                    preload='metadata'
                    className='h-full w-full object-cover transition duration-300 group-hover:scale-105'
                  />
                  <div className='pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2.5 text-white'>
                    <p className='truncate text-xs font-extrabold'>
                      @{reel.authorHandle}
                    </p>
                    <p className='mt-0.5 line-clamp-2 text-[11px] text-white/85'>
                      {reel.caption}
                    </p>
                  </div>
                </a>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        {loading && matchingPosts.length === 0 && matchingReels.length === 0 ? (
          <Loading className='mt-5' />
        ) : matchingPosts.length === 0 && matchingReels.length === 0 ? (
          <div className='p-10 text-center'>
            <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
              No posts or Reels with #{cleanTag} yet
            </p>
            <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
              Mention #{cleanTag} in any post or Reel to start this topic feed.
            </p>
          </div>
        ) : matchingPosts.length === 0 ? (
          <div className='p-6 text-center text-xs text-light-secondary dark:text-dark-secondary'>
            No text posts with #{cleanTag} yet.
          </div>
        ) : (
          <AnimatePresence mode='popLayout'>
            {matchingPosts.map((tweet) => (
              <Tweet {...tweet} key={tweet.id} />
            ))}
          </AnimatePresence>
        )}
      </section>
    </MainContainer>
  );
}

HashtagPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
