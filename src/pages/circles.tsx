import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import { Button } from '@components/ui/button';
import { useAuth } from '@lib/context/auth-context';
import type { ReactElement, ReactNode, ChangeEvent } from 'react';

type CircleReply = {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
};

type CirclePost = {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
  flair?: string;
  imageUrl?: string;
  pinned?: boolean;
  likedByMe?: boolean;
  likesCount?: number;
  repostedByMe?: boolean;
  repostsCount?: number;
  bookmarkedByMe?: boolean;
  replies?: CircleReply[];
};

type CircleSettings = {
  privacy: 'public' | 'private';
  whoCanPost: 'everyone' | 'mods';
  allowImages: boolean;
  allowReplies: boolean;
  slowModeSeconds: 0 | 10 | 30 | 60 | 300;
  blockedWords: string[];
  notifications: 'all' | 'mentions' | 'muted';
};

type CircleReport = {
  id: string;
  postId: string;
  postSnippet: string;
  authorHandle: string;
  reason: string;
  reportedBy: string;
  reportedAt: string;
};

type CircleModLog = {
  id: string;
  actor: string;
  action: string;
  createdAt: string;
};

type Circle = {
  id: string;
  name: string;
  tag: string;
  description: string;
  bannerColor?: string;
  membersCount: number;
  joined: boolean;
  isOwner?: boolean;
  moderators?: string[];
  pendingRequests?: string[];
  mutedHandles?: string[];
  bannedHandles?: string[];
  reportedPosts?: CircleReport[];
  modLogs?: CircleModLog[];
  rules?: string[];
  settings?: CircleSettings;
  posts: CirclePost[];
};

const DEFAULT_SETTINGS: CircleSettings = {
  privacy: 'public',
  whoCanPost: 'everyone',
  allowImages: true,
  allowReplies: true,
  slowModeSeconds: 0,
  blockedWords: [],
  notifications: 'all'
};

const BANNER_THEMES = [
  { label: 'Amber Gold', value: 'from-amber-500 via-orange-500 to-rose-500' },
  { label: 'Emerald Studio', value: 'from-emerald-500 via-teal-500 to-cyan-600' },
  { label: 'Indigo Night', value: 'from-indigo-600 via-violet-600 to-purple-600' },
  { label: 'Crimson Vinyl', value: 'from-rose-500 via-red-500 to-orange-500' }
];

const POST_FLAIRS = ['Discussion', 'Demo', 'Question', 'Track ID', 'Announcement'];

const INTEREST_CATEGORIES = [
  'All',
  'Music',
  'Songcraft',
  'Broadcast',
  'Production',
  'Physical',
  'Live Gigs',
  'Film & TV',
  'Art & Design',
  'Gaming',
  'Tech',
  'Books',
  'Wellness'
];

const DEFAULT_RULES = [
  'Be respectful and welcoming to all members',
  'Keep posts relevant to this Circle’s topic',
  'No spam or unsolicited self-promotion'
];

