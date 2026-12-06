import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ref, deleteObject } from 'firebase/storage';
import {
  arrayRemove,
  arrayUnion,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query as firestoreQuery,
  updateDoc
} from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { storage } from '@lib/firebase/app';
import { reelsCollection, usersCollection } from '@lib/firebase/collections';
import { useAuth } from '@lib/context/auth-context';
import { loadFeedPreferences } from '@lib/algorithm/ethical-feed';
import {
  INITIAL_REELS,
  loadAllReels,
  REELS_STORAGE_KEY,
  RichReelText
} from '@lib/reels-data';
import type { ReelComment, ReelItem } from '@lib/reels-data';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import { UserAvatar } from '@components/user/user-avatar';
import { ReelShareModal } from '@components/reels/reel-share-modal';
import { EmojiPicker } from '@components/input/emoji-picker';
import { GifPicker } from '@components/input/gif-picker';
import type { ShareableReel } from '@components/reels/reel-share-modal';
import type { ReactElement, ReactNode } from 'react';

export default function ReelsPage(): JSX.Element {
  const { user } = useAuth();
  const { query } = useRouter();
  const filterUser =
    typeof query.user === 'string' ? query.user.replace(/^@/, '').trim() : '';

  const [reels, setReels] = useState<ReelItem[]>(INITIAL_REELS);
  const [feedTab, setFeedTab] = useState<'forYou' | 'all' | 'saved'>('forYou');
  const [savedReelIds, setSavedReelIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const savedStorageKey = `villa_saved_reels_${user?.id ?? 'guest'}`;

  useEffect(() => {
    const fromFirestore = Array.isArray(user?.savedReels)
      ? user?.savedReels ?? []
      : [];
    let fromStorage: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(savedStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) {
            fromStorage = parsed.filter(
              (v): v is string => typeof v === 'string'
            );
          }
        }
      } catch {
        // ignore storage errors
      }
    }
    const merged = Array.from(new Set([...fromFirestore, ...fromStorage]));
    setSavedReelIds(merged);
  }, [user?.id, user?.savedReels, savedStorageKey]);

  const savedSet = useMemo(() => new Set(savedReelIds), [savedReelIds]);
  const savedVisibleCount = useMemo(
    () => reels.filter((r) => savedSet.has(r.id)).length,
    [reels, savedSet]
  );

  const visibleReels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = reels
      .map((r) => ({
        ...r,
        saved: savedSet.has(r.id),
        liked:
          typeof r.liked === 'boolean'
            ? r.liked
            : Boolean(user?.id && r.likedBy?.includes(user.id))
      }))
      .filter((r) => {
        if (feedTab === 'saved' && !r.saved) {
          return false;
        }
        if (
          filterUser &&
          r.authorHandle.toLowerCase() !== filterUser.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        return `${r.authorName} @${r.authorHandle} ${r.caption} ${r.soundTitle}`
          .toLowerCase()
          .includes(q);
      });

    if (feedTab !== 'forYou') return filtered;

    const prefs = loadFeedPreferences();
    const followingSet = new Set(user?.following ?? []);
    const followedTopics = (user?.followedTopics ?? []).map((t) =>
      t.toLowerCase()
    );
    const boostTopics = [
      ...(prefs.boostTopics ?? []).map((t) => t.toLowerCase()),
      ...followedTopics
    ];
    const muteKeywords = (prefs.muteKeywords ?? []).map((t) => t.toLowerCase());
    const lessTopics = (prefs.lessTopics ?? []).map((t) => t.toLowerCase());
    const now = Date.now();

    return [...filtered]
      .filter((r) => {
        const text = `${r.caption} ${r.soundTitle}`.toLowerCase();
        return !muteKeywords.some((m) => m && text.includes(m));
      })
      .sort((a, b) => {
        if (prefs.mode === 'chronological') {
          return (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0);
        }
        const scoreReel = (r: ReelItem): number => {
          const text = `${r.caption} ${r.soundTitle}`.toLowerCase();
          const ageHours = Math.max(
            0.25,
            (now - (r.createdAtMs ?? now - 3600_000)) / 3600_000
          );
          const recency = (1 / Math.pow(ageHours + 2, 1.15)) * 45;
          const engagement = r.likes + r.comments.length * 2;
          const networkBoost =
            r.authorId && followingSet.has(r.authorId) ? 20 : 0;
          const topicBoost = boostTopics.some((t) => t && text.includes(t))
            ? 25
            : 0;
          const lessPenalty = lessTopics.some((t) => t && text.includes(t))
            ? -18
            : 0;
          const newCreatorBoost =
            r.likes < 10 ? (prefs.newCreatorsBoost / 100) * 15 : 0;
          return (
            recency +
            engagement +
            networkBoost +
            topicBoost +
            lessPenalty +
            newCreatorBoost
          );
        };
        return scoreReel(b) - scoreReel(a);
      });
  }, [reels, filterUser, searchQuery, feedTab, savedSet, user]);
  const [activeReelId, setActiveReelId] = useState<string>(
    INITIAL_REELS[0]?.id ?? ''
  );
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    const localReels = loadAllReels();
    setReels(localReels);

    const q = firestoreQuery(
      reelsCollection,
      orderBy('createdAtMs', 'desc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const remoteReels = snap.docs.map((d) => {
          const data = d.data() as Partial<ReelItem>;
          return {
            id: data.id ?? d.id,
            authorId: data.authorId,
            authorName: data.authorName ?? 'Villa Member',
            authorHandle: data.authorHandle ?? 'member',
            avatar: data.avatar ?? '/villa-avatar.svg',
            caption: data.caption ?? '',
            soundTitle: data.soundTitle ?? 'Original Sound',
            videoUrl: data.videoUrl ?? '',
            filterCss: data.filterCss,
            subtitles: data.subtitles,
            likes: typeof data.likes === 'number' ? data.likes : 0,
            likedBy: Array.isArray(data.likedBy) ? data.likedBy : [],
            createdAtMs: data.createdAtMs,
            comments: Array.isArray(data.comments) ? data.comments : []
          } as ReelItem;
        });

        const merged: ReelItem[] = [...remoteReels];
        for (const lr of loadAllReels()) {
          if (!merged.some((r) => r.id === lr.id)) {
            merged.push(lr);
          }
        }
        setReels(merged);
      },
      () => {
        setReels(loadAllReels());
      }
    );

    return () => unsub();
  }, []);

  useEffect(() => {
    setActiveCommentReelId(null);
  }, [filterUser]);

  useEffect(() => {
    if (visibleReels.length === 0) return;
    if (!visibleReels.some((r) => r.id === activeReelId)) {
      setActiveReelId(visibleReels[0].id);
    }
  }, [visibleReels, activeReelId]);

  // Scroll to deep-linked Reel when URL includes #reel-id
  useEffect(() => {
    const scrollToHash = (): void => {
      const hashId = window.location.hash.replace(/^#/, '');
      if (!hashId) return;
      const target = feedRef.current?.querySelector<HTMLElement>(
        `[data-reel-id="${hashId}"]`
      );
      if (target) {
        setActiveReelId(hashId);
        target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    };
    scrollToHash();
    window.addEventListener('hashchange', scrollToHash);
    return () => window.removeEventListener('hashchange', scrollToHash);
  }, [reels]);
  const [muted, setMuted] = useState(true);
  const [flashAction, setFlashAction] = useState<{
    reelId: string;
    type: 'play' | 'pause';
  } | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(
    null
  );
  const [shareReel, setShareReel] = useState<ShareableReel | null>(null);
  const [confirmDeleteReel, setConfirmDeleteReel] = useState<ReelItem | null>(
    null
  );
  const [commentText, setCommentText] = useState('');
  const [commentGif, setCommentGif] = useState<string | null>(null);
  const [showCommentEmoji, setShowCommentEmoji] = useState(false);
  const [showCommentGif, setShowCommentGif] = useState(false);
  const [reelTimes, setReelTimes] = useState<Record<string, number>>({});
  const [reelDurations, setReelDurations] = useState<Record<string, number>>(
    {}
  );

  const formatReelTime = (secs: number): string => {
    const total = Math.max(0, Math.floor(secs));
    const mins = Math.floor(total / 60);
    const rem = total % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };
  const feedRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  // Detect which Reel is currently in view when scrolling
  useEffect(() => {
    const root = feedRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const id = entry.target.getAttribute('data-reel-id');
            if (id) setActiveReelId(id);
          }
        }
      },
      { root, threshold: 0.6 }
    );
    const items = root.querySelectorAll('[data-reel-id]');
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [visibleReels]);

  // Pause & mute every off-screen Reel; play only the active Reel
  useEffect(() => {
    for (const reel of visibleReels) {
      const vid = videoRefs.current[reel.id];
      if (!vid) continue;
      if (reel.id === activeReelId) {
        vid.muted = muted;
        void vid.play().catch(() => undefined);
      } else {
        vid.pause();
        vid.muted = true;
      }
    }
  }, [activeReelId, muted, visibleReels]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const triggerPlaybackFlash = (
    reelId: string,
    type: 'play' | 'pause'
  ): void => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setFlashAction({ reelId, type });
    flashTimerRef.current = setTimeout(() => {
      setFlashAction(null);
    }, 650);
  };

  const toggleLike = (id: string): void => {
    const target = reels.find((r) => r.id === id);
    const wasLiked =
      typeof target?.liked === 'boolean'
        ? target.liked
        : Boolean(user?.id && target?.likedBy?.includes(user.id));
    const nextLiked = !wasLiked;
    const nextLikes = Math.max(0, (target?.likes ?? 0) + (nextLiked ? 1 : -1));

    setReels((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextLikedBy = user?.id
          ? nextLiked
            ? Array.from(new Set([...(r.likedBy ?? []), user.id]))
            : (r.likedBy ?? []).filter((uid) => uid !== user.id)
          : r.likedBy;
        return { ...r, liked: nextLiked, likes: nextLikes, likedBy: nextLikedBy };
      })
    );

    if (user?.id) {
      void updateDoc(doc(reelsCollection, id), {
        likes: nextLikes,
        likedBy: nextLiked ? arrayUnion(user.id) : arrayRemove(user.id)
      }).catch(() => undefined);
    }
  };

  const toggleSave = (id: string): void => {
    const nextSaved = !savedSet.has(id);
    setSavedReelIds((prev) => {
      const nextIds = nextSaved
        ? Array.from(new Set([...prev, id]))
        : prev.filter((item) => item !== id);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(savedStorageKey, JSON.stringify(nextIds));
        } catch {
          // ignore storage errors
        }
      }
      return nextIds;
    });
    setReels((prev) =>
      prev.map((r) => (r.id === id ? { ...r, saved: nextSaved } : r))
    );
    if (user?.id) {
      void updateDoc(doc(usersCollection, user.id), {
        savedReels: nextSaved ? arrayUnion(id) : arrayRemove(id)
      }).catch(() => undefined);
    }
    toast.success(nextSaved ? 'Saved Reel' : 'Removed from saved');
  };

  const handleDeleteReel = async (target: ReelItem): Promise<void> => {
    setConfirmDeleteReel(null);
    setReels((prev) => {
      const next = prev.filter((r) => r.id !== target.id);
      try {
        const initialIds = new Set(INITIAL_REELS.map((r) => r.id));
        const customOnly = next.filter(
          (r) => !initialIds.has(r.id) && !r.videoUrl.startsWith('blob:')
        );
        localStorage.setItem(REELS_STORAGE_KEY, JSON.stringify(customOnly));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    if (activeCommentReelId === target.id) {
      setActiveCommentReelId(null);
    }
    void deleteDoc(doc(reelsCollection, target.id)).catch(() => undefined);
    if (target.videoUrl.includes('firebasestorage.googleapis.com')) {
      try {
        await deleteObject(ref(storage, target.videoUrl));
      } catch {
        // ignore storage cleanup errors if already removed
      }
    }
    toast.success('Reel deleted');
  };

  const handleAddComment = (e: React.FormEvent, reelId: string): void => {
    e.preventDefault();
    if (!commentText.trim() && !commentGif) return;
    const newComment: ReelComment = {
      id: `rc-${Date.now()}`,
      author: user?.username ?? 'member',
      text: commentText.trim(),
      ...(commentGif ? { gifUrl: commentGif } : {}),
      createdAt: 'Just now'
    };
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId ? { ...r, comments: [newComment, ...r.comments] } : r
      )
    );
    void updateDoc(doc(reelsCollection, reelId), {
      comments: arrayUnion(newComment)
    }).catch(() => undefined);
    setCommentText('');
    setCommentGif(null);
    setShowCommentEmoji(false);
    setShowCommentGif(false);
  };

  const scrollToIndex = useCallback(
    (index: number): void => {
      const root = feedRef.current;
      if (!root) return;
      const clamped = Math.max(0, Math.min(visibleReels.length - 1, index));
      const target =
        root.querySelectorAll<HTMLElement>('[data-reel-id]')[clamped];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        root.scrollTo({
          top: clamped * root.clientHeight,
          behavior: 'smooth'
        });
      }
    },
    [visibleReels.length]
  );

  const scrollStep = useCallback(
    (dir: -1 | 1): void => {
      const currentIdx = visibleReels.findIndex((r) => r.id === activeReelId);
      const baseIdx = currentIdx === -1 ? 0 : currentIdx;
      scrollToIndex(baseIdx + dir);
    },
    [activeReelId, visibleReels, scrollToIndex]
  );

  useEffect(() => {
    const root = feedRef.current;
    if (!root) return;
    const handleWheel = (e: WheelEvent): void => {
      if (Math.abs(e.deltaY) < 12) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < 380) return;
      wheelLockRef.current = now;
      scrollStep(e.deltaY > 0 ? 1 : -1);
    };
    root.addEventListener('wheel', handleWheel, { passive: false });
    return () => root.removeEventListener('wheel', handleWheel);
  }, [scrollStep]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollStep(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollStep(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [scrollStep]);

  const activeCommentReel = reels.find((r) => r.id === activeCommentReelId);

  return (
    <MainContainer>
      <SEO title='Reels / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Reels'
        className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex flex-wrap items-center gap-2'>
          <button
            type='button'
            aria-pressed={muted}
            aria-label={muted ? 'Unmute Reel audio' : 'Mute Reel audio'}
            onClick={() => setMuted((m) => !m)}
            className='rounded-full border border-light-border bg-main-background px-3 py-1 text-xs font-bold hover:border-main-accent/50 dark:border-dark-border'
          >
            {muted ? 'Muted' : 'Sound On'}
          </button>
          <Link href='/studio'>
            <a className='rounded-full border border-main-accent/40 bg-main-accent/10 px-3 py-1 text-xs font-bold text-main-accent hover:bg-main-accent/20'>
              Open Studio
            </a>
          </Link>
        </div>
      </MainHeader>

      {/* For You / All Reels / Saved tabs */}
      <div className='flex items-center gap-1 border-b border-light-border bg-main-background/70 px-4 pt-2 dark:border-dark-border'>
        <button
          type='button'
          onClick={() => setFeedTab('forYou')}
          className={`border-b-2 px-3 pb-2 text-xs font-bold transition ${
            feedTab === 'forYou'
              ? 'border-main-accent text-main-accent'
              : 'border-transparent text-light-secondary hover:text-light-primary dark:text-dark-secondary dark:hover:text-dark-primary'
          }`}
        >
          For You
        </button>
        <button
          type='button'
          onClick={() => setFeedTab('all')}
          className={`border-b-2 px-3 pb-2 text-xs font-bold transition ${
            feedTab === 'all'
              ? 'border-main-accent text-main-accent'
              : 'border-transparent text-light-secondary hover:text-light-primary dark:text-dark-secondary dark:hover:text-dark-primary'
          }`}
        >
          All Reels
        </button>
        <button
          type='button'
          onClick={() => setFeedTab('saved')}
          className={`flex items-center gap-1.5 border-b-2 px-3 pb-2 text-xs font-bold transition ${
            feedTab === 'saved'
              ? 'border-main-accent text-main-accent'
              : 'border-transparent text-light-secondary hover:text-light-primary dark:text-dark-secondary dark:hover:text-dark-primary'
          }`}
        >
          <span>Saved</span>
          {savedVisibleCount > 0 && (
            <span className='rounded-full bg-main-accent/15 px-1.5 py-0.5 text-[10px] font-extrabold text-main-accent'>
              {savedVisibleCount}
            </span>
          )}
        </button>
      </div>

      {/* Search bar to find Reels by topic, #hashtag, @creator, or sound */}
      <div className='border-b border-light-border bg-main-background/50 px-4 py-2.5 dark:border-dark-border'>
        <div className='flex items-center gap-2 rounded-full border border-light-border bg-main-sidebar-background px-3.5 py-1.5 focus-within:border-main-accent dark:border-dark-border'>
          <svg
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth={2}
            className='h-4 w-4 shrink-0 text-light-secondary'
            aria-hidden='true'
          >
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              d='M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z'
            />
          </svg>
          <input
            type='search'
            aria-label='Search Reels'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search Reels by topic, #hashtag, @creator, or sound...'
            className='min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-light-secondary'
          />
          {searchQuery && (
            <button
              type='button'
              aria-label='Clear Reel search'
              onClick={() => setSearchQuery('')}
              className='rounded-full px-1.5 py-0.5 text-[11px] font-bold text-light-secondary hover:bg-main-background hover:text-light-primary'
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Filter banner when viewing a specific person's Reels */}
      {filterUser && (
        <div className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border bg-main-accent/10 px-4 py-2.5 text-xs dark:border-dark-border'>
          <span className='font-bold text-light-primary dark:text-dark-primary'>
            Showing Reels by @{filterUser} ({visibleReels.length})
          </span>
          <div className='flex items-center gap-2'>
            <Link href={`/user/${encodeURIComponent(filterUser)}`}>
              <a className='rounded-full border border-light-border bg-main-sidebar-background px-3 py-1 font-bold hover:border-main-accent dark:border-dark-border'>
                View Profile
              </a>
            </Link>
            <Link href='/reels'>
              <a className='rounded-full bg-main-accent px-3 py-1 font-bold text-white hover:brightness-95'>
                All Reels
              </a>
            </Link>
          </div>
        </div>
      )}

      {/* TikTok-style Vertical Snap Feed */}
      <div className='relative flex justify-center bg-main-background/60 py-4'>
        <div
          ref={feedRef}
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartYRef.current === null) return;
            const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
            const diff = touchStartYRef.current - endY;
            touchStartYRef.current = null;
            if (Math.abs(diff) >= 40) {
              scrollStep(diff > 0 ? 1 : -1);
            }
          }}
          className='no-scrollbar h-[76vh] w-full max-w-[410px] snap-y snap-mandatory overflow-y-auto overscroll-contain touch-pan-y rounded-3xl border border-light-border bg-black shadow-xl dark:border-dark-border'
        >
          {visibleReels.length === 0 ? (
            <div className='flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-white'>
              <p className='text-sm font-bold'>
                {searchQuery.trim()
                  ? `No Reels matching "${searchQuery.trim()}"`
                  : feedTab === 'saved'
                    ? 'No saved Reels yet — tap Save on any Reel to keep it here.'
                    : filterUser
                      ? `No Reels by @${filterUser} yet`
                      : 'No Reels yet — create your first Reel in Creator Studio.'}
              </p>
              {searchQuery.trim() ? (
                <button
                  type='button'
                  onClick={() => setSearchQuery('')}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                >
                  Clear search
                </button>
              ) : feedTab === 'saved' ? (
                <button
                  type='button'
                  onClick={() => setFeedTab('all')}
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                >
                  Browse All Reels
                </button>
              ) : filterUser ? (
                <Link href='/reels'>
                  <a className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'>
                    Back to all Reels
                  </a>
                </Link>
              ) : (
                <Link href='/studio'>
                  <a className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'>
                    Open Creator Studio
                  </a>
                </Link>
              )}
            </div>
          ) : (
            visibleReels.map((reel) => (
            <article
              key={reel.id}
              id={reel.id}
              data-reel-id={reel.id}
              className='relative flex h-[76vh] w-full snap-start items-center justify-center overflow-hidden bg-black'
            >
              <video
                ref={(el) => {
                  videoRefs.current[reel.id] = el;
                }}
                src={reel.videoUrl}
                aria-label={`Reel video by ${reel.authorName}`}
                muted={muted || activeReelId !== reel.id}
                loop
                playsInline
                style={
                  reel.filterCss && reel.filterCss !== 'none'
                    ? { filter: reel.filterCss }
                    : undefined
                }
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration || 0;
                  if (dur > 0) {
                    setReelDurations((prev) => ({ ...prev, [reel.id]: dur }));
                  }
                }}
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  const dur = vid.duration || 0;
                  if (dur > 0 && !reelDurations[reel.id]) {
                    setReelDurations((prev) => ({ ...prev, [reel.id]: dur }));
                  }
                  const q = Math.floor((vid.currentTime || 0) * 10) / 10;
                  setReelTimes((prev) =>
                    prev[reel.id] === q ? prev : { ...prev, [reel.id]: q }
                  );
                }}
                onClick={(e) => {
                  const vid = e.currentTarget;
                  if (vid.paused) {
                    void vid.play().catch(() => undefined);
                    triggerPlaybackFlash(reel.id, 'play');
                  } else {
                    vid.pause();
                    triggerPlaybackFlash(reel.id, 'pause');
                  }
                }}
                className='h-full w-full cursor-pointer bg-black object-contain'
              />

              {/* Quick flash Play / Pause indicator on click */}
              {flashAction?.reelId === reel.id && (
                <div
                  aria-label={
                    flashAction.type === 'pause' ? 'Paused' : 'Playing'
                  }
                  className='pointer-events-none absolute inset-0 z-10 flex items-center justify-center'
                >
                  <div className='flex h-16 w-16 items-center justify-center rounded-full bg-black/65 text-white shadow-lg backdrop-blur-sm'>
                    {flashAction.type === 'pause' ? (
                      <svg
                        viewBox='0 0 24 24'
                        fill='currentColor'
                        className='h-8 w-8'
                        aria-hidden='true'
                      >
                        <path d='M6 5h4v14H6V5zm8 0h4v14h-4V5z' />
                      </svg>
                    ) : (
                      <svg
                        viewBox='0 0 24 24'
                        fill='currentColor'
                        className='ml-1 h-8 w-8'
                        aria-hidden='true'
                      >
                        <path d='M8 5.14v14l11-7-11-7z' />
                      </svg>
                    )}
                  </div>
                </div>
              )}

              {/* Bottom gradient & creator info */}
              <div className='pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/90 via-black/55 to-transparent' />
              <div className='absolute bottom-7 left-4 right-16 z-10 flex flex-col gap-2 text-white'>
                <div className='flex items-center gap-2.5'>
                  <UserAvatar
                    src={reel.avatar}
                    alt={reel.authorName}
                    username={reel.authorHandle}
                    size={36}
                    shape='square'
                  />
                  <Link href={`/reels?user=${encodeURIComponent(reel.authorHandle)}`}>
                    <a
                      onClick={(e) => e.stopPropagation()}
                      className='flex min-w-0 flex-col leading-tight hover:underline'
                    >
                      <span className='truncate text-sm font-extrabold text-white drop-shadow-sm'>
                        {reel.authorName}
                      </span>
                      <span className='truncate text-xs font-medium text-white/80 drop-shadow-sm'>
                        @{reel.authorHandle}
                      </span>
                    </a>
                  </Link>
                </div>
                <p className='text-xs leading-relaxed text-white/95 drop-shadow-sm'>
                  <RichReelText
                    text={reel.caption}
                    linkClassName='font-bold text-amber-300 hover:underline'
                  />
                </p>
                <div className='inline-flex w-fit items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm'>
                  <HeroIcon className='h-3.5 w-3.5' iconName='MusicalNoteIcon' />
                  <span className='max-w-[230px] truncate'>
                    {reel.soundTitle}
                  </span>
                </div>
              </div>

              {/* Right-side TikTok-style Action Rail */}
              <div className='absolute bottom-6 right-3 z-10 flex flex-col items-center gap-4 text-white'>
                <button
                  type='button'
                  aria-label={
                    reel.liked
                      ? `Unlike Reel (${reel.likes} likes)`
                      : `Like Reel (${reel.likes} likes)`
                  }
                  aria-pressed={!!reel.liked}
                  onClick={() => toggleLike(reel.id)}
                  className='flex flex-col items-center gap-1'
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm ${
                      reel.liked ? 'bg-accent-pink text-white' : 'bg-black/45'
                    }`}
                  >
                    <HeroIcon className='h-5 w-5' iconName='HeartIcon' />
                  </span>
                  <span className='text-[11px] font-bold'>{reel.likes}</span>
                </button>

                <button
                  type='button'
                  aria-label={`Comments (${reel.comments.length})`}
                  onClick={() =>
                    setActiveCommentReelId(
                      activeCommentReelId === reel.id ? null : reel.id
                    )
                  }
                  className='flex flex-col items-center gap-1'
                >
                  <span className='flex h-10 w-10 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm'>
                    <HeroIcon
                      className='h-5 w-5'
                      iconName='ChatBubbleOvalLeftIcon'
                    />
                  </span>
                  <span className='text-[11px] font-bold'>
                    {reel.comments.length}
                  </span>
                </button>

                <button
                  type='button'
                  aria-label={reel.saved ? 'Remove from saved' : 'Save Reel'}
                  aria-pressed={!!reel.saved}
                  onClick={() => toggleSave(reel.id)}
                  className='flex flex-col items-center gap-1'
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm ${
                      reel.saved ? 'bg-main-accent text-white' : 'bg-black/45'
                    }`}
                  >
                    <HeroIcon className='h-5 w-5' iconName='BookmarkIcon' />
                  </span>
                  <span className='text-[11px] font-bold'>Save</span>
                </button>

                <button
                  type='button'
                  aria-label='Share Reel'
                  onClick={() =>
                    setShareReel({
                      id: reel.id,
                      authorName: reel.authorName,
                      authorHandle: reel.authorHandle,
                      caption: reel.caption,
                      videoUrl: reel.videoUrl
                    })
                  }
                  className='flex flex-col items-center gap-1'
                >
                  <span className='flex h-10 w-10 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm'>
                    <HeroIcon className='h-5 w-5' iconName='ArrowUpTrayIcon' />
                  </span>
                  <span className='text-[11px] font-bold'>Share</span>
                </button>

                {user?.username &&
                  user.username.toLowerCase() ===
                    reel.authorHandle.toLowerCase() && (
                    <button
                      type='button'
                      aria-label='Delete Reel'
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteReel(reel);
                      }}
                      className='flex flex-col items-center gap-1'
                    >
                      <span className='flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-red-400 backdrop-blur-sm hover:bg-red-500 hover:text-white'>
                        <HeroIcon className='h-5 w-5' iconName='TrashIcon' />
                      </span>
                      <span className='text-[11px] font-bold'>Delete</span>
                    </button>
                  )}
              </div>

              {/* Interactive progression / scrub bar */}
              {(() => {
                const dur = reelDurations[reel.id] || 0;
                const cur = Math.min(reelTimes[reel.id] ?? 0, dur || 0);
                const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
                return (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className='group/scrub absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 px-3 pb-1.5 pt-2'
                  >
                    <div className='relative flex h-3 flex-1 items-center'>
                      <div className='h-1 w-full overflow-hidden rounded-full bg-white/30 transition-all group-hover/scrub:h-1.5'>
                        <div
                          className='h-full bg-main-accent transition-[width] duration-75'
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <input
                        type='range'
                        aria-label='Seek video position'
                        min={0}
                        max={dur > 0 ? dur : 1}
                        step={0.05}
                        value={cur}
                        onChange={(e) => {
                          const nextTime = Number(e.target.value);
                          const vid = videoRefs.current[reel.id];
                          if (vid) vid.currentTime = nextTime;
                          setReelTimes((prev) => ({
                            ...prev,
                            [reel.id]: nextTime
                          }));
                        }}
                        className='absolute inset-0 h-full w-full cursor-pointer opacity-0'
                      />
                    </div>
                    <span className='pointer-events-none shrink-0 text-[10px] font-semibold tabular-nums text-white/85 drop-shadow-sm'>
                      {formatReelTime(cur)} / {formatReelTime(dur)}
                    </span>
                  </div>
                );
              })()}
            </article>
            ))
          )}
        </div>

        {/* Up / Down Reel Navigation Arrows */}
        {(() => {
          const activeIndex = visibleReels.findIndex(
            (r) => r.id === activeReelId
          );
          const isFirstReel = activeIndex <= 0;
          const isLastReel =
            activeIndex === -1 || activeIndex >= visibleReels.length - 1;
          return (
            <div className='hidden flex-col justify-center gap-2 pl-3 sm:flex'>
              <button
                type='button'
                title='Previous Reel'
                aria-label='Previous Reel'
                disabled={isFirstReel}
                onClick={() => scrollStep(-1)}
                className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-sidebar-background shadow-sm hover:border-main-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-light-border dark:border-dark-border dark:disabled:hover:border-dark-border'
              >
                <HeroIcon className='h-5 w-5' iconName='ChevronUpIcon' />
              </button>
              <button
                type='button'
                title='Next Reel'
                aria-label='Next Reel'
                disabled={isLastReel}
                onClick={() => scrollStep(1)}
                className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-sidebar-background shadow-sm hover:border-main-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-light-border dark:border-dark-border dark:disabled:hover:border-dark-border'
              >
                <HeroIcon className='h-5 w-5' iconName='ChevronDownIcon' />
              </button>
            </div>
          );
        })()}
      </div>

      {/* Comments Bottom Sheet / Modal */}
      {activeCommentReel && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label={`Comments on @${activeCommentReel.authorHandle}’s Reel`}
          onClick={() => setActiveCommentReelId(null)}
          className='fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4'
        >
          <section
            onClick={(e) => e.stopPropagation()}
            className='flex max-h-[75vh] w-full max-w-md flex-col rounded-t-3xl border border-light-border bg-main-sidebar-background p-4 shadow-2xl dark:border-dark-border sm:rounded-2xl'
          >
            <div className='mb-3 flex items-center justify-between'>
              <p className='text-sm font-extrabold'>
                Comments on @{activeCommentReel.authorHandle}&rsquo;s Reel (
                {activeCommentReel.comments.length})
              </p>
              <button
                type='button'
                onClick={() => setActiveCommentReelId(null)}
                className='rounded-full px-2.5 py-1 text-xs font-bold text-light-secondary hover:bg-main-background hover:text-light-primary'
              >
                Close
              </button>
            </div>
            <form
              onSubmit={(e) => handleAddComment(e, activeCommentReel.id)}
              className='relative mb-3 flex flex-col gap-2'
            >
              {commentGif && (
                <div className='relative w-28 overflow-hidden rounded-xl border border-light-border dark:border-dark-border'>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={commentGif}
                    alt='Selected GIF'
                    className='h-20 w-full object-cover'
                  />
                  <button
                    type='button'
                    aria-label='Remove GIF'
                    onClick={() => setCommentGif(null)}
                    className='absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-[10px] font-bold text-white hover:bg-black'
                  >
                    ✕
                  </button>
                </div>
              )}
              <div className='flex items-center gap-1.5'>
                <input
                  type='text'
                  aria-label='Add a comment'
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder='Add a comment...'
                  className='min-w-0 flex-1 rounded-full border border-light-border bg-main-background px-3.5 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                />
                <div className='relative flex items-center gap-1'>
                  <button
                    type='button'
                    aria-label='Add emoji'
                    onClick={() => {
                      setShowCommentEmoji((v) => !v);
                      setShowCommentGif(false);
                    }}
                    className='flex h-8 w-8 items-center justify-center rounded-full text-main-accent transition hover:bg-main-accent/10'
                  >
                    <HeroIcon className='h-5 w-5' iconName='FaceSmileIcon' />
                  </button>
                  <button
                    type='button'
                    aria-label='Add GIF'
                    onClick={() => {
                      setShowCommentGif((v) => !v);
                      setShowCommentEmoji(false);
                    }}
                    className='flex h-8 items-center justify-center rounded-full px-2 text-[11px] font-extrabold text-main-accent transition hover:bg-main-accent/10'
                  >
                    GIF
                  </button>
                  {showCommentEmoji && (
                    <EmojiPicker
                      placement='top'
                      onEmojiClick={(emoji) => {
                        setCommentText((prev) => `${prev}${emoji}`);
                        setShowCommentEmoji(false);
                      }}
                      onClose={() => setShowCommentEmoji(false)}
                    />
                  )}
                  {showCommentGif && (
                    <GifPicker
                      placement='top'
                      onGifSelect={(url) => {
                        setCommentGif(url);
                        setShowCommentGif(false);
                      }}
                      onClose={() => setShowCommentGif(false)}
                    />
                  )}
                </div>
                <button
                  type='submit'
                  disabled={!commentText.trim() && !commentGif}
                  className='shrink-0 rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50'
                >
                  Post
                </button>
              </div>
              <div className='flex flex-wrap items-center gap-1'>
                {['😂', '❤️', '🔥', '👏', '😍', '🙌', '😮', '💯'].map((emoji) => (
                  <button
                    key={emoji}
                    type='button'
                    onClick={() => setCommentText((prev) => `${prev}${emoji}`)}
                    className='rounded-full border border-light-border bg-main-background px-2 py-0.5 text-sm transition hover:border-main-accent/50 hover:bg-main-accent/10 dark:border-dark-border'
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </form>
            <div className='flex flex-col gap-2 overflow-y-auto pr-1'>
              {activeCommentReel.comments.length === 0 ? (
                <p className='py-4 text-center text-xs text-light-secondary'>
                  No comments yet — be the first!
                </p>
              ) : (
                activeCommentReel.comments.map((c) => (
                  <div
                    key={c.id}
                    className='rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs dark:border-dark-border'
                  >
                    <Link href={`/reels?user=${encodeURIComponent(c.author)}`}>
                      <a className='font-bold hover:underline'>@{c.author}</a>
                    </Link>{' '}
                    <span className='text-light-secondary'>· {c.createdAt}</span>
                    {c.text && (
                      <p className='mt-0.5'>
                        <RichReelText
                          text={c.text}
                          linkClassName='font-semibold text-main-accent hover:underline'
                        />
                      </p>
                    )}
                    {c.gifUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.gifUrl}
                        alt='Comment GIF'
                        className='mt-1.5 max-h-36 rounded-lg object-cover'
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      <ReelShareModal
        reel={shareReel}
        currentUserId={user?.id ?? ''}
        onClose={() => setShareReel(null)}
      />

      {confirmDeleteReel && (
        <div
          role='dialog'
          aria-modal='true'
          aria-label='Delete Reel'
          onClick={() => setConfirmDeleteReel(null)}
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]'
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className='w-full max-w-xs rounded-2xl border border-light-border bg-main-sidebar-background p-5 text-center shadow-2xl dark:border-dark-border'
          >
            <h2 className='text-base font-extrabold'>Delete Reel?</h2>
            <p className='mt-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
              This will permanently remove your Reel from Villa Social.
            </p>
            <div className='mt-4 flex justify-center gap-2'>
              <button
                type='button'
                onClick={() => setConfirmDeleteReel(null)}
                className='rounded-full border border-light-border px-4 py-1.5 text-xs font-bold hover:border-main-accent dark:border-dark-border'
              >
                Cancel
              </button>
              <button
                type='button'
                onClick={() => void handleDeleteReel(confirmDeleteReel)}
                className='rounded-full bg-accent-red px-4 py-1.5 text-xs font-bold text-white hover:brightness-95'
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </MainContainer>
  );
}

ReelsPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
