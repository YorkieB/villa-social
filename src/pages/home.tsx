import { useState, useEffect, useMemo, useRef } from 'react';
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
import {
  loadBlockedUsers,
  loadSafetyReports
} from '@lib/safety/scam-detector';
import { loadHiddenPostIds } from '@lib/safety/post-menu-actions';
import {
  canViewerSeePost,
  classifyAgeSafety,
  DEFAULT_AGE_SAFETY_STATE,
  loadAgeSafetyState
} from '@lib/safety/age-safety';
import type { AgeSafetyState } from '@lib/safety/age-safety';
import {
  DEFAULT_FEED_PREFERENCES,
  SUGGESTED_INTEREST_TOPICS
} from '@lib/types/algorithm';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { Input } from '@components/input/input';
import { MainHeader } from '@components/home/main-header';
import { Modal } from '@components/modal/modal';
import { useModal } from '@lib/hooks/useModal';
import {
  loadCustomFeeds,
  syncCustomFeedsFromUser,
  createCustomFeed,
  toggleCustomFeedPin,
  deleteCustomFeed
} from '@lib/safety/post-menu-actions';
import type { CustomFeed } from '@lib/safety/post-menu-actions';
import { Tweet } from '@components/tweet/tweet';
import { HeroIcon } from '@components/ui/hero-icon';
import { Loading } from '@components/ui/loading';
import { Error } from '@components/ui/error';
import type { ReactElement, ReactNode } from 'react';
import type { TweetWithUser } from '@lib/types/tweet';
import type { FeedMode, FeedPreferences, RankedTweet } from '@lib/types/algorithm';

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_API_KEY === 'demo-api-key';
const DEMO_TS = Timestamp.fromMillis(1764691200000);

