import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { AnimatePresence } from 'framer-motion';
import { orderBy } from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { tweetsCollection } from '@lib/firebase/collections';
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

export default function HashtagPage(): JSX.Element {
  const {
    query: { tag },
    back
  } = useRouter();

  const cleanTag = typeof tag === 'string' ? tag.replace(/^#/, '').trim() : '';
  const [followedTags, setFollowedTags] = useState<string[]>([]);
  const [localPosts, setLocalPosts] = useState<TweetWithUser[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FOLLOWED_TAGS_KEY);
      if (raw) setFollowedTags(JSON.parse(raw) as string[]);
    } catch {
      // ignore storage errors
    }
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

  // Suppress unused orderBy lint warning if needed
  void orderBy;

  const isFollowingTag = followedTags.includes(cleanTag.toLowerCase());

  const toggleFollowTag = (): void => {
    const key = cleanTag.toLowerCase();
    const next = isFollowingTag
      ? followedTags.filter((t) => t !== key)
      : [...followedTags, key];
    setFollowedTags(next);
    try {
      localStorage.setItem(FOLLOWED_TAGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    toast.success(
      isFollowingTag ? `Unfollowed #${cleanTag}` : `Following #${cleanTag}`
    );
  };

  return (
    <MainContainer>
      <SEO title={`#${cleanTag || 'Hashtag'} / Villa Social`} />
      <MainHeader
        useActionButton
        title={`#${cleanTag}`}
        action={back}
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        {cleanTag && (
          <button
            type='button'
            onClick={toggleFollowTag}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              isFollowingTag
                ? 'border border-light-border bg-main-background text-light-primary dark:border-dark-border dark:text-dark-primary'
                : 'bg-main-accent text-white hover:brightness-95'
            }`}
          >
            {isFollowingTag ? 'Following Topic' : `Follow #${cleanTag}`}
          </button>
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
              {matchingPosts.length} post{matchingPosts.length === 1 ? '' : 's'}{' '}
              in Villa Social
            </p>
          </div>
        </div>
      </section>

      <section>
        {loading && matchingPosts.length === 0 ? (
          <Loading className='mt-5' />
        ) : matchingPosts.length === 0 ? (
          <div className='p-10 text-center'>
            <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
              No posts with #{cleanTag} yet
            </p>
            <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
              Mention #{cleanTag} in any post to start this topic feed.
            </p>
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
