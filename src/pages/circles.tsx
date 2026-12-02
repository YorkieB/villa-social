import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import { Button } from '@components/ui/button';
import { useAuth } from '@lib/context/auth-context';
import type { ReactElement, ReactNode } from 'react';

type CirclePost = {
  id: string;
  authorName: string;
  authorHandle: string;
  text: string;
  createdAt: string;
};

type Circle = {
  id: string;
  name: string;
  tag: string;
  description: string;
  membersCount: number;
  joined: boolean;
  posts: CirclePost[];
};

const INITIAL_CIRCLES: Circle[] = [
  {
    id: 'songwriters-room',
    name: 'Songwriters & Guitarists',
    tag: 'Songcraft',
    description:
      'Chord voicings, lyric drafts, acoustic demos, and constructive feedback from working musicians.',
    membersCount: 418,
    joined: true,
    posts: [
      {
        id: 'cp-1',
        authorName: 'Kayleigh Merez',
        authorHandle: 'kayleighmerez',
        text: 'Drop your favourite alternate tuning for melancholic open-chord verses. DADGAD has been winning this week.',
        createdAt: '2h ago'
      },
      {
        id: 'cp-2',
        authorName: 'Leah Carter',
        authorHandle: 'leahcarter',
        text: 'Just uploaded a rough bridge demo in the main feed using the new MP3 uploader — curious what everyone thinks of the harmony.',
        createdAt: '5h ago'
      }
    ]
  },
  {
    id: 'km-radio-drive',
    name: 'KM Radio Drive Club',
    tag: 'Broadcast',
    description:
      'Live show chat, track IDs, listener shoutouts, and afternoon drive requests from Penzance to everywhere.',
    membersCount: 692,
    joined: true,
    posts: [
      {
        id: 'cp-3',
        authorName: 'Sam Reid',
        authorHandle: 'samreid',
        text: 'Afternoon Drive starts at 4pm UK time — drop any indie tracks you want spun on air!',
        createdAt: '1h ago'
      }
    ]
  },
  {
    id: 'studio-mixers',
    name: 'Studio & Mix Engineers',
    tag: 'Production',
    description:
      'Mixing chains, mic placement, mastering loudness targets, and lossless stem swaps.',
    membersCount: 284,
    joined: false,
    posts: [
      {
        id: 'cp-4',
        authorName: 'KM Studio',
        authorHandle: 'kmrecords',
        text: 'What is your go-to bus compressor setting for live drums without squashing the room mics?',
        createdAt: '1d ago'
      }
    ]
  },
  {
    id: 'vinyl-pressings',
    name: 'Vinyl & Pressing Room',
    tag: 'Physical',
    description:
      'Test pressings, sleeve art, indie record shops, and limited run drops.',
    membersCount: 195,
    joined: false,
    posts: []
  }
];

const STORAGE_KEY = 'villa_social_circles_v1';