const DEMO_FLAGGED_POST: TweetWithUser = {
  id: 'demo-flagged-scam-preview',
  text: 'One click can save our demo! Help if u can pls: www.chuffed.org/project/demo-example @kmradiouk @user1 @user2 @user3 @user4 @user5',
  images: null,
  parent: null,
  userLikes: [],
  createdBy: 'demo-scam-example',
  createdAt: DEMO_TS,
  updatedAt: null,
  userReplies: 0,
  userRetweets: [],
  user: {
    id: 'demo-scam-example',
    bio: 'Example flagged account (demo preview).',
    name: 'Ønє Clíck Dєmo',
    theme: 'light',
    accent: 'orange',
    website: null,
    location: 'Unknown',
    username: 'demo_flagged_example',
    photoURL: '/villa-avatar.svg',
    verified: false,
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
};

const DEMO_18PLUS_POST: TweetWithUser = {
  id: 'demo-18plus-preview',
  text: 'Late-night studio outtakes & uncensored tour stories (18+ / Explicit Demo).',
  contentRating: 'mature_18',
  images: null,
  parent: null,
  userLikes: [],
  createdBy: 'demo-adult-creator',
  createdAt: DEMO_TS,
  updatedAt: null,
  userReplies: 0,
  userRetweets: [],
  user: {
    id: 'demo-adult-creator',
    bio: 'Example 18+ creator account (demo preview).',
    name: 'Midnight Studio (18+ Demo)',
    theme: 'light',
    accent: 'orange',
    website: null,
    location: 'London, UK',
    username: 'demo_18plus_example',
    photoURL: '/villa-avatar.svg',
    verified: false,
    following: [],
    followers: ['f1'],
    createdAt: DEMO_TS,
    updatedAt: DEMO_TS,
    totalTweets: 4,
    totalPhotos: 0,
    pinnedTweet: null,
    coverPhotoURL: null,
    isPrivate: false
  }
};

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
  const [deletedPostIds, setDeletedPostIds] = useState<string[]>([]);
  const [feedPrefs, setFeedPrefs] = useState<FeedPreferences>(
    DEFAULT_FEED_PREFERENCES
  );
  const [showFeedControls, setShowFeedControls] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [reportedTweetIds, setReportedTweetIds] = useState<string[]>([]);
  const [hiddenPostIds, setHiddenPostIds] = useState<string[]>([]);
  const [showFlaggedPreview, setShowFlaggedPreview] = useState(false);
  const [ageSafety, setAgeSafety] = useState<AgeSafetyState>(
    DEFAULT_AGE_SAFETY_STATE
  );
  const [customFeeds, setCustomFeeds] = useState<CustomFeed[]>([]);
  const [activeCustomFeedId, setActiveCustomFeedId] = useState<string | null>(
    null
  );
  const [newCustomFeedName, setNewCustomFeedName] = useState('');
  const [pinNewFeedToHeader, setPinNewFeedToHeader] = useState(true);
  const {
    open: customFeedsOpen,
    openModal: openCustomFeedsModal,
    closeModal: closeCustomFeedsModal
  } = useModal();

  useEffect(() => {
    setCustomFeeds(syncCustomFeedsFromUser(user?.customFeeds));
  }, [user?.id, user?.customFeeds]);

  useEffect(() => {
    setMounted(true);
    setFeedPrefs(loadFeedPreferences());
    setBlockedIds(loadBlockedUsers());
    setReportedTweetIds(loadSafetyReports().map((r) => r.tweetId));
    setHiddenPostIds(loadHiddenPostIds());
    setAgeSafety(loadAgeSafetyState());
    const onLocalPost = (e: Event): void => {
      const detail = (e as CustomEvent<TweetWithUser>).detail;
      if (!detail) return;
      setLocalPosts((prev) =>
        prev.some((p) => p.id === detail.id) ? prev : [detail, ...prev]
      );
    };
    const onLocalPostDeleted = (e: Event): void => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id;
      if (!id) return;
      setLocalPosts((prev) => prev.filter((p) => p.id !== id));
      setDeletedPostIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    };
    const onPrefsUpdated = (): void => {
      setFeedPrefs(loadFeedPreferences());
    };
    const onSafetyUpdated = (): void => {
      setBlockedIds(loadBlockedUsers());
      setReportedTweetIds(loadSafetyReports().map((r) => r.tweetId));
      setHiddenPostIds(loadHiddenPostIds());
    };
    const onAgeSafetyUpdated = (): void => {
      setAgeSafety(loadAgeSafetyState());
    };
    window.addEventListener('villa-local-post', onLocalPost);
    window.addEventListener('villa-local-post-deleted', onLocalPostDeleted);
    window.addEventListener('villa-feed-prefs-updated', onPrefsUpdated);
    window.addEventListener('villa-safety-updated', onSafetyUpdated);
    window.addEventListener('villa-age-safety-updated', onAgeSafetyUpdated);
    return () => {
      window.removeEventListener('villa-local-post', onLocalPost);
      window.removeEventListener('villa-local-post-deleted', onLocalPostDeleted);
      window.removeEventListener('villa-feed-prefs-updated', onPrefsUpdated);
      window.removeEventListener('villa-safety-updated', onSafetyUpdated);
      window.removeEventListener('villa-age-safety-updated', onAgeSafetyUpdated);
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
  const rawData = useMemo(() => {
    const combined = baseData ? [...dedupedLocal, ...baseData] : dedupedLocal;
    return combined.filter(
      (p) =>
        !p.parent &&
        !blockedIds.includes(p.createdBy) &&
        !reportedTweetIds.includes(p.id) &&
        !hiddenPostIds.includes(p.id) &&
        !deletedPostIds.includes(p.id)
    );
  }, [baseData, dedupedLocal, blockedIds, reportedTweetIds, hiddenPostIds, deletedPostIds]);

  const rawDataIdSet = useMemo(
    () => new Set(rawData.map((p) => p.id)),
    [rawData]
  );

  const activeCustomFeed = customFeeds.find((f) => f.id === activeCustomFeedId);

  const stableOrderRef = useRef<{ contextKey: string; ids: string[] }>({
    contextKey: '',
    ids: []
  });

  const data: RankedTweet[] = useMemo(() => {
    const contextKey = `${feedTab}:${feedPrefs.mode}:${feedPrefs.newCreatorsBoost}:${String(
      feedPrefs.audioCraftBoost
    )}:${activeCustomFeed?.id ?? ''}:${ageSafety.ageGroup}`;

    let rawOutput: RankedTweet[];

    if (activeCustomFeed) {
      const idSet = new Set(activeCustomFeed.postIds);
      rawOutput = rawData
        .filter((p) => idSet.has(p.id))
        .map((p) => ({
          ...p,
          algorithmReason: feedPrefs.showWhySeeingThis
            ? `Custom feed · ${activeCustomFeed.name}`
            : undefined
        }));
    } else if (feedTab === 'following') {
      const followingSet = new Set(user?.following ?? []);
      rawOutput = rawData
        .filter((p) => {
          if (p.createdBy !== user?.id && !followingSet.has(p.createdBy)) {
            return false;
          }
          const ageClass = classifyAgeSafety(p, p.user);
          return (
            p.createdBy === user?.id ||
            canViewerSeePost(ageClass.rating, ageSafety.ageGroup) !== 'block'
          );
        })
        .map((p) => ({
          ...p,
          algorithmReason: feedPrefs.showWhySeeingThis
            ? p.createdBy === user?.id
              ? 'Your post · Chronological'
              : 'Connected · Chronological'
            : undefined
        }));
    } else {
      const ranked = rankEthicalFeed(
        rawData,
        user,
        feedPrefs,
        Date.now(),
        ageSafety.ageGroup
      );
      const flaggedVisible =
        showFlaggedPreview &&
        !blockedIds.includes(DEMO_FLAGGED_POST.createdBy) &&
        !reportedTweetIds.includes(DEMO_FLAGGED_POST.id) &&
        !hiddenPostIds.includes(DEMO_FLAGGED_POST.id);
      const adultDemoVisible =
        showFlaggedPreview &&
        !blockedIds.includes(DEMO_18PLUS_POST.createdBy) &&
        !reportedTweetIds.includes(DEMO_18PLUS_POST.id) &&
        !hiddenPostIds.includes(DEMO_18PLUS_POST.id);

      const extras: RankedTweet[] = [];
      if (flaggedVisible) {
        extras.push({
          ...DEMO_FLAGGED_POST,
          algorithmReason: feedPrefs.showWhySeeingThis
            ? 'Safety Demo · Auto-shielded scam example'
            : undefined
        });
      }
      if (adultDemoVisible) {
        extras.push({
          ...DEMO_18PLUS_POST,
          algorithmReason: feedPrefs.showWhySeeingThis
            ? 'Age-Check Demo · 18+ Shielded (Adults only)'
            : undefined
        });
      }
      rawOutput = extras.length ? [...ranked, ...extras] : ranked;
    }

    // Preserve rendered order for existing posts so liking/reposting/replying updates in place
    // instead of jumping posts around while the user interacts with them.
    if (
      stableOrderRef.current.contextKey !== contextKey ||
      stableOrderRef.current.ids.length === 0
    ) {
      stableOrderRef.current = {
        contextKey,
        ids: rawOutput.map((p) => p.id)
      };
      return rawOutput;
    }

    const byId = new Map(rawOutput.map((p) => [p.id, p]));
    const prevIds = stableOrderRef.current.ids.filter((id) => byId.has(id));
    const prevSet = new Set(prevIds);
    const newItems = rawOutput.filter((p) => !prevSet.has(p.id));
    const ordered = [
      ...newItems,
      ...prevIds.map((id) => byId.get(id) as RankedTweet)
    ];
    stableOrderRef.current = {
      contextKey,
      ids: ordered.map((p) => p.id)
    };
    return ordered;
  }, [
    feedTab,
    rawData,
    user,
    feedPrefs,
    showFlaggedPreview,
    blockedIds,
    reportedTweetIds,
    ageSafety.ageGroup,
    activeCustomFeed
  ]);

  const loading = IS_DEMO_MODE ? !mounted : liveLoading;

  return (
    <MainContainer>
      <SEO title='Home / Villa Social' />
      <Modal
        modalClassName='max-w-sm bg-main-sidebar-background w-full p-6 rounded-2xl border border-light-border dark:border-dark-border'
        open={customFeedsOpen}
        closeModal={closeCustomFeedsModal}
      >
        <div className='flex flex-col gap-3'>
          <div className='flex items-center justify-between'>
            <span className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
              Custom Feeds
            </span>
            <button
              type='button'
              onClick={closeCustomFeedsModal}
              className='text-xs font-bold text-light-secondary hover:text-light-primary'
            >
              Done
            </button>
          </div>
          <p className='text-xs text-light-secondary dark:text-dark-secondary'>
            Create or switch to a custom feed. Use &ldquo;Add to feed&rdquo; on
            any post to curate it.
          </p>
          <div className='flex flex-col gap-1.5'>
            <button
              type='button'
              onClick={() => {
                setActiveCustomFeedId(null);
                closeCustomFeedsModal();
              }}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
                !activeCustomFeedId
                  ? 'border-main-accent bg-main-accent/10 text-main-accent'
                  : 'border-light-border dark:border-dark-border'
              }`}
            >
              <span>All Posts (Villa Lounge)</span>
              {!activeCustomFeedId && <span>Active</span>}
            </button>
            {customFeeds.map((f) => (
              <div
                key={f.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                  activeCustomFeedId === f.id
                    ? 'border-main-accent bg-main-accent/10 text-main-accent'
                    : 'border-light-border dark:border-dark-border'
                }`}
              >
                <button
                  type='button'
                  onClick={() => {
                    setActiveCustomFeedId(f.id);
                    closeCustomFeedsModal();
                  }}
                  className='flex min-w-0 flex-1 items-center justify-between text-left'
                >
                  <span className='truncate'>{f.name}</span>
                  <span className='ml-2 shrink-0 text-light-secondary dark:text-dark-secondary'>
                    {(() => {
                      const availableCount = f.postIds.filter((id) =>
                        rawDataIdSet.has(id)
                      ).length;
                      return availableCount === 1
                        ? '1 post'
                        : `${availableCount} posts`;
                    })()}
                  </span>
                </button>
                <label
                  title='Show in header bar'
                  className='flex shrink-0 cursor-pointer items-center gap-1 border-l border-light-border pl-2 text-[11px] font-semibold text-light-secondary dark:border-dark-border'
                >
                  <input
                    type='checkbox'
                    checked={Boolean(f.pinToHeader)}
                    onChange={() => setCustomFeeds(toggleCustomFeedPin(f.id))}
                    className='h-3.5 w-3.5 accent-main-accent'
                  />
                  <span>Tab</span>
                </label>
                <button
                  type='button'
                  aria-label={`Delete ${f.name}`}
                  onClick={() => {
                    setCustomFeeds(deleteCustomFeed(f.id));
                    if (activeCustomFeedId === f.id) {
                      setActiveCustomFeedId(null);
                    }
                  }}
                  className='ml-1 shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold text-light-secondary hover:bg-accent-red/10 hover:text-accent-red'
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCustomFeedName.trim()) return;
              const next = createCustomFeed(
                newCustomFeedName,
                undefined,
                pinNewFeedToHeader
              );
              setCustomFeeds(next);
              const created = next[next.length - 1];
              if (created) setActiveCustomFeedId(created.id);
              setNewCustomFeedName('');
            }}
            className='flex flex-col gap-2 border-t border-light-border pt-3 dark:border-dark-border'
          >
            <div className='flex gap-2'>
              <input
                type='text'
                value={newCustomFeedName}
                onChange={(e) => setNewCustomFeedName(e.target.value)}
                placeholder='New custom feed name...'
                className='min-w-0 flex-1 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
              />
              <button
                type='submit'
                className='rounded-xl bg-main-accent px-3 py-1.5 text-xs font-bold text-white'
              >
                Add Feed
              </button>
            </div>
            <label className='flex cursor-pointer items-center gap-2 text-xs font-semibold text-light-secondary dark:text-dark-secondary'>
              <input
                type='checkbox'
                checked={pinNewFeedToHeader}
                onChange={(e) => setPinNewFeedToHeader(e.target.checked)}
                className='h-3.5 w-3.5 accent-main-accent'
              />
              Show this feed in the header tab bar
            </label>
          </form>
        </div>
      </Modal>
      <MainHeader
        useMobileSidebar
        title='Villa Lounge'
        className='relative flex flex-col items-stretch gap-2.5 border-b border-light-border px-4 py-3 dark:border-dark-border sm:flex-row sm:items-center sm:justify-between'
      >
        <div className='flex min-w-0 items-center justify-between gap-2 sm:justify-start'>
          <div className='inline-flex min-w-0 flex-1 items-center overflow-x-auto rounded-full border border-light-border bg-main-background p-0.5 scrollbar-none dark:border-dark-border sm:max-w-[380px] sm:flex-initial'>
            <button
              type='button'
              onClick={() => {
                setActiveCustomFeedId(null);
                setFeedTab('forYou');
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                !activeCustomFeedId && feedTab === 'forYou'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary dark:text-dark-secondary hover:text-light-primary'
              }`}
            >
              For You
            </button>
            <button
              type='button'
              onClick={() => {
                setActiveCustomFeedId(null);
                setFeedTab('following');
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                !activeCustomFeedId && feedTab === 'following'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary dark:text-dark-secondary hover:text-light-primary'
              }`}
            >
              Connected
            </button>
            {customFeeds
              .filter((f) => f.pinToHeader)
              .map((f) => (
                <button
                  key={f.id}
                  type='button'
                  onClick={() => setActiveCustomFeedId(f.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    activeCustomFeedId === f.id
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary dark:text-dark-secondary hover:text-light-primary'
                  }`}
                >
                  {f.name}
                </button>
              ))}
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
              <div
                role='dialog'
                aria-label='Ethical Feed Controls'
                tabIndex={-1}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowFeedControls(false);
                }}
                className='absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-light-border bg-main-sidebar-background p-4 shadow-xl dark:border-dark-border'
              >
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

                <label className='mt-2 flex cursor-pointer items-center justify-between text-xs font-semibold'>
                  <span>Show flagged post demo</span>
                  <input
                    type='checkbox'
                    checked={showFlaggedPreview}
                    onChange={(e) => setShowFlaggedPreview(e.target.checked)}
                    className='h-4 w-4 accent-main-accent'
                  />
                </label>

                <div className='mt-3 border-t border-light-border pt-3 dark:border-dark-border'>
                  <p className='mb-1.5 text-[11px] font-bold'>
                    See more of (topics &amp; artists)
                  </p>
                  <div className='mb-2 flex flex-wrap gap-1'>
                    {SUGGESTED_INTEREST_TOPICS.map((topic) => {
                      const active = feedPrefs.boostTopics.includes(topic);
                      return (
                        <button
                          key={topic}
                          type='button'
                          onClick={() =>
                            updatePrefs({
                              boostTopics: active
                                ? feedPrefs.boostTopics.filter((t) => t !== topic)
                                : [...feedPrefs.boostTopics, topic]
                            })
                          }
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                            active
                              ? 'border-main-accent bg-main-accent text-white'
                              : 'border-light-border bg-main-background text-light-secondary hover:border-main-accent/50 dark:border-dark-border'
                          }`}
                        >
                          {active ? `✓ ${topic}` : `+ ${topic}`}
                        </button>
                      );
                    })}
                    {feedPrefs.boostTopics
                      .filter(
                        (t) =>
                          !(SUGGESTED_INTEREST_TOPICS as readonly string[]).includes(t)
                      )
                      .map((custom) => (
                        <button
                          key={custom}
                          type='button'
                          onClick={() =>
                            updatePrefs({
                              boostTopics: feedPrefs.boostTopics.filter(
                                (t) => t !== custom
                              )
                            })
                          }
                          className='rounded-full border border-main-accent bg-main-accent px-2 py-0.5 text-[11px] font-bold text-white'
                        >
                          ✓ {custom} ×
                        </button>
                      ))}
                  </div>
                  <div className='flex gap-1.5'>
                    <input
                      type='text'
                      value={topicInput}
                      onChange={(e) => setTopicInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = topicInput.trim();
                          if (val && !feedPrefs.boostTopics.includes(val)) {
                            updatePrefs({
                              boostTopics: [...feedPrefs.boostTopics, val]
                            });
                            setTopicInput('');
                          }
                        }
                      }}
                      placeholder='Add topic or artist...'
                      className='min-w-0 flex-1 rounded-lg border border-light-border bg-main-background px-2.5 py-1 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                    />
                    <button
                      type='button'
                      onClick={() => {
                        const val = topicInput.trim();
                        if (val && !feedPrefs.boostTopics.includes(val)) {
                          updatePrefs({
                            boostTopics: [...feedPrefs.boostTopics, val]
                          });
                          setTopicInput('');
                        }
                      }}
                      className='rounded-lg bg-main-accent px-2.5 py-1 text-xs font-bold text-white'
                    >
                      Add
                    </button>
                  </div>
                </div>

                <p className='mt-3 border-t border-light-border pt-2 text-[10px] leading-snug text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
                  Zero pay-to-win: verified &amp; Villa+ badges have 0× ranking boost.
                </p>
              </div>
            )}
          </div>
          <button
            type='button'
            title='Custom feeds'
            onClick={() => {
              setShowFeedControls(false);
              setCustomFeeds(syncCustomFeedsFromUser(user?.customFeeds));
              openCustomFeedsModal();
            }}
            className='group relative flex h-8 w-8 items-center justify-center rounded-full border border-light-border bg-main-background text-light-primary transition-colors hover:border-main-accent/50 hover:text-main-accent dark:border-dark-border dark:text-dark-primary'
          >
            <HeroIcon className='h-4 w-4' iconName='SparklesIcon' />
          </button>
        </div>
      </MainHeader>
      {activeCustomFeed && (
        <div className='flex items-center justify-between border-b border-light-border bg-main-accent/10 px-4 py-2 text-xs font-bold text-main-accent dark:border-dark-border'>
          <span>Custom Feed: {activeCustomFeed.name}</span>
          <button
            type='button'
            onClick={() => setActiveCustomFeedId(null)}
            className='rounded-full border border-main-accent/40 px-2.5 py-0.5 hover:bg-main-accent hover:text-white'
          >
            Back to Villa Lounge
          </button>
        </div>
      )}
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
              {activeCustomFeed
                ? `No posts in ${activeCustomFeed.name} yet`
                : feedTab === 'following'
                ? 'No posts from connected creators yet'
                : 'Welcome to the Villa Lounge'}
            </p>
            <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
              {activeCustomFeed
                ? 'Use "Add to feed" in any post menu to curate posts here.'
                : feedTab === 'following'
                ? 'Connect with creators in Who to connect to see their posts here.'
                : 'No posts yet — share the first note above to get the room started.'}
            </p>
          </div>
        ) : (
          <>
            <AnimatePresence>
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