const INITIAL_CIRCLES: Circle[] = [
  {
    id: 'songwriters-room',
    name: 'Songwriters & Guitarists',
    tag: 'Songcraft',
    description:
      'Chord voicings, lyric drafts, acoustic demos, and constructive feedback from working musicians.',
    bannerColor: 'from-amber-500 via-orange-500 to-rose-500',
    membersCount: 418,
    joined: true,
    pendingRequests: ['alexmercer'],
    rules: [
      'Share constructive, actionable feedback on demos',
      'Tag tuning or capo info when posting chord ideas',
      'Credit co-writers and collaborators'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: [
      {
        id: 'cp-1',
        authorName: 'Kayleigh Merez',
        authorHandle: 'kayleighmerez',
        text: 'Drop your favourite alternate tuning for melancholic open-chord verses. DADGAD has been winning this week.',
        createdAt: '2h ago',
        flair: 'Discussion',
        pinned: true,
        likesCount: 14,
        replies: [
          {
            id: 'cr-1',
            authorName: 'Leah Carter',
            authorHandle: 'leahcarter',
            text: 'Open C (CGCGCE) with a capo on 2nd fret has been magic for acoustic ballads.',
            createdAt: '1h ago'
          }
        ]
      },
      {
        id: 'cp-2',
        authorName: 'Leah Carter',
        authorHandle: 'leahcarter',
        text: 'Just uploaded a rough bridge demo in the main feed using the new MP3 uploader — curious what everyone thinks of the harmony.',
        createdAt: '5h ago',
        flair: 'Demo',
        likesCount: 9,
        replies: []
      }
    ]
  },
  {
    id: 'km-radio-drive',
    name: 'KM Radio Drive Club',
    tag: 'Broadcast',
    description:
      'Live show chat, track IDs, listener shoutouts, and afternoon drive requests from Penzance to everywhere.',
    bannerColor: 'from-indigo-600 via-violet-600 to-purple-600',
    membersCount: 692,
    joined: true,
    rules: [
      'Keep track requests family-friendly for afternoon drive',
      'Include artist + song title when suggesting tracks',
      'Shout out local venues and indie artists'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: [
      {
        id: 'cp-3',
        authorName: 'Sam Reid',
        authorHandle: 'samreid',
        text: 'Afternoon Drive starts at 4pm UK time — drop any indie tracks you want spun on air!',
        createdAt: '1h ago',
        flair: 'Track ID',
        pinned: true,
        likesCount: 21,
        replies: []
      }
    ]
  },
  {
    id: 'studio-mixers',
    name: 'Studio & Mix Engineers',
    tag: 'Production',
    description:
      'Mixing chains, mic placement, mastering loudness targets, and lossless stem swaps.',
    bannerColor: 'from-emerald-500 via-teal-500 to-cyan-600',
    membersCount: 284,
    joined: false,
    rules: [
      'Share signal chain / settings when asking for mix advice',
      'No unrequested loudness wars — keep feedback helpful',
      'Label stem links clearly with BPM and key'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: [
      {
        id: 'cp-4',
        authorName: 'KM Studio',
        authorHandle: 'kmrecords',
        text: 'What is your go-to bus compressor setting for live drums without squashing the room mics?',
        createdAt: '1d ago',
        flair: 'Question',
        likesCount: 7,
        replies: []
      }
    ]
  },
  {
    id: 'vinyl-pressings',
    name: 'Vinyl & Pressing Room',
    tag: 'Physical',
    description:
      'Test pressings, sleeve art, indie record shops, and limited run drops.',
    bannerColor: 'from-rose-500 via-red-500 to-orange-500',
    membersCount: 195,
    joined: false,
    rules: [
      'Be honest about pressing condition and grading',
      'Support independent record shops and pressing plants',
      'No scalping or marked-up resale links'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: []
  },
  {
    id: 'live-gigs',
    name: 'Live Gigs & Open Mics',
    tag: 'Live Gigs',
    description:
      'Tour dates, grassroots venues, acoustic open mic nights, and setlist reviews.',
    bannerColor: 'from-amber-500 via-orange-500 to-rose-500',
    membersCount: 342,
    joined: false,
    rules: [
      'Include city, venue, and date when posting gig listings',
      'Support local grassroots venues and opening acts',
      'No ticket scalping above face value'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: []
  },
  {
    id: 'indie-film-scores',
    name: 'Indie Film & Soundtracks',
    tag: 'Film & TV',
    description:
      'Cinema talk, film scoring, sync licensing, and favourite screen needle-drops.',
    bannerColor: 'from-indigo-600 via-violet-600 to-purple-600',
    membersCount: 267,
    joined: false,
    rules: [
      'Use spoiler warnings for recent film releases',
      'Credit composers and music supervisors',
      'Keep critiques constructive'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: []
  },
  {
    id: 'album-art-design',
    name: 'Album Art & Visuals',
    tag: 'Art & Design',
    description:
      'Cover art, typography, gig posters, photography, and visual identity for releases.',
    bannerColor: 'from-rose-500 via-red-500 to-orange-500',
    membersCount: 214,
    joined: false,
    rules: [
      'Credit photographers, illustrators, and designers',
      'No AI-spam without disclosure',
      'Constructive feedback only on WIP artwork'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: []
  },
  {
    id: 'synth-gear-tech',
    name: 'Synth & Gear Nerds',
    tag: 'Tech',
    description:
      'Analog synths, pedalboards, DAW workflows, plugins, and studio hardware.',
    bannerColor: 'from-emerald-500 via-teal-500 to-cyan-600',
    membersCount: 389,
    joined: false,
    rules: [
      'Share patch notes or signal order when demoing gear',
      'No gatekeeping over budget vs vintage gear',
      'Keep buy/sell links out of main discussions'
    ],
    settings: { ...DEFAULT_SETTINGS },
    posts: []
  }
];

const STORAGE_KEY = 'villa_social_circles_v2';

export default function CirclesPage(): JSX.Element {
  const { user } = useAuth();
  const [circles, setCircles] = useState<Circle[]>(INITIAL_CIRCLES);
  const [activeCircleId, setActiveCircleId] = useState<string | null>(null);
  const [directoryTab, setDirectoryTab] = useState<'all' | 'joined'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [communityTab, setCommunityTab] = useState<
    'feed' | 'rules' | 'members' | 'mod' | 'settings'
  >('feed');
  const [feedSort, setFeedSort] = useState<'latest' | 'top'>('latest');

  // Create Circle form
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('Music');
  const [newDesc, setNewDesc] = useState('');
  const [newBanner, setNewBanner] = useState(BANNER_THEMES[0].value);
  const [newRulesText, setNewRulesText] = useState('');
  const [newPrivacy, setNewPrivacy] = useState<'public' | 'private'>('public');

  // Post composer inside a Circle
  const [newPostText, setNewPostText] = useState('');
  const [newPostFlair, setNewPostFlair] = useState('Discussion');
  const [newPostImage, setNewPostImage] = useState('');
  const [lastPostAtByCircle, setLastPostAtByCircle] = useState<
    Record<string, number>
  >({});

  // Inline replies & rules editor
  const [openReplyPostId, setOpenReplyPostId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [newRuleInput, setNewRuleInput] = useState('');

  // Discord-style Settings form state (synced when opening a Circle)
  const [editName, setEditName] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editBanner, setEditBanner] = useState(BANNER_THEMES[0].value);
  const [blockedWordsDraft, setBlockedWordsDraft] = useState('');
  const [confirmDeleteCircle, setConfirmDeleteCircle] = useState(false);

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ??
        localStorage.getItem('villa_social_circles_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Circle[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hydrated = parsed.map((c) =>
            c.id === 'songwriters-room' && c.pendingRequests === undefined
              ? { ...c, pendingRequests: ['alexmercer'] }
              : c
          );
          const existingIds = new Set(hydrated.map((c) => c.id));
          const missing = INITIAL_CIRCLES.filter((c) => !existingIds.has(c.id));
          setCircles([...hydrated, ...missing]);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const activeCircle = useMemo(
    () => circles.find((c) => c.id === activeCircleId) ?? null,
    [circles, activeCircleId]
  );

  useEffect(() => {
    if (!activeCircle) return;
    setEditName(activeCircle.name);
    setEditTag(activeCircle.tag);
    setEditDesc(activeCircle.description);
    setEditBanner(activeCircle.bannerColor ?? BANNER_THEMES[0].value);
    setBlockedWordsDraft(
      (activeCircle.settings?.blockedWords ?? []).join(', ')
    );
    setConfirmDeleteCircle(false);
  }, [activeCircleId]); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (next: Circle[]): void => {
    setCircles(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const activeSettings: CircleSettings = activeCircle?.settings ?? DEFAULT_SETTINGS;
  const myHandle = user?.username ?? 'member';
  const isModOrOwner = Boolean(
    activeCircle?.isOwner || activeCircle?.moderators?.includes(myHandle)
  );
  const canViewPrivateFeed =
    activeSettings.privacy === 'public' || Boolean(activeCircle?.joined);
  const canPostHere =
    activeSettings.whoCanPost === 'everyone' || isModOrOwner;

  const availableTags = useMemo(() => {
    const set = new Set<string>(INTEREST_CATEGORIES);
    circles.forEach((c) => set.add(c.tag));
    return Array.from(set);
  }, [circles]);

  const visibleCircles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return circles.filter((c) => {
      if (directoryTab === 'joined' && !c.joined) return false;
      if (selectedTag !== 'All' && c.tag !== selectedTag) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [circles, directoryTab, selectedTag, searchQuery]);

  const sortedPosts = useMemo(() => {
    if (!activeCircle) return [];
    const list = [...activeCircle.posts];
    list.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      if (feedSort === 'top') {
        return (b.likesCount ?? 0) - (a.likesCount ?? 0);
      }
      return 0;
    });
    return list;
  }, [activeCircle, feedSort]);

  const toggleJoin = (id: string): void => {
    const next = circles.map((c) => {
      if (c.id !== id) return c;
      const isPrivate = (c.settings?.privacy ?? 'public') === 'private';
      if (!c.joined && isPrivate) {
        const pending = c.pendingRequests ?? [];
        if (pending.includes(myHandle)) {
          toast('Join request already pending');
          return c;
        }
        toast.success(`Requested to join ${c.name}`);
        return { ...c, pendingRequests: [...pending, myHandle] };
      }
      const joined = !c.joined;
      toast.success(joined ? `Joined ${c.name}` : `Left ${c.name}`);
      return {
        ...c,
        joined,
        membersCount: Math.max(0, c.membersCount + (joined ? 1 : -1))
      };
    });
    persist(next);
  };

  const handleCreateCircle = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Enter a Circle name');
      return;
    }
    const parsedRules = newRulesText
      .split('\n')
      .map((r) => r.trim())
      .filter(Boolean);
    const created: Circle = {
      id: `circle-${Date.now()}`,
      name: newName.trim(),
      tag: newTag.trim() || 'Music',
      description: newDesc.trim() || 'A member-led Villa Circle.',
      bannerColor: newBanner,
      membersCount: 1,
      joined: true,
      isOwner: true,
      moderators: [myHandle],
      rules: parsedRules.length > 0 ? parsedRules : DEFAULT_RULES,
      settings: { ...DEFAULT_SETTINGS, privacy: newPrivacy },
      posts: []
    };
    const next = [created, ...circles];
    persist(next);
    setActiveCircleId(created.id);
    setCommunityTab('feed');
    setNewName('');
    setNewDesc('');
    setNewRulesText('');
    setNewPrivacy('public');
    setShowCreate(false);
    toast.success(`Created ${created.name}`);
  };

  const checkBlockedWords = (text: string): string | null => {
    const words = activeSettings.blockedWords ?? [];
    const lower = text.toLowerCase();
    return words.find((w) => w && lower.includes(w.toLowerCase())) ?? null;
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setNewPostImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePostToCircle = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!activeCircle || (!newPostText.trim() && !newPostImage)) return;
    if (activeCircle.bannedHandles?.includes(myHandle)) {
      toast.error('You are banned from this Circle');
      return;
    }
    if (activeCircle.mutedHandles?.includes(myHandle)) {
      toast.error('You are muted in this Circle');
      return;
    }
    if (!canPostHere) {
      toast.error('Only Admins & Moderators can post in this Circle');
      return;
    }
    const blocked = checkBlockedWords(newPostText);
    if (blocked) {
      toast.error(`Blocked by Circle word filter: "${blocked}"`);
      return;
    }
    const slowSecs = activeSettings.slowModeSeconds;
    if (slowSecs > 0 && !isModOrOwner) {
      const last = lastPostAtByCircle[activeCircle.id] ?? 0;
      const elapsed = Math.floor((Date.now() - last) / 1000);
      if (elapsed < slowSecs) {
        toast.error(
          `Slow mode active — wait ${slowSecs - elapsed}s before posting`
        );
        return;
      }
    }
    const post: CirclePost = {
      id: `cp-${Date.now()}`,
      authorName: user?.name ?? 'Villa Member',
      authorHandle: myHandle,
      text: newPostText.trim(),
      createdAt: 'Just now',
      flair: newPostFlair,
      imageUrl: newPostImage || undefined,
      likesCount: 0,
      likedByMe: false,
      replies: []
    };
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            joined: true,
            membersCount: c.joined ? c.membersCount : c.membersCount + 1,
            posts: [post, ...c.posts]
          }
        : c
    );
    persist(next);
    setLastPostAtByCircle((prev) => ({
      ...prev,
      [activeCircle.id]: Date.now()
    }));
    setNewPostText('');
    setNewPostImage('');
    toast.success('Posted to Circle');
  };

  const handleToggleLike = (postId: string): void => {
    if (!activeCircle) return;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      return {
        ...c,
        posts: c.posts.map((p) => {
          if (p.id !== postId) return p;
          const liked = !p.likedByMe;
          return {
            ...p,
            likedByMe: liked,
            likesCount: Math.max(0, (p.likesCount ?? 0) + (liked ? 1 : -1))
          };
        })
      };
    });
    persist(next);
  };

  const handleToggleRepost = (postId: string): void => {
    if (!activeCircle) return;
    let didRepost = false;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      return {
        ...c,
        posts: c.posts.map((p) => {
          if (p.id !== postId) return p;
          const reposted = !p.repostedByMe;
          didRepost = reposted;
          return {
            ...p,
            repostedByMe: reposted,
            repostsCount: Math.max(
              0,
              (p.repostsCount ?? 0) + (reposted ? 1 : -1)
            )
          };
        })
      };
    });
    persist(next);
    toast.success(didRepost ? 'Reposted' : 'Removed Repost');
  };

  const handleToggleBookmark = (postId: string): void => {
    if (!activeCircle) return;
    let didSave = false;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      return {
        ...c,
        posts: c.posts.map((p) => {
          if (p.id !== postId) return p;
          const saved = !p.bookmarkedByMe;
          didSave = saved;
          return { ...p, bookmarkedByMe: saved };
        })
      };
    });
    persist(next);
    toast.success(
      didSave ? 'Post added to your Bookmarks' : 'Post removed from your Bookmarks'
    );
  };

  const handleShareCirclePost = async (post: CirclePost): Promise<void> => {
    const shareUrl = `${window.location.origin}/circles#${post.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Copied link to post');
    } catch {
      toast.success('Share link ready');
    }
  };

  const handleTogglePin = (postId: string): void => {
    if (!activeCircle) return;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      return {
        ...c,
        posts: c.posts.map((p) =>
          p.id === postId ? { ...p, pinned: !p.pinned } : p
        )
      };
    });
    persist(next);
    toast.success('Updated pinned post');
  };

  const handleDeletePost = (postId: string): void => {
    if (!activeCircle) return;
    const logEntry: CircleModLog = {
      id: `ml-${Date.now()}`,
      actor: myHandle,
      action: `Removed post ${postId}`,
      createdAt: 'Just now'
    };
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            posts: c.posts.filter((p) => p.id !== postId),
            reportedPosts: (c.reportedPosts ?? []).filter(
              (r) => r.postId !== postId
            ),
            modLogs: [logEntry, ...(c.modLogs ?? [])].slice(0, 30)
          }
        : c
    );
    persist(next);
    toast.success('Post removed from Circle');
  };

  const handleReportPost = (post: CirclePost): void => {
    if (!activeCircle) return;
    const already = (activeCircle.reportedPosts ?? []).some(
      (r) => r.postId === post.id
    );
    if (already) {
      toast('Already in Mod Queue for review');
      return;
    }
    const report: CircleReport = {
      id: `rep-${Date.now()}`,
      postId: post.id,
      postSnippet: post.text.slice(0, 120) || 'Image post',
      authorHandle: post.authorHandle,
      reason: 'Flagged for moderator review',
      reportedBy: myHandle,
      reportedAt: 'Just now'
    };
    const logEntry: CircleModLog = {
      id: `ml-${Date.now()}`,
      actor: myHandle,
      action: `Reported @${post.authorHandle}'s post`,
      createdAt: 'Just now'
    };
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            reportedPosts: [report, ...(c.reportedPosts ?? [])],
            modLogs: [logEntry, ...(c.modLogs ?? [])].slice(0, 30)
          }
        : c
    );
    persist(next);
    toast.success('Reported to Circle Mod Queue');
  };

  const handleDismissReport = (reportId: string): void => {
    if (!activeCircle) return;
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            reportedPosts: (c.reportedPosts ?? []).filter(
              (r) => r.id !== reportId
            )
          }
        : c
    );
    persist(next);
    toast.success('Report dismissed');
  };

  const handleToggleMute = (handle: string): void => {
    if (!activeCircle) return;
    const muted = activeCircle.mutedHandles ?? [];
    const isMuted = muted.includes(handle);
    const nextMuted = isMuted
      ? muted.filter((h) => h !== handle)
      : [...muted, handle];
    const logEntry: CircleModLog = {
      id: `ml-${Date.now()}`,
      actor: myHandle,
      action: isMuted ? `Unmuted @${handle}` : `Muted @${handle}`,
      createdAt: 'Just now'
    };
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            mutedHandles: nextMuted,
            modLogs: [logEntry, ...(c.modLogs ?? [])].slice(0, 30)
          }
        : c
    );
    persist(next);
    toast.success(isMuted ? `Unmuted @${handle}` : `Muted @${handle}`);
  };

  const handleBanMember = (handle: string): void => {
    if (!activeCircle) return;
    const banned = activeCircle.bannedHandles ?? [];
    if (banned.includes(handle)) return;
    const logEntry: CircleModLog = {
      id: `ml-${Date.now()}`,
      actor: myHandle,
      action: `Banned @${handle} from Circle`,
      createdAt: 'Just now'
    };
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            bannedHandles: [...banned, handle],
            moderators: (c.moderators ?? []).filter((m) => m !== handle),
            pendingRequests: (c.pendingRequests ?? []).filter(
              (h) => h !== handle
            ),
            posts: c.posts.filter((p) => p.authorHandle !== handle),
            reportedPosts: (c.reportedPosts ?? []).filter(
              (r) => r.authorHandle !== handle
            ),
            membersCount: Math.max(0, c.membersCount - 1),
            modLogs: [logEntry, ...(c.modLogs ?? [])].slice(0, 30)
          }
        : c
    );
    persist(next);
    toast.success(`Banned @${handle}`);
  };

  const handleUnbanMember = (handle: string): void => {
    if (!activeCircle) return;
    const logEntry: CircleModLog = {
      id: `ml-${Date.now()}`,
      actor: myHandle,
      action: `Unbanned @${handle}`,
      createdAt: 'Just now'
    };
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            bannedHandles: (c.bannedHandles ?? []).filter((h) => h !== handle),
            modLogs: [logEntry, ...(c.modLogs ?? [])].slice(0, 30)
          }
        : c
    );
    persist(next);
    toast.success(`Unbanned @${handle}`);
  };

  const handleAddReply = (e: React.FormEvent, postId: string): void => {
    e.preventDefault();
    const text = replyDraft.trim();
    if (!activeCircle || !text) return;
    if (!activeSettings.allowReplies) {
      toast.error('Replies are disabled in this Circle');
      return;
    }
    const blocked = checkBlockedWords(text);
    if (blocked) {
      toast.error(`Blocked by Circle word filter: "${blocked}"`);
      return;
    }
    const reply: CircleReply = {
      id: `cr-${Date.now()}`,
      authorName: user?.name ?? 'Villa Member',
      authorHandle: myHandle,
      text,
      createdAt: 'Just now'
    };
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      return {
        ...c,
        posts: c.posts.map((p) =>
          p.id === postId ? { ...p, replies: [...(p.replies ?? []), reply] } : p
        )
      };
    });
    persist(next);
    setReplyDraft('');
    toast.success('Reply posted');
  };

  const handleAddRule = (e: React.FormEvent): void => {
    e.preventDefault();
    const rule = newRuleInput.trim();
    if (!rule || !activeCircle) return;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      const existing = c.rules ?? DEFAULT_RULES;
      return { ...c, rules: [...existing, rule] };
    });
    persist(next);
    setNewRuleInput('');
    toast.success('Circle rule added');
  };

  const handleRemoveRule = (index: number): void => {
    if (!activeCircle) return;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      const existing = c.rules ?? DEFAULT_RULES;
      return { ...c, rules: existing.filter((_, i) => i !== index) };
    });
    persist(next);
    toast.success('Circle rule removed');
  };

  const updateActiveSettings = (patch: Partial<CircleSettings>): void => {
    if (!activeCircle) return;
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            settings: { ...(c.settings ?? DEFAULT_SETTINGS), ...patch }
          }
        : c
    );
    persist(next);
  };

  const handleSaveOverview = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!activeCircle || !editName.trim()) {
      toast.error('Circle name cannot be empty');
      return;
    }
    const next = circles.map((c) =>
      c.id === activeCircle.id
        ? {
            ...c,
            name: editName.trim(),
            tag: editTag.trim() || c.tag,
            description: editDesc.trim() || c.description,
            bannerColor: editBanner
          }
        : c
    );
    persist(next);
    toast.success('Circle settings saved');
  };

  const handleSaveBlockedWords = (e: React.FormEvent): void => {
    e.preventDefault();
    const parsed = blockedWordsDraft
      .split(',')
      .map((w) => w.trim())
      .filter(Boolean);
    updateActiveSettings({ blockedWords: parsed });
    toast.success('Auto-mod word filter updated');
  };

  const handleToggleModerator = (handle: string): void => {
    if (!activeCircle) return;
    const mods = activeCircle.moderators ?? [];
    const isMod = mods.includes(handle);
    const nextMods = isMod
      ? mods.filter((m) => m !== handle)
      : [...mods, handle];
    const next = circles.map((c) =>
      c.id === activeCircle.id ? { ...c, moderators: nextMods } : c
    );
    persist(next);
    toast.success(
      isMod
        ? `Removed @${handle} as Moderator`
        : `Promoted @${handle} to Moderator`
    );
  };

  const handleApproveRequest = (handle: string, approve: boolean): void => {
    if (!activeCircle) return;
    const next = circles.map((c) => {
      if (c.id !== activeCircle.id) return c;
      const remaining = (c.pendingRequests ?? []).filter((h) => h !== handle);
      return {
        ...c,
        pendingRequests: remaining,
        joined: approve && handle === myHandle ? true : c.joined,
        membersCount: approve ? c.membersCount + 1 : c.membersCount
      };
    });
    persist(next);
    toast.success(
      approve ? `Approved @${handle}` : `Declined @${handle}`
    );
  };

  const handleDeleteCircle = (): void => {
    if (!activeCircle) return;
    const deletedName = activeCircle.name;
    const next = circles.filter((c) => c.id !== activeCircle.id);
    persist(next);
    setActiveCircleId(null);
    toast.success(`Deleted ${deletedName}`);
  };

  return (
    <MainContainer className='md:h-[calc(100vh-2rem)] md:min-h-0'>
      <SEO
        title={
          activeCircle
            ? `${activeCircle.name} / Circles / Villa Social`
            : 'Circles / Villa Social'
        }
      />

      {!activeCircle ? (
        <>
          <MainHeader
            useMobileSidebar
            title='Circles'
            className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'
          >
            <div className='flex items-center gap-2'>
              <div className='inline-flex rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
                <button
                  type='button'
                  onClick={() => setDirectoryTab('all')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    directoryTab === 'all'
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
                  }`}
                >
                  Discover
                </button>
                <button
                  type='button'
                  onClick={() => setDirectoryTab('joined')}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    directoryTab === 'joined'
                      ? 'bg-main-accent text-white'
                      : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
                  }`}
                >
                  My Circles
                </button>
              </div>
              <Button
                type='button'
                onClick={() => setShowCreate((v) => !v)}
                className='rounded-full bg-main-accent px-3 py-1.5 text-xs font-bold text-white hover:brightness-95'
              >
                + New Circle
              </Button>
            </div>
          </MainHeader>

          {showCreate && (
            <form
              onSubmit={handleCreateCircle}
              className='flex flex-col gap-3 border-b border-light-border bg-main-background/60 p-4 dark:border-dark-border'
            >
              <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
                Start a new Circle
              </p>
              <div className='grid gap-2 sm:grid-cols-2'>
                <input
                  type='text'
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder='Circle name (e.g. Late Night Synth Club)'
                  className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                />
                <input
                  type='text'
                  list='circle-categories'
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder='Topic tag (e.g. Songcraft, Gaming, Tech)'
                  className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                />
                <datalist id='circle-categories'>
                  {INTEREST_CATEGORIES.filter((t) => t !== 'All').map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder='What is this Circle about?'
                className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
              />
              <textarea
                rows={3}
                value={newRulesText}
                onChange={(e) => setNewRulesText(e.target.value)}
                placeholder='Circle rules (one per line, optional — default community rules apply if blank)'
                className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
              />
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='text-xs font-semibold text-light-secondary'>
                    Banner:
                  </span>
                  {BANNER_THEMES.map((t) => (
                    <button
                      key={t.label}
                      type='button'
                      onClick={() => setNewBanner(t.value)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        newBanner === t.value
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border text-light-secondary dark:border-dark-border'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className='flex items-center gap-1.5 text-xs'>
                  <span className='font-semibold text-light-secondary'>
                    Privacy:
                  </span>
                  {(['public', 'private'] as const).map((mode) => (
                    <button
                      key={mode}
                      type='button'
                      onClick={() => setNewPrivacy(mode)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${
                        newPrivacy === mode
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border text-light-secondary dark:border-dark-border'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <div className='flex justify-end gap-2'>
                <button
                  type='button'
                  onClick={() => setShowCreate(false)}
                  className='rounded-full border border-light-border px-4 py-1.5 text-xs font-bold dark:border-dark-border'
                >
                  Cancel
                </button>
                <button
                  type='submit'
                  className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                >
                  Create Circle
                </button>
              </div>
            </form>
          )}

          {/* Directory Search & Topic Filter Pills */}
          <div className='flex flex-col gap-2.5 border-b border-light-border px-4 py-3 dark:border-dark-border'>
            <div className='flex items-center gap-2 rounded-full border border-light-border bg-main-background px-3 py-1.5 dark:border-dark-border'>
              <HeroIcon
                className='h-4 w-4 text-light-secondary'
                iconName='MagnifyingGlassIcon'
              />
              <input
                type='search'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search Circles by name, topic, or interest...'
                className='w-full bg-transparent text-sm outline-none'
              />
            </div>
            <div className='flex flex-wrap gap-1.5'>
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  type='button'
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    selectedTag === tag
                      ? 'bg-main-accent text-white'
                      : 'border border-light-border bg-main-background text-light-secondary hover:border-main-accent dark:border-dark-border dark:text-dark-secondary'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Community Directory Cards */}
          <section className='min-h-0 flex-1 overflow-y-scroll p-4 pb-24 md:pb-6'>
            <div className='grid gap-3 sm:grid-cols-2'>
            {visibleCircles.length === 0 ? (
              <div className='col-span-full rounded-2xl border border-light-border p-8 text-center text-sm text-light-secondary dark:border-dark-border'>
                No Circles match your filter. Try another topic or create a new
                Circle!
              </div>
            ) : (
              visibleCircles.map((circle) => {
                const isPrivate =
                  (circle.settings?.privacy ?? 'public') === 'private';
                const isPending =
                  circle.pendingRequests?.includes(myHandle) ?? false;
                return (
                  <div
                    key={circle.id}
                    onClick={() => {
                      setActiveCircleId(circle.id);
                      setCommunityTab('feed');
                    }}
                    className='group cursor-pointer overflow-hidden rounded-2xl border border-light-border bg-main-background/50 transition-all hover:border-main-accent hover:shadow-md dark:border-dark-border'
                  >
                    <div
                      className={`h-16 bg-gradient-to-r ${
                        circle.bannerColor ?? BANNER_THEMES[0].value
                      } relative`}
                    >
                      <span className='absolute left-3 top-2.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm'>
                        {circle.tag}
                        {isPrivate ? ' · Private' : ''}
                      </span>
                      <button
                        type='button'
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleJoin(circle.id);
                        }}
                        className={`absolute right-3 top-2.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                          circle.joined
                            ? 'bg-white/90 text-light-primary hover:bg-white'
                            : isPending
                            ? 'bg-white/80 text-light-secondary'
                            : 'bg-main-accent text-white hover:brightness-95'
                        }`}
                      >
                        {circle.joined
                          ? 'Joined'
                          : isPending
                          ? 'Requested'
                          : isPrivate
                          ? 'Request'
                          : 'Join'}
                      </button>
                    </div>
                    <div className='p-3.5'>
                      <h2 className='text-sm font-extrabold text-light-primary group-hover:text-main-accent dark:text-dark-primary'>
                        {circle.name}
                      </h2>
                      <p className='mt-1 line-clamp-2 break-words [overflow-wrap:anywhere] text-xs text-light-secondary dark:text-dark-secondary'>
                        {circle.description}
                      </p>
                      <div className='mt-3 flex items-center justify-between text-[11px] font-semibold text-light-secondary dark:text-dark-secondary'>
                        <span className='flex items-center gap-1'>
                          <HeroIcon
                            className='h-3.5 w-3.5'
                            iconName='UsersIcon'
                          />
                          {circle.membersCount.toLocaleString()} members
                        </span>
                        <span>
                          {(circle.rules ?? DEFAULT_RULES).length} rules ·{' '}
                          {circle.posts.length}{' '}
                          {circle.posts.length === 1 ? 'post' : 'posts'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            </div>
          </section>
        </>
      ) : (
        /* Dedicated X-Community + Discord-Settings Circle View */
        <div className='flex min-h-0 flex-1 flex-col overflow-y-scroll pb-24 md:pb-8'>
          <div className='sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-light-border bg-main-background/90 px-4 py-2.5 backdrop-blur-md dark:border-dark-border'>
            <div className='flex min-w-0 items-center gap-2.5'>
              <button
                type='button'
                aria-label='Back to all Circles'
                onClick={() => setActiveCircleId(null)}
                className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-main-sidebar-background'
              >
                <HeroIcon className='h-4 w-4' iconName='ArrowLeftIcon' />
              </button>
              <div className='min-w-0'>
                <h2 className='truncate text-base font-extrabold text-light-primary dark:text-dark-primary'>
                  {activeCircle.name}
                </h2>
                <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                  {activeCircle.membersCount.toLocaleString()} members ·{' '}
                  {activeCircle.tag}
                  {activeSettings.privacy === 'private' ? ' · Private' : ''}
                </p>
              </div>
            </div>
            <div className='flex shrink-0 items-center gap-2'>
              <button
                type='button'
                aria-label='Circle settings'
                onClick={() => setCommunityTab('settings')}
                className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border hover:border-main-accent dark:border-dark-border'
              >
                <HeroIcon className='h-4 w-4' iconName='Cog6ToothIcon' />
              </button>
              <button
                type='button'
                aria-label='Share Circle'
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    toast.success('Circle link copied');
                  } catch {
                    toast.success('Share link ready');
                  }
                }}
                className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border hover:border-main-accent dark:border-dark-border'
              >
                <HeroIcon className='h-4 w-4' iconName='ShareIcon' />
              </button>
              <button
                type='button'
                onClick={() => toggleJoin(activeCircle.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  activeCircle.joined
                    ? 'border border-light-border bg-main-sidebar-background text-light-primary dark:border-dark-border dark:text-dark-primary'
                    : 'bg-main-accent text-white'
                }`}
              >
                {activeCircle.joined
                  ? 'Joined'
                  : activeSettings.privacy === 'private'
                  ? activeCircle.pendingRequests?.includes(myHandle)
                    ? 'Requested'
                    : 'Request to Join'
                  : 'Join'}
              </button>
            </div>
          </div>

          {/* Community Hero Banner */}
          <div
            className={`relative h-28 bg-gradient-to-r ${
              activeCircle.bannerColor ?? BANNER_THEMES[0].value
            } px-4 py-3`}
          >
            <div className='flex h-full items-end justify-between'>
              <span className='rounded-full bg-black/50 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm'>
                {activeCircle.tag} Community
                {activeSettings.privacy === 'private' ? ' · Private' : ''}
              </span>
              {isModOrOwner && (
                <span className='rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-light-primary'>
                  {activeCircle.isOwner ? 'Admin' : 'Moderator'}
                </span>
              )}
            </div>
          </div>

          <div className='border-b border-light-border px-4 py-3 dark:border-dark-border'>
            <p className='break-words [overflow-wrap:anywhere] text-sm text-light-primary dark:text-dark-primary'>
              {activeCircle.description}
            </p>
            <div className='mt-2 flex flex-wrap items-center gap-3 text-xs text-light-secondary dark:text-dark-secondary'>
              <span className='font-semibold'>
                {activeCircle.membersCount.toLocaleString()} Members
              </span>
              <span>·</span>
              <button
                type='button'
                onClick={() => setCommunityTab('rules')}
                className='inline-flex items-center gap-1 font-semibold text-main-accent hover:underline'
              >
                <HeroIcon className='h-3.5 w-3.5' iconName='ShieldCheckIcon' />
                {(activeCircle.rules ?? DEFAULT_RULES).length} Community Rules
              </button>
              {activeSettings.slowModeSeconds > 0 && (
                <>
                  <span>·</span>
                  <span className='font-semibold'>
                    Slow mode: {activeSettings.slowModeSeconds}s
                  </span>
                </>
              )}
            </div>
          </div>

          {((activeCircle.pendingRequests?.length ?? 0) > 0 ||
            (activeCircle.reportedPosts?.length ?? 0) > 0) && (
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-main-accent/30 bg-main-accent/10 px-4 py-2 text-xs'>
              <span className='font-bold text-main-accent'>
                Mod Queue:{' '}
                {(activeCircle.pendingRequests?.length ?? 0) > 0 &&
                  `${activeCircle.pendingRequests?.length} join request(s)`}
                {(activeCircle.pendingRequests?.length ?? 0) > 0 &&
                  (activeCircle.reportedPosts?.length ?? 0) > 0 &&
                  ' · '}
                {(activeCircle.reportedPosts?.length ?? 0) > 0 &&
                  `${activeCircle.reportedPosts?.length} reported post(s)`}
              </span>
              <button
                type='button'
                onClick={() => setCommunityTab('mod')}
                className='rounded-full bg-main-accent px-3 py-1 font-bold text-white'
              >
                Review Queue
              </button>
            </div>
          )}

          {/* Community Sub-Tabs: Feed / About & Rules / Members / Mod Queue / Settings */}
          <div className='grid grid-cols-5 border-b border-light-border text-[11px] font-bold sm:text-xs dark:border-dark-border'>
            {(
              [
                ['feed', 'Feed'],
                ['rules', 'About & Rules'],
                ['members', 'Members'],
                [
                  'mod',
                  `Mod Queue${
                    (activeCircle.pendingRequests?.length ?? 0) +
                      (activeCircle.reportedPosts?.length ?? 0) >
                    0
                      ? ` (${
                          (activeCircle.pendingRequests?.length ?? 0) +
                          (activeCircle.reportedPosts?.length ?? 0)
                        })`
                      : ''
                  }`
                ],
                ['settings', 'Settings']
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type='button'
                onClick={() => setCommunityTab(key)}
                className={`border-b-2 px-1 py-3 text-center transition-colors ${
                  communityTab === key
                    ? 'border-main-accent text-light-primary dark:text-dark-primary'
                    : 'border-transparent text-light-secondary hover:bg-main-sidebar-background/60 dark:text-dark-secondary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {communityTab === 'feed' && (
            <>
              {!canViewPrivateFeed ? (
                <div className='m-4 rounded-2xl border border-light-border bg-main-background/60 p-8 text-center dark:border-dark-border'>
                  <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
                    This is a private Circle
                  </p>
                  <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                    Request to join {activeCircle.name} to view posts and
                    participate in discussions.
                  </p>
                </div>
              ) : (
                <>
                  {!canPostHere ? (
                    <div className='border-b border-light-border bg-main-background/40 px-4 py-3 text-xs font-semibold text-light-secondary dark:border-dark-border'>
                      Only Admins & Moderators can post in this Circle.
                    </div>
                  ) : (
                    <form
                      onSubmit={handlePostToCircle}
                      className='flex flex-col gap-2.5 border-b border-light-border p-4 dark:border-dark-border'
                    >
                      <textarea
                        rows={2}
                        value={newPostText}
                        onChange={(e) => setNewPostText(e.target.value)}
                        placeholder={`Share with ${activeCircle.name}...`}
                        className='w-full resize-none rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                      />
                      {newPostImage && (
                        <div className='relative inline-block max-w-xs overflow-hidden rounded-xl border border-light-border'>
                          <img
                            src={newPostImage}
                            alt='Attachment preview'
                            className='max-h-40 w-full object-cover'
                          />
                          <button
                            type='button'
                            onClick={() => setNewPostImage('')}
                            className='absolute right-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-xs font-bold text-white'
                          >
                            &times;
                          </button>
                        </div>
                      )}
                      <div className='flex flex-wrap items-center justify-between gap-2'>
                        <div className='flex flex-wrap items-center gap-1.5'>
                          {activeSettings.allowImages && (
                            <label className='cursor-pointer rounded-full border border-light-border px-2.5 py-1 text-[11px] font-semibold hover:border-main-accent dark:border-dark-border'>
                              + Photo
                              <input
                                type='file'
                                accept='image/*'
                                className='hidden'
                                onChange={handleImageUpload}
                              />
                            </label>
                          )}
                          <select
                            aria-label='Post flair'
                            value={newPostFlair}
                            onChange={(e) => setNewPostFlair(e.target.value)}
                            className='rounded-full border border-light-border bg-main-background px-2.5 py-1 text-[11px] font-semibold outline-none dark:border-dark-border'
                          >
                            {POST_FLAIRS.map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type='submit'
                          disabled={!newPostText.trim() && !newPostImage}
                          className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50'
                        >
                          Post to Circle
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Sort Bar */}
                  <div className='flex items-center justify-between border-b border-light-border px-4 py-2 text-xs dark:border-dark-border'>
                    <span className='font-semibold text-light-secondary dark:text-dark-secondary'>
                      {sortedPosts.length}{' '}
                      {sortedPosts.length === 1 ? 'post' : 'posts'}
                    </span>
                    <div className='flex gap-1.5'>
                      <button
                        type='button'
                        onClick={() => setFeedSort('latest')}
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          feedSort === 'latest'
                            ? 'bg-main-accent/15 text-main-accent'
                            : 'text-light-secondary'
                        }`}
                      >
                        Latest
                      </button>
                      <button
                        type='button'
                        onClick={() => setFeedSort('top')}
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          feedSort === 'top'
                            ? 'bg-main-accent/15 text-main-accent'
                            : 'text-light-secondary'
                        }`}
                      >
                        Top
                      </button>
                    </div>
                  </div>

                  {sortedPosts.length === 0 ? (
                    <div className='p-8 text-center text-sm text-light-secondary dark:text-dark-secondary'>
                      No posts in {activeCircle.name} yet — start the
                      conversation above!
                    </div>
                  ) : (
                    <div className='divide-y divide-light-border dark:divide-dark-border'>
                      {sortedPosts.map((post) => {
                        const isMine = post.authorHandle === myHandle;
                        const replies = post.replies ?? [];
                        const isReplyOpen = openReplyPostId === post.id;
                        return (
                          <article key={post.id} className='p-4'>
                            {post.pinned && (
                              <p className='mb-1.5 flex items-center gap-1 text-[11px] font-bold text-main-accent'>
                                <HeroIcon
                                  className='h-3.5 w-3.5'
                                  iconName='BookmarkIcon'
                                />
                                Pinned by Circle
                              </p>
                            )}
                            <div className='flex items-start gap-3'>
                              <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-main-accent/15 text-xs font-extrabold text-main-accent'>
                                {post.authorName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className='min-w-0 flex-1'>
                                <div className='flex flex-wrap items-center justify-between gap-1'>
                                  <div className='flex flex-wrap items-center gap-1.5 text-sm'>
                                    <span className='font-bold text-light-primary dark:text-dark-primary'>
                                      {post.authorName}
                                    </span>
                                    <span className='text-xs text-light-secondary dark:text-dark-secondary'>
                                      @{post.authorHandle} · {post.createdAt}
                                    </span>
                                    {post.flair && (
                                      <span className='rounded-full bg-main-accent/10 px-2 py-0.5 text-[10px] font-bold text-main-accent'>
                                        {post.flair}
                                      </span>
                                    )}
                                  </div>
                                  <div className='flex items-center gap-1.5'>
                                    <button
                                      type='button'
                                      onClick={() => handleTogglePin(post.id)}
                                      className='text-[11px] font-semibold text-light-secondary hover:text-main-accent'
                                    >
                                      {post.pinned ? 'Unpin' : 'Pin'}
                                    </button>
                                    {!isMine && (
                                      <button
                                        type='button'
                                        onClick={() => handleReportPost(post)}
                                        className='text-[11px] font-semibold text-light-secondary hover:text-amber-600'
                                      >
                                        Report
                                      </button>
                                    )}
                                    {(isMine || isModOrOwner) && (
                                      <button
                                        type='button'
                                        onClick={() =>
                                          handleDeletePost(post.id)
                                        }
                                        className='text-[11px] font-semibold text-light-secondary hover:text-accent-red'
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {post.text && (
                                  <p className='mt-1.5 whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-light-primary dark:text-dark-primary'>
                                    {post.text}
                                  </p>
                                )}
                                {post.imageUrl && (
                                  <img
                                    src={post.imageUrl}
                                    alt='Circle post attachment'
                                    className='mt-2 max-h-72 w-full rounded-2xl border border-light-border object-cover dark:border-dark-border'
                                  />
                                )}

                                {/* Main-Timeline-Style Interactive Post Actions */}
                                <div className='mt-3 flex max-w-md items-center justify-between gap-2 text-xs text-light-secondary dark:text-dark-secondary'>
                                  {activeSettings.allowReplies && (
                                    <button
                                      type='button'
                                      aria-label={`Reply (${replies.length})`}
                                      onClick={() =>
                                        setOpenReplyPostId(
                                          isReplyOpen ? null : post.id
                                        )
                                      }
                                      className='group inline-flex items-center gap-1.5 font-semibold hover:text-main-accent'
                                    >
                                      <i className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border not-italic group-hover:border-main-accent/40 group-hover:bg-main-accent/10 dark:border-dark-border'>
                                        <HeroIcon
                                          className='h-4 w-4'
                                          iconName='ChatBubbleOvalLeftIcon'
                                        />
                                      </i>
                                      <span>{replies.length}</span>
                                    </button>
                                  )}
                                  <button
                                    type='button'
                                    aria-label={
                                      post.repostedByMe
                                        ? `Undo Repost (${post.repostsCount ?? 0})`
                                        : `Repost (${post.repostsCount ?? 0})`
                                    }
                                    onClick={() => handleToggleRepost(post.id)}
                                    className={`group inline-flex items-center gap-1.5 font-semibold transition-colors ${
                                      post.repostedByMe
                                        ? 'text-accent-green'
                                        : 'hover:text-accent-green'
                                    }`}
                                  >
                                    <i
                                      className={`flex h-8 w-8 items-center justify-center rounded-full border not-italic ${
                                        post.repostedByMe
                                          ? 'border-accent-green/40 bg-accent-green/10'
                                          : 'border-light-border group-hover:border-accent-green/40 group-hover:bg-accent-green/10 dark:border-dark-border'
                                      }`}
                                    >
                                      <HeroIcon
                                        className='h-4 w-4'
                                        iconName='ArrowPathRoundedSquareIcon'
                                      />
                                    </i>
                                    <span>{post.repostsCount ?? 0}</span>
                                  </button>
                                  <button
                                    type='button'
                                    aria-label={
                                      post.likedByMe
                                        ? `Unlike (${post.likesCount ?? 0})`
                                        : `Like (${post.likesCount ?? 0})`
                                    }
                                    onClick={() => handleToggleLike(post.id)}
                                    className={`group inline-flex items-center gap-1.5 font-semibold transition-colors ${
                                      post.likedByMe
                                        ? 'text-accent-pink'
                                        : 'hover:text-accent-pink'
                                    }`}
                                  >
                                    <i
                                      className={`flex h-8 w-8 items-center justify-center rounded-full border not-italic ${
                                        post.likedByMe
                                          ? 'border-accent-pink/40 bg-accent-pink/10'
                                          : 'border-light-border group-hover:border-accent-pink/40 group-hover:bg-accent-pink/10 dark:border-dark-border'
                                      }`}
                                    >
                                      <HeroIcon
                                        className='h-4 w-4'
                                        iconName='HeartIcon'
                                      />
                                    </i>
                                    <span>{post.likesCount ?? 0}</span>
                                  </button>
                                  <button
                                    type='button'
                                    aria-label={
                                      post.bookmarkedByMe
                                        ? 'Remove from Bookmarks'
                                        : 'Bookmark'
                                    }
                                    onClick={() => handleToggleBookmark(post.id)}
                                    className={`group inline-flex items-center gap-1.5 font-semibold transition-colors ${
                                      post.bookmarkedByMe
                                        ? 'text-main-accent'
                                        : 'hover:text-main-accent'
                                    }`}
                                  >
                                    <i
                                      className={`flex h-8 w-8 items-center justify-center rounded-full border not-italic ${
                                        post.bookmarkedByMe
                                          ? 'border-main-accent/40 bg-main-accent/10'
                                          : 'border-light-border group-hover:border-main-accent/40 group-hover:bg-main-accent/10 dark:border-dark-border'
                                      }`}
                                    >
                                      <HeroIcon
                                        className='h-4 w-4'
                                        iconName='BookmarkIcon'
                                      />
                                    </i>
                                  </button>
                                  <button
                                    type='button'
                                    aria-label='Share post'
                                    onClick={() =>
                                      void handleShareCirclePost(post)
                                    }
                                    className='group inline-flex items-center gap-1.5 font-semibold hover:text-main-accent'
                                  >
                                    <i className='flex h-8 w-8 items-center justify-center rounded-full border border-light-border not-italic group-hover:border-main-accent/40 group-hover:bg-main-accent/10 dark:border-dark-border'>
                                      <HeroIcon
                                        className='h-4 w-4'
                                        iconName='ArrowUpTrayIcon'
                                      />
                                    </i>
                                  </button>
                                </div>

                                {/* Inline Reply Thread */}
                                {(isReplyOpen || replies.length > 0) && (
                                  <div className='mt-3 space-y-2 border-l-2 border-light-border pl-3 dark:border-dark-border'>
                                    {replies.map((r) => (
                                      <div key={r.id} className='text-xs'>
                                        <span className='font-bold text-light-primary dark:text-dark-primary'>
                                          {r.authorName}
                                        </span>{' '}
                                        <span className='text-light-secondary dark:text-dark-secondary'>
                                          @{r.authorHandle} · {r.createdAt}
                                        </span>
                                        <p className='mt-0.5 break-words [overflow-wrap:anywhere] text-light-primary dark:text-dark-primary'>
                                          {r.text}
                                        </p>
                                      </div>
                                    ))}
                                    {isReplyOpen && activeSettings.allowReplies && (
                                      <form
                                        onSubmit={(e) =>
                                          handleAddReply(e, post.id)
                                        }
                                        className='flex gap-2 pt-1'
                                      >
                                        <input
                                          type='text'
                                          value={replyDraft}
                                          onChange={(e) =>
                                            setReplyDraft(e.target.value)
                                          }
                                          placeholder='Write a reply...'
                                          className='flex-1 rounded-full border border-light-border bg-main-background px-3 py-1 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                                        />
                                        <button
                                          type='submit'
                                          disabled={!replyDraft.trim()}
                                          className='rounded-full bg-main-accent px-3 py-1 text-xs font-bold text-white disabled:opacity-50'
                                        >
                                          Reply
                                        </button>
                                      </form>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {communityTab === 'rules' && (
            <div className='space-y-4 p-4'>
              <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  About {activeCircle.name}
                </h3>
                <p className='mt-1 text-xs leading-relaxed text-light-secondary dark:text-dark-secondary'>
                  {activeCircle.description}
                </p>
              </div>

              <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='flex items-center gap-1.5 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  <HeroIcon
                    className='h-4 w-4 text-main-accent'
                    iconName='ShieldCheckIcon'
                  />
                  Community Rules ({(activeCircle.rules ?? DEFAULT_RULES).length})
                </h3>
                <ol className='mt-3 space-y-2 text-xs text-light-primary dark:text-dark-primary'>
                  {(activeCircle.rules ?? DEFAULT_RULES).map((rule, idx) => (
                    <li
                      key={`${activeCircle.id}-rule-${idx}`}
                      className='flex items-start justify-between gap-2 rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 dark:border-dark-border'
                    >
                      <span>
                        <strong className='text-main-accent'>{idx + 1}.</strong>{' '}
                        {rule}
                      </span>
                      <button
                        type='button'
                        aria-label={`Remove rule ${idx + 1}`}
                        onClick={() => handleRemoveRule(idx)}
                        className='shrink-0 text-[11px] font-semibold text-light-secondary hover:text-accent-red'
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ol>
                <form onSubmit={handleAddRule} className='mt-3 flex gap-2'>
                  <input
                    type='text'
                    value={newRuleInput}
                    onChange={(e) => setNewRuleInput(e.target.value)}
                    placeholder='Add a rule for this Circle...'
                    className='flex-1 rounded-xl border border-light-border bg-main-sidebar-background px-3 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                  />
                  <button
                    type='submit'
                    disabled={!newRuleInput.trim()}
                    className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50'
                  >
                    Add Rule
                  </button>
                </form>
              </div>
            </div>
          )}

          {communityTab === 'members' && (
            <div className='divide-y divide-light-border p-4 dark:divide-dark-border'>
              <p className='pb-3 text-xs font-semibold text-light-secondary dark:text-dark-secondary'>
                {activeCircle.membersCount.toLocaleString()} total members ·
                Manage roles below
              </p>
              {(activeCircle.pendingRequests?.length ?? 0) > 0 && (
                <div className='mb-3 rounded-2xl border border-main-accent/30 bg-main-accent/5 p-3'>
                  <p className='text-xs font-bold text-main-accent'>
                    Pending Join Requests ({activeCircle.pendingRequests?.length})
                  </p>
                  <div className='mt-2 space-y-2'>
                    {activeCircle.pendingRequests?.map((handle) => (
                      <div
                        key={handle}
                        className='flex items-center justify-between text-xs'
                      >
                        <span className='font-semibold'>@{handle}</span>
                        <div className='flex gap-1.5'>
                          <button
                            type='button'
                            onClick={() => handleApproveRequest(handle, true)}
                            className='rounded-full bg-main-accent px-2.5 py-0.5 font-bold text-white'
                          >
                            Approve
                          </button>
                          <button
                            type='button'
                            onClick={() => handleApproveRequest(handle, false)}
                            className='rounded-full border border-light-border px-2.5 py-0.5 font-bold'
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {[
                ...(activeCircle.joined && user
                  ? [
                      {
                        name: user.name,
                        handle: user.username,
                        role: activeCircle.isOwner
                          ? 'Admin'
                          : activeCircle.moderators?.includes(user.username)
                          ? 'Moderator'
                          : 'Member'
                      }
                    ]
                  : []),
                ...Array.from(
                  new Map(
                    activeCircle.posts.map((p) => [
                      p.authorHandle,
                      {
                        name: p.authorName,
                        handle: p.authorHandle,
                        role: activeCircle.moderators?.includes(p.authorHandle)
                          ? 'Moderator'
                          : 'Contributor'
                      }
                    ])
                  ).values()
                ).filter((m) => m.handle !== user?.username)
              ].map((m) => {
                const isMod = activeCircle.moderators?.includes(m.handle);
                return (
                  <div
                    key={m.handle}
                    className='flex items-center justify-between py-2.5'
                  >
                    <div className='flex items-center gap-2.5'>
                      <div className='flex h-8 w-8 items-center justify-center rounded-full bg-main-accent/15 text-xs font-extrabold text-main-accent'>
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
                          {m.name}
                        </p>
                        <p className='text-xs text-light-secondary dark:text-dark-secondary'>
                          @{m.handle}
                        </p>
                      </div>
                    </div>
                    <div className='flex flex-wrap items-center gap-1.5'>
                      <span className='rounded-full border border-light-border px-2.5 py-0.5 text-[11px] font-bold text-main-accent dark:border-dark-border'>
                        {m.role}
                      </span>
                      {m.role !== 'Admin' && (
                        <>
                          <button
                            type='button'
                            onClick={() => handleToggleModerator(m.handle)}
                            className='rounded-full border border-light-border px-2.5 py-0.5 text-[11px] font-semibold text-light-secondary hover:border-main-accent hover:text-main-accent dark:border-dark-border'
                          >
                            {isMod ? 'Remove Mod' : 'Make Mod'}
                          </button>
                          <button
                            type='button'
                            onClick={() => handleToggleMute(m.handle)}
                            className='rounded-full border border-light-border px-2.5 py-0.5 text-[11px] font-semibold text-light-secondary hover:border-amber-500 hover:text-amber-600 dark:border-dark-border'
                          >
                            {activeCircle.mutedHandles?.includes(m.handle)
                              ? 'Unmute'
                              : 'Mute'}
                          </button>
                          <button
                            type='button'
                            onClick={() => handleBanMember(m.handle)}
                            className='rounded-full border border-light-border px-2.5 py-0.5 text-[11px] font-semibold text-accent-red hover:bg-accent-red/10 dark:border-dark-border'
                          >
                            Ban
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {communityTab === 'mod' && (
            <div className='space-y-4 p-4'>
              {/* 1. Pending Join Requests */}
              <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                    Pending Join Requests (
                    {activeCircle.pendingRequests?.length ?? 0})
                  </h3>
                  <button
                    type='button'
                    onClick={() => {
                      const handle = `member_${Math.floor(
                        100 + Math.random() * 900
                      )}`;
                      const next = circles.map((c) =>
                        c.id === activeCircle.id
                          ? {
                              ...c,
                              pendingRequests: [
                                ...(c.pendingRequests ?? []),
                                handle
                              ]
                            }
                          : c
                      );
                      persist(next);
                      toast.success(`Added demo join request from @${handle}`);
                    }}
                    className='rounded-full border border-light-border px-2.5 py-1 text-[11px] font-bold text-main-accent hover:border-main-accent dark:border-dark-border'
                  >
                    + Demo Request
                  </button>
                </div>
                {(activeCircle.pendingRequests?.length ?? 0) === 0 ? (
                  <p className='mt-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
                    No pending join requests right now.
                  </p>
                ) : (
                  <div className='mt-3 space-y-2'>
                    {activeCircle.pendingRequests?.map((handle) => (
                      <div
                        key={handle}
                        className='flex items-center justify-between rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs dark:border-dark-border'
                      >
                        <span className='font-bold'>@{handle}</span>
                        <div className='flex gap-1.5'>
                          <button
                            type='button'
                            onClick={() => handleApproveRequest(handle, true)}
                            className='rounded-full bg-main-accent px-3 py-1 font-bold text-white'
                          >
                            Approve
                          </button>
                          <button
                            type='button'
                            onClick={() => handleApproveRequest(handle, false)}
                            className='rounded-full border border-light-border px-3 py-1 font-bold dark:border-dark-border'
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Reported Posts Queue */}
              <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Reported Posts ({activeCircle.reportedPosts?.length ?? 0})
                </h3>
                {(activeCircle.reportedPosts?.length ?? 0) === 0 ? (
                  <p className='mt-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
                    All clear — no reported posts awaiting review.
                  </p>
                ) : (
                  <div className='mt-3 space-y-2.5'>
                    {activeCircle.reportedPosts?.map((rep) => (
                      <div
                        key={rep.id}
                        className='rounded-xl border border-amber-500/30 bg-main-sidebar-background p-3 text-xs dark:border-amber-500/30'
                      >
                        <div className='flex items-center justify-between'>
                          <span className='font-bold text-light-primary dark:text-dark-primary'>
                            @{rep.authorHandle}
                          </span>
                          <span className='text-[11px] text-light-secondary'>
                            Reported by @{rep.reportedBy} · {rep.reportedAt}
                          </span>
                        </div>
                        <p className='mt-1 text-light-secondary dark:text-dark-secondary'>
                          &ldquo;{rep.postSnippet}&rdquo;
                        </p>
                        <div className='mt-2.5 flex flex-wrap gap-1.5'>
                          <button
                            type='button'
                            onClick={() => handleDismissReport(rep.id)}
                            className='rounded-full border border-light-border px-2.5 py-1 font-bold dark:border-dark-border'
                          >
                            Dismiss
                          </button>
                          <button
                            type='button'
                            onClick={() => handleDeletePost(rep.postId)}
                            className='rounded-full bg-accent-red px-2.5 py-1 font-bold text-white'
                          >
                            Remove Post
                          </button>
                          <button
                            type='button'
                            onClick={() => handleToggleMute(rep.authorHandle)}
                            className='rounded-full border border-amber-500/50 px-2.5 py-1 font-bold text-amber-600'
                          >
                            {activeCircle.mutedHandles?.includes(
                              rep.authorHandle
                            )
                              ? 'Unmute Author'
                              : 'Mute Author'}
                          </button>
                          <button
                            type='button'
                            onClick={() => handleBanMember(rep.authorHandle)}
                            className='rounded-full border border-accent-red/50 px-2.5 py-1 font-bold text-accent-red'
                          >
                            Ban Author
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Muted & Banned Members */}
              <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Muted & Banned Members
                </h3>
                {(activeCircle.mutedHandles?.length ?? 0) === 0 &&
                (activeCircle.bannedHandles?.length ?? 0) === 0 ? (
                  <p className='mt-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
                    No muted or banned members.
                  </p>
                ) : (
                  <div className='mt-2.5 space-y-2 text-xs'>
                    {activeCircle.mutedHandles?.map((h) => (
                      <div
                        key={`muted-${h}`}
                        className='flex items-center justify-between rounded-xl border border-light-border px-3 py-1.5 dark:border-dark-border'
                      >
                        <span>
                          <strong>@{h}</strong> · Muted
                        </span>
                        <button
                          type='button'
                          onClick={() => handleToggleMute(h)}
                          className='font-bold text-main-accent hover:underline'
                        >
                          Unmute
                        </button>
                      </div>
                    ))}
                    {activeCircle.bannedHandles?.map((h) => (
                      <div
                        key={`banned-${h}`}
                        className='flex items-center justify-between rounded-xl border border-accent-red/30 px-3 py-1.5'
                      >
                        <span className='text-accent-red'>
                          <strong>@{h}</strong> · Banned
                        </span>
                        <button
                          type='button'
                          onClick={() => handleUnbanMember(h)}
                          className='font-bold text-main-accent hover:underline'
                        >
                          Unban
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Moderation Audit Log */}
              <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Moderation Audit Log
                </h3>
                {(activeCircle.modLogs?.length ?? 0) === 0 ? (
                  <p className='mt-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
                    No moderation actions recorded yet.
                  </p>
                ) : (
                  <ul className='mt-2.5 space-y-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
                    {activeCircle.modLogs?.map((log) => (
                      <li key={log.id} className='flex justify-between gap-2'>
                        <span>
                          <strong className='text-light-primary dark:text-dark-primary'>
                            @{log.actor}
                          </strong>{' '}
                          {log.action}
                        </span>
                        <span className='shrink-0'>{log.createdAt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {communityTab === 'settings' && (
            <div className='space-y-4 p-4'>
              {/* 1. Overview & Identity */}
              <form
                onSubmit={handleSaveOverview}
                className='space-y-3 rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'
              >
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Overview & Appearance
                </h3>
                <div className='grid gap-2 sm:grid-cols-2'>
                  <label className='flex flex-col gap-1 text-xs font-semibold'>
                    <span>Circle Name</span>
                    <input
                      type='text'
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-1.5 text-sm font-normal outline-none focus:border-main-accent dark:border-dark-border'
                    />
                  </label>
                  <label className='flex flex-col gap-1 text-xs font-semibold'>
                    <span>Interest Category</span>
                    <input
                      type='text'
                      list='circle-categories'
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-1.5 text-sm font-normal outline-none focus:border-main-accent dark:border-dark-border'
                    />
                  </label>
                </div>
                <label className='flex flex-col gap-1 text-xs font-semibold'>
                  <span>Description</span>
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-1.5 text-sm font-normal outline-none focus:border-main-accent dark:border-dark-border'
                  />
                </label>
                <div className='flex flex-wrap items-center gap-1.5'>
                  <span className='text-xs font-semibold text-light-secondary'>
                    Banner:
                  </span>
                  {BANNER_THEMES.map((t) => (
                    <button
                      key={t.label}
                      type='button'
                      onClick={() => setEditBanner(t.value)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        editBanner === t.value
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border text-light-secondary dark:border-dark-border'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className='flex justify-end'>
                  <button
                    type='submit'
                    className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
                  >
                    Save Overview
                  </button>
                </div>
              </form>

              {/* 2. Privacy & Access */}
              <div className='space-y-3 rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Privacy & Access
                </h3>
                <div className='flex flex-wrap gap-2'>
                  {(
                    [
                      ['public', 'Public — Anyone can view & join'],
                      ['private', 'Private — Request to join required']
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type='button'
                      onClick={() => {
                        updateActiveSettings({ privacy: val });
                        toast.success(`Circle set to ${val}`);
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                        activeSettings.privacy === val
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border text-light-secondary dark:border-dark-border'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Permissions & Slow Mode (Discord-style) */}
              <div className='space-y-3 rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Permissions & Slow Mode
                </h3>
                <div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
                  <span className='font-semibold'>Who can post</span>
                  <div className='flex gap-1.5'>
                    {(
                      [
                        ['everyone', 'All Members'],
                        ['mods', 'Admins & Mods Only']
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type='button'
                        onClick={() => {
                          updateActiveSettings({ whoCanPost: val });
                          toast.success(`Posting set to ${label}`);
                        }}
                        className={`rounded-full border px-3 py-1 font-bold ${
                          activeSettings.whoCanPost === val
                            ? 'border-main-accent bg-main-accent/15 text-main-accent'
                            : 'border-light-border text-light-secondary dark:border-dark-border'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className='flex items-center justify-between text-xs font-semibold'>
                  <span>Allow photo & media attachments</span>
                  <input
                    type='checkbox'
                    checked={activeSettings.allowImages}
                    onChange={(e) => {
                      updateActiveSettings({ allowImages: e.target.checked });
                      toast.success(
                        e.target.checked
                          ? 'Photo attachments enabled'
                          : 'Photo attachments disabled'
                      );
                    }}
                    className='h-4 w-4 accent-main-accent'
                  />
                </label>

                <label className='flex items-center justify-between text-xs font-semibold'>
                  <span>Allow replies & threads</span>
                  <input
                    type='checkbox'
                    checked={activeSettings.allowReplies}
                    onChange={(e) => {
                      updateActiveSettings({ allowReplies: e.target.checked });
                      toast.success(
                        e.target.checked
                          ? 'Replies enabled'
                          : 'Replies disabled'
                      );
                    }}
                    className='h-4 w-4 accent-main-accent'
                  />
                </label>

                <div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
                  <span className='font-semibold'>Slow Mode Cooldown</span>
                  <div className='flex flex-wrap gap-1'>
                    {([0, 10, 30, 60, 300] as const).map((sec) => (
                      <button
                        key={sec}
                        type='button'
                        onClick={() => {
                          updateActiveSettings({ slowModeSeconds: sec });
                          toast.success(
                            sec === 0
                              ? 'Slow mode turned off'
                              : `Slow mode set to ${sec}s`
                          );
                        }}
                        className={`rounded-full border px-2.5 py-0.5 font-bold ${
                          activeSettings.slowModeSeconds === sec
                            ? 'border-main-accent bg-main-accent/15 text-main-accent'
                            : 'border-light-border text-light-secondary dark:border-dark-border'
                        }`}
                      >
                        {sec === 0
                          ? 'Off'
                          : sec >= 60
                          ? `${sec / 60}m`
                          : `${sec}s`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 4. Auto-Mod Word Filter */}
              <form
                onSubmit={handleSaveBlockedWords}
                className='space-y-2.5 rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'
              >
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Auto-Mod Blocked Words
                </h3>
                <p className='text-xs text-light-secondary dark:text-dark-secondary'>
                  Comma-separated words or phrases that will be blocked from new
                  posts and replies.
                </p>
                <div className='flex gap-2'>
                  <input
                    type='text'
                    value={blockedWordsDraft}
                    onChange={(e) => setBlockedWordsDraft(e.target.value)}
                    placeholder='e.g. spam, scam, promo'
                    className='flex-1 rounded-xl border border-light-border bg-main-sidebar-background px-3 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
                  />
                  <button
                    type='submit'
                    className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white'
                  >
                    Save Filter
                  </button>
                </div>
              </form>

              {/* 5. Notifications & Danger Zone */}
              <div className='space-y-3 rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
                <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                  Notifications
                </h3>
                <div className='flex flex-wrap gap-1.5 text-xs'>
                  {(
                    [
                      ['all', 'All Posts'],
                      ['mentions', 'Mentions Only'],
                      ['muted', 'Muted']
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type='button'
                      onClick={() => {
                        updateActiveSettings({ notifications: val });
                        toast.success(`Notifications: ${label}`);
                      }}
                      className={`rounded-full border px-3 py-1 font-bold ${
                        activeSettings.notifications === val
                          ? 'border-main-accent bg-main-accent/15 text-main-accent'
                          : 'border-light-border text-light-secondary dark:border-dark-border'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className='rounded-2xl border border-accent-red/40 bg-accent-red/5 p-4'>
                <h3 className='text-sm font-extrabold text-accent-red'>
                  Danger Zone
                </h3>
                <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                  Delete this Circle permanently from your directory.
                </p>
                <div className='mt-3 flex items-center gap-2'>
                  {!confirmDeleteCircle ? (
                    <button
                      type='button'
                      onClick={() => setConfirmDeleteCircle(true)}
                      className='rounded-full bg-accent-red px-4 py-1.5 text-xs font-bold text-white'
                    >
                      Delete Circle
                    </button>
                  ) : (
                    <>
                      <button
                        type='button'
                        onClick={handleDeleteCircle}
                        className='rounded-full bg-accent-red px-4 py-1.5 text-xs font-bold text-white'
                      >
                        Confirm Delete
                      </button>
                      <button
                        type='button'
                        onClick={() => setConfirmDeleteCircle(false)}
                        className='rounded-full border border-light-border px-4 py-1.5 text-xs font-bold dark:border-dark-border'
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </MainContainer>
  );
}

CirclesPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