export default function CirclesPage(): JSX.Element {
  const { user } = useAuth();
  const [circles, setCircles] = useState<Circle[]>(INITIAL_CIRCLES);
  const [selectedId, setSelectedId] = useState<string>('songwriters-room');
  const [tab, setTab] = useState<'all' | 'joined'>('all');
  const [newPostText, setNewPostText] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('Music');
  const [newDesc, setNewDesc] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Circle[];
        if (Array.isArray(parsed) && parsed.length > 0) setCircles(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persist = (next: Circle[]): void => {
    setCircles(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const toggleJoin = (id: string): void => {
    const next = circles.map((c) => {
      if (c.id !== id) return c;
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
    const created: Circle = {
      id: `circle-${Date.now()}`,
      name: newName.trim(),
      tag: newTag.trim() || 'Music',
      description: newDesc.trim() || 'A member-led Villa Circle.',
      membersCount: 1,
      joined: true,
      posts: []
    };
    const next = [created, ...circles];
    persist(next);
    setSelectedId(created.id);
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
    toast.success(`Created ${created.name}`);
  };

  const handlePostToCircle = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!newPostText.trim()) return;
    const post: CirclePost = {
      id: `cp-${Date.now()}`,
      authorName: user?.name ?? 'Villa Member',
      authorHandle: user?.username ?? 'member',
      text: newPostText.trim(),
      createdAt: 'Just now'
    };
    const next = circles.map((c) =>
      c.id === selectedId
        ? { ...c, joined: true, posts: [post, ...c.posts] }
        : c
    );
    persist(next);
    setNewPostText('');
    toast.success('Posted to Circle');
  };

  const visibleCircles =
    tab === 'joined' ? circles.filter((c) => c.joined) : circles;
  const activeCircle =
    circles.find((c) => c.id === selectedId) ?? visibleCircles[0] ?? circles[0];

  return (
    <MainContainer>
      <SEO title='Circles / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Circles'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex items-center gap-2'>
          <div className='inline-flex rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
            <button
              type='button'
              onClick={() => setTab('all')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                tab === 'all'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
              }`}
            >
              Discover
            </button>
            <button
              type='button'
              onClick={() => setTab('joined')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                tab === 'joined'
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
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder='Topic tag (e.g. Songcraft)'
              className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder='What is this Circle about?'
            className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
          />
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

      {/* Circle Selector Cards */}
      <section className='grid gap-2.5 border-b border-light-border p-4 sm:grid-cols-2 dark:border-dark-border'>
        {visibleCircles.map((circle) => {
          const isSelected = activeCircle?.id === circle.id;
          return (
            <div
              key={circle.id}
              onClick={() => setSelectedId(circle.id)}
              className={`cursor-pointer rounded-2xl border p-3.5 transition-all ${
                isSelected
                  ? 'border-main-accent bg-main-accent/5 shadow-sm'
                  : 'border-light-border bg-main-background/50 hover:border-main-accent/40 dark:border-dark-border'
              }`}
            >
              <div className='flex items-start justify-between gap-2'>
                <div>
                  <span className='inline-block rounded-full bg-main-accent/15 px-2 py-0.5 text-[11px] font-bold text-main-accent'>
                    {circle.tag}
                  </span>
                  <h2 className='mt-1 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                    {circle.name}
                  </h2>
                </div>
                <button
                  type='button'
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleJoin(circle.id);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    circle.joined
                      ? 'border border-light-border bg-main-sidebar-background text-light-primary dark:border-dark-border dark:text-dark-primary'
                      : 'bg-main-accent text-white'
                  }`}
                >
                  {circle.joined ? 'Joined' : 'Join'}
                </button>
              </div>
              <p className='mt-1.5 line-clamp-2 text-xs text-light-secondary dark:text-dark-secondary'>
                {circle.description}
              </p>
              <p className='mt-2 flex items-center gap-1 text-[11px] font-semibold text-light-secondary dark:text-dark-secondary'>
                <HeroIcon className='h-3.5 w-3.5' iconName='UsersIcon' />
                {circle.membersCount.toLocaleString()} members ·{' '}
                {circle.posts.length} posts
              </p>
            </div>
          );
        })}
      </section>

      {/* Active Circle Discussion */}
      {activeCircle && (
        <section className='flex flex-col'>
          <div className='border-b border-light-border px-4 py-3 dark:border-dark-border'>
            <h3 className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
              {activeCircle.name}
            </h3>
            <p className='text-xs text-light-secondary dark:text-dark-secondary'>
              {activeCircle.description}
            </p>
          </div>

          <form
            onSubmit={handlePostToCircle}
            className='flex flex-col gap-2 border-b border-light-border p-4 dark:border-dark-border'
          >
            <textarea
              rows={2}
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder={`Share something with ${activeCircle.name}...`}
              className='w-full resize-none rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
            />
            <div className='flex justify-end'>
              <button
                type='submit'
                disabled={!newPostText.trim()}
                className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white disabled:opacity-50'
              >
                Post to Circle
              </button>
            </div>
          </form>

          {activeCircle.posts.length === 0 ? (
            <div className='p-8 text-center text-sm text-light-secondary dark:text-dark-secondary'>
              No posts in {activeCircle.name} yet — start the conversation above.
            </div>
          ) : (
            <div className='divide-y divide-light-border dark:divide-dark-border'>
              {activeCircle.posts.map((post) => (
                <article key={post.id} className='p-4'>
                  <div className='flex items-center gap-2 text-sm'>
                    <span className='font-bold text-light-primary dark:text-dark-primary'>
                      {post.authorName}
                    </span>
                    <span className='text-light-secondary dark:text-dark-secondary'>
                      @{post.authorHandle} · {post.createdAt}
                    </span>
                  </div>
                  <p className='mt-1.5 whitespace-pre-line text-sm leading-relaxed text-light-primary dark:text-dark-primary'>
                    {post.text}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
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
