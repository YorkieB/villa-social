import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import { UserAvatar } from '@components/user/user-avatar';
import type { ReactElement, ReactNode, ChangeEvent } from 'react';

type ReelComment = {
  id: string;
  author: string;
  text: string;
  createdAt: string;
};

type ReelItem = {
  id: string;
  authorName: string;
  authorHandle: string;
  avatar: string;
  caption: string;
  soundTitle: string;
  videoUrl: string;
  likes: number;
  liked?: boolean;
  saved?: boolean;
  comments: ReelComment[];
};

const INITIAL_REELS: ReelItem[] = [
  {
    id: 'reel-1',
    authorName: 'Kayleigh Merez',
    authorHandle: 'kayleighmerez',
    avatar: '/villa-avatar.svg',
    caption:
      'Late-night acoustic warm-up before tracking vocals in Penzance #Acoustic #KMRecords',
    soundTitle: 'Original Sound — Kayleigh Merez',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    likes: 128,
    comments: [
      {
        id: 'rc-1',
        author: 'leahcarter',
        text: 'Tone on that acoustic is unreal!',
        createdAt: '14m ago'
      }
    ]
  },
  {
    id: 'reel-2',
    authorName: 'Leah Carter',
    authorHandle: 'leahcarter',
    avatar: '/villa-avatar.svg',
    caption:
      'Behind the scenes shooting the Salt & Gold live session #Songwriting #NewMusic',
    soundTitle: 'Salt & Gold (Live Demo) — Leah Carter',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    likes: 94,
    comments: []
  },
  {
    id: 'reel-3',
    authorName: 'Sam Reid',
    authorHandle: 'samreid',
    avatar: '/villa-avatar.svg',
    caption:
      'Afternoon Drive desk check at KM Radio UK — send your shoutouts! #VillaRadio',
    soundTitle: 'KM Radio Drive Intro — Sam Reid',
    videoUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    likes: 76,
    comments: []
  }
];

export default function ReelsPage(): JSX.Element {
  const { user } = useAuth();
  const [reels, setReels] = useState<ReelItem[]>(INITIAL_REELS);
  const [activeReelId, setActiveReelId] = useState<string>(INITIAL_REELS[0].id);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem('villa_social_published_reels_v1');
      if (raw) {
        const published = JSON.parse(raw) as ReelItem[];
        if (Array.isArray(published) && published.length > 0) {
          setReels([...published, ...INITIAL_REELS]);
          setActiveReelId(published[0].id);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [muted, setMuted] = useState(true);
  const [activeCommentReelId, setActiveCommentReelId] = useState<string | null>(
    null
  );
  const [commentText, setCommentText] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadSound, setUploadSound] = useState('');
  const [uploadVideoUrl, setUploadVideoUrl] = useState('');
  const feedRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
  }, [reels]);

  // Pause & mute every off-screen Reel; play only the active Reel
  useEffect(() => {
    for (const reel of reels) {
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
  }, [activeReelId, muted, reels]);

  const toggleLike = (id: string): void => {
    setReels((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const liked = !r.liked;
        return { ...r, liked, likes: Math.max(0, r.likes + (liked ? 1 : -1)) };
      })
    );
  };

  const toggleSave = (id: string): void => {
    setReels((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const saved = !r.saved;
        toast.success(saved ? 'Saved Reel' : 'Removed from saved');
        return { ...r, saved };
      })
    );
  };

  const handleAddComment = (e: React.FormEvent, reelId: string): void => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const newComment: ReelComment = {
      id: `rc-${Date.now()}`,
      author: user?.username ?? 'member',
      text: commentText.trim(),
      createdAt: 'Just now'
    };
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId ? { ...r, comments: [newComment, ...r.comments] } : r
      )
    );
    setCommentText('');
  };

  const handleVideoFile = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadVideoUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handlePublishReel = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!uploadVideoUrl) {
      toast.error('Choose a video file (.mp4, .webm, .mov) first');
      return;
    }
    const created: ReelItem = {
      id: `reel-${Date.now()}`,
      authorName: user?.name ?? 'Villa Member',
      authorHandle: user?.username ?? 'member',
      avatar: user?.photoURL ?? '/villa-avatar.svg',
      caption: uploadCaption.trim() || 'New Villa Reel',
      soundTitle:
        uploadSound.trim() || `Original Sound — ${user?.name ?? 'Villa Member'}`,
      videoUrl: uploadVideoUrl,
      likes: 0,
      comments: []
    };
    setReels((prev) => [created, ...prev]);
    setUploadCaption('');
    setUploadSound('');
    setUploadVideoUrl('');
    setShowUpload(false);
    toast.success('Reel published!');
    feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollStep = (dir: -1 | 1): void => {
    if (!feedRef.current) return;
    feedRef.current.scrollBy({
      top: dir * 640,
      behavior: 'smooth'
    });
  };

  const activeCommentReel = reels.find((r) => r.id === activeCommentReelId);

  return (
    <MainContainer>
      <SEO title='Reels / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Reels'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex items-center gap-2'>
          <button
            type='button'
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
          <button
            type='button'
            onClick={() => setShowUpload((v) => !v)}
            className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-95'
          >
            {showUpload ? 'Cancel' : '+ Post Reel'}
          </button>
        </div>
      </MainHeader>

      {showUpload && (
        <form
          onSubmit={handlePublishReel}
          className='flex flex-col gap-3 border-b border-light-border bg-main-background/70 p-4 dark:border-dark-border'
        >
          <p className='text-sm font-extrabold'>Post a vertical Reel</p>
          <input
            ref={fileInputRef}
            type='file'
            accept='video/mp4,video/webm,video/quicktime,video/*'
            className='hidden'
            onChange={handleVideoFile}
          />
          <div className='flex items-center gap-3'>
            <button
              type='button'
              onClick={() => fileInputRef.current?.click()}
              className='rounded-xl border border-dashed border-main-accent/60 bg-main-accent/10 px-4 py-2 text-xs font-bold text-main-accent'
            >
              {uploadVideoUrl ? '✓ Video Selected' : 'Choose Video (.mp4 / .mov)'}
            </button>
            <input
              type='text'
              value={uploadSound}
              onChange={(e) => setUploadSound(e.target.value)}
              placeholder='Sound / Track name (optional)'
              className='flex-1 rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>
          <input
            type='text'
            value={uploadCaption}
            onChange={(e) => setUploadCaption(e.target.value)}
            placeholder='Add a caption with #hashtags...'
            className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
          />
          <div className='flex justify-end'>
            <button
              type='submit'
              className='rounded-full bg-main-accent px-5 py-1.5 text-xs font-bold text-white'
            >
              Publish Reel
            </button>
          </div>
        </form>
      )}

      {/* TikTok-style Vertical Snap Feed */}
      <div className='relative flex justify-center bg-main-background/60 py-4'>
        <div
          ref={feedRef}
          className='h-[76vh] w-full max-w-[410px] snap-y snap-mandatory overflow-y-auto rounded-3xl border border-light-border bg-black shadow-xl dark:border-dark-border'
        >
          {reels.map((reel) => (
            <article
              key={reel.id}
              data-reel-id={reel.id}
              className='relative flex h-[76vh] w-full snap-start items-center justify-center overflow-hidden bg-black'
            >
              <video
                ref={(el) => {
                  videoRefs.current[reel.id] = el;
                }}
                src={reel.videoUrl}
                muted={muted || activeReelId !== reel.id}
                loop
                playsInline
                onClick={(e) => {
                  const vid = e.currentTarget;
                  if (vid.paused) void vid.play();
                  else vid.pause();
                }}
                className='h-full w-full cursor-pointer object-cover'
              />

              {/* Bottom gradient & creator info */}
              <div className='pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/85 via-black/40 to-transparent' />
              <div className='absolute bottom-4 left-4 right-16 z-10 flex flex-col gap-2 text-white'>
                <div className='flex items-center gap-2'>
                  <UserAvatar
                    src={reel.avatar}
                    alt={reel.authorName}
                    username={reel.authorHandle}
                    size={36}
                    shape='square'
                  />
                  <Link href={`/user/${reel.authorHandle}`}>
                    <a className='text-sm font-extrabold hover:underline'>
                      @{reel.authorHandle}
                    </a>
                  </Link>
                </div>
                <p className='text-xs leading-relaxed text-white/95'>
                  {reel.caption}
                </p>
                <div className='inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm'>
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
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        `${window.location.origin}/reels#${reel.id}`
                      );
                      toast.success('Reel link copied');
                    } catch {
                      toast.error('Could not copy link');
                    }
                  }}
                  className='flex flex-col items-center gap-1'
                >
                  <span className='flex h-10 w-10 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm'>
                    <HeroIcon className='h-5 w-5' iconName='ArrowUpTrayIcon' />
                  </span>
                  <span className='text-[11px] font-bold'>Share</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Up / Down Reel Navigation Arrows */}
        <div className='hidden flex-col justify-center gap-2 pl-3 sm:flex'>
          <button
            type='button'
            title='Previous Reel'
            onClick={() => scrollStep(-1)}
            className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-sidebar-background shadow-sm hover:border-main-accent dark:border-dark-border'
          >
            <HeroIcon className='h-5 w-5' iconName='ChevronUpIcon' />
          </button>
          <button
            type='button'
            title='Next Reel'
            onClick={() => scrollStep(1)}
            className='flex h-10 w-10 items-center justify-center rounded-full border border-light-border bg-main-sidebar-background shadow-sm hover:border-main-accent dark:border-dark-border'
          >
            <HeroIcon className='h-5 w-5' iconName='ChevronDownIcon' />
          </button>
        </div>
      </div>

      {/* Inline Comments Drawer */}
      {activeCommentReel && (
        <section className='border-t border-light-border bg-main-sidebar-background p-4 dark:border-dark-border'>
          <div className='mb-3 flex items-center justify-between'>
            <p className='text-sm font-extrabold'>
              Comments on @{activeCommentReel.authorHandle}&rsquo;s Reel (
              {activeCommentReel.comments.length})
            </p>
            <button
              type='button'
              onClick={() => setActiveCommentReelId(null)}
              className='text-xs font-bold text-light-secondary hover:text-light-primary'
            >
              Close
            </button>
          </div>
          <form
            onSubmit={(e) => handleAddComment(e, activeCommentReel.id)}
            className='mb-3 flex gap-2'
          >
            <input
              type='text'
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder='Add a comment...'
              className='flex-1 rounded-full border border-light-border bg-main-background px-3.5 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
            <button
              type='submit'
              className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white'
            >
              Post
            </button>
          </form>
          <div className='flex flex-col gap-2'>
            {activeCommentReel.comments.length === 0 ? (
              <p className='text-xs text-light-secondary'>
                No comments yet — be the first!
              </p>
            ) : (
              activeCommentReel.comments.map((c) => (
                <div
                  key={c.id}
                  className='rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs dark:border-dark-border'
                >
                  <span className='font-bold'>@{c.author}</span>{' '}
                  <span className='text-light-secondary'>· {c.createdAt}</span>
                  <p className='mt-0.5'>{c.text}</p>
                </div>
              ))
            )}
          </div>
        </section>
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
