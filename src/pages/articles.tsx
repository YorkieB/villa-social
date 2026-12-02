import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import { useAuth } from '@lib/context/auth-context';
import type { ReactElement, ReactNode } from 'react';

type Article = {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  body: string;
  authorName: string;
  authorHandle: string;
  createdAt: string;
  likes: number;
  liked?: boolean;
};

const INITIAL_ARTICLES: Article[] = [
  {
    id: 'art-1',
    title: 'Writing "The Hard Part": From Acoustic Voice Memo to Broadcast Mix',
    subtitle:
      'Notes on keeping raw vocal takes intact instead of over-polishing every transient.',
    tag: 'Liner Notes',
    body: `When we first tracked the acoustic guide in Penzance, the room had just enough natural slapback that adding artificial reverb felt like hiding the story.\n\nMost modern mixes rush to compress every breath and align every strum to a grid. On this record, we kept the slight tempo lift going into the chorus because that is where the lyric actually turns.\n\nIf you are working on your own demos this week, try muting half your plugins and listening back on a single small speaker. If the song still lands, the arrangement is doing its job.`,
    authorName: 'Kayleigh Merez',
    authorHandle: 'kayleighmerez',
    createdAt: '2 Dec 2026',
    likes: 24
  },
  {
    id: 'art-2',
    title: 'Why Independent Radio Still Breaks Songs Algorithms Miss',
    subtitle:
      'Human curation, context between tracks, and why listeners remember who introduced them to a record.',
    tag: 'Radio Essay',
    body: `An algorithm can match BPM and key signature, but it cannot tell a listener why a songwriter wrote a bridge at two in the morning.\n\nEvery afternoon on KM Radio UK, we see listeners message in not because a track matched a mood playlist, but because someone on air gave it 30 seconds of honest context before pressing play.`,
    authorName: 'Sam Reid',
    authorHandle: 'samreid',
    createdAt: '1 Dec 2026',
    likes: 18
  }
];

const STORAGE_KEY = 'villa_social_articles_v1';

function estimateReadTime(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export default function ArticlesPage(): JSX.Element {
  const { user } = useAuth();
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [mode, setMode] = useState<'list' | 'write' | 'read'>('list');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [tag, setTag] = useState('Liner Notes');
  const [body, setBody] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Article[];
        if (Array.isArray(parsed) && parsed.length > 0) setArticles(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persist = (next: Article[]): void => {
    setArticles(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handlePublish = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error('Please add both a title and article text');
      return;
    }
    const created: Article = {
      id: `art-${Date.now()}`,
      title: title.trim(),
      subtitle: subtitle.trim(),
      tag: tag.trim() || 'Essay',
      body: body.trim(),
      authorName: user?.name ?? 'Villa Member',
      authorHandle: user?.username ?? 'member',
      createdAt: 'Just now',
      likes: 0
    };
    const next = [created, ...articles];
    persist(next);
    setTitle('');
    setSubtitle('');
    setBody('');
    setActiveArticleId(created.id);
    setMode('read');
    toast.success('Article published!');
  };

  const toggleLike = (id: string): void => {
    const next = articles.map((a) => {
      if (a.id !== id) return a;
      const liked = !a.liked;
      return { ...a, liked, likes: Math.max(0, a.likes + (liked ? 1 : -1)) };
    });
    persist(next);
  };

  const activeArticle = articles.find((a) => a.id === activeArticleId);
  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

  return (
    <MainContainer>
      <SEO title='Articles / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Articles'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex items-center gap-2'>
          {mode !== 'list' && (
            <button
              type='button'
              onClick={() => setMode('list')}
              className='rounded-full border border-light-border px-3 py-1.5 text-xs font-bold hover:border-main-accent/50 dark:border-dark-border'
            >
              All Articles
            </button>
          )}
          <button
            type='button'
            onClick={() => setMode(mode === 'write' ? 'list' : 'write')}
            className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-95'
          >
            {mode === 'write' ? 'Cancel' : '+ Write Article'}
          </button>
        </div>
      </MainHeader>

      {mode === 'write' && (
        <form onSubmit={handlePublish} className='flex flex-col gap-4 p-5'>
          <div className='flex items-center justify-between'>
            <span className='rounded-full bg-main-accent/15 px-3 py-1 text-xs font-bold text-main-accent'>
              Long-Form Studio Editor
            </span>
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              {wordCount} words · {estimateReadTime(body)} min read
            </span>
          </div>

          <input
            type='text'
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder='Article headline...'
            className='border-b border-light-border bg-transparent pb-2 text-2xl font-extrabold text-light-primary outline-none placeholder:text-light-secondary/60 focus:border-main-accent dark:border-dark-border dark:text-dark-primary'
          />

          <div className='grid gap-3 sm:grid-cols-[1fr,180px]'>
            <input
              type='text'
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder='Optional subtitle or deck...'
              className='rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
            />
            <input
              type='text'
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder='Category tag'
              className='rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>

          <textarea
            rows={14}
            maxLength={20000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder='Write your full story, liner notes, gear breakdown, or essay (up to 20,000 characters)...'
            className='min-h-[320px] w-full rounded-2xl border border-light-border bg-main-background p-4 text-[15px] leading-relaxed text-light-primary outline-none focus:border-main-accent dark:border-dark-border dark:text-dark-primary'
          />

          <div className='flex items-center justify-between'>
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              {body.length.toLocaleString()} / 20,000 characters
            </span>
            <button
              type='submit'
              className='rounded-full bg-main-accent px-5 py-2 text-sm font-bold text-white hover:brightness-95'
            >
              Publish Article
            </button>
          </div>
        </form>
      )}

      {mode === 'read' && activeArticle && (
        <article className='flex flex-col gap-4 p-6'>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 text-xs font-bold text-main-accent'>
              {activeArticle.tag}
            </span>
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              {estimateReadTime(activeArticle.body)} min read ·{' '}
              {activeArticle.createdAt}
            </span>
          </div>

          <h1 className='text-2xl font-extrabold leading-tight text-light-primary dark:text-dark-primary'>
            {activeArticle.title}
          </h1>

          {activeArticle.subtitle && (
            <p className='text-base text-light-secondary dark:text-dark-secondary'>
              {activeArticle.subtitle}
            </p>
          )}

          <div className='flex items-center justify-between border-y border-light-border py-3 text-sm dark:border-dark-border'>
            <div>
              <span className='font-bold text-light-primary dark:text-dark-primary'>
                {activeArticle.authorName}
              </span>{' '}
              <span className='text-light-secondary dark:text-dark-secondary'>
                @{activeArticle.authorHandle}
              </span>
            </div>
            <button
              type='button'
              onClick={() => toggleLike(activeArticle.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                activeArticle.liked
                  ? 'border-accent-pink text-accent-pink'
                  : 'border-light-border text-light-secondary dark:border-dark-border'
              }`}
            >
              <HeroIcon className='h-4 w-4' iconName='HeartIcon' />
              {activeArticle.likes}
            </button>
          </div>

          <div className='whitespace-pre-line text-[15.5px] leading-[1.75] text-light-primary dark:text-dark-primary'>
            {activeArticle.body}
          </div>
        </article>
      )}

      {mode === 'list' && (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {articles.map((article) => (
            <article
              key={article.id}
              onClick={() => {
                setActiveArticleId(article.id);
                setMode('read');
              }}
              className='cursor-pointer p-5 transition-colors hover:bg-main-background/50'
            >
              <div className='flex items-center gap-2 text-xs'>
                <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 font-bold text-main-accent'>
                  {article.tag}
                </span>
                <span className='text-light-secondary dark:text-dark-secondary'>
                  {estimateReadTime(article.body)} min read · {article.createdAt}
                </span>
              </div>
              <h2 className='mt-2 text-lg font-extrabold text-light-primary dark:text-dark-primary'>
                {article.title}
              </h2>
              {article.subtitle && (
                <p className='mt-1 text-sm text-light-secondary dark:text-dark-secondary'>
                  {article.subtitle}
                </p>
              )}
              <p className='mt-2 line-clamp-2 text-sm text-light-secondary dark:text-dark-secondary'>
                {article.body}
              </p>
              <div className='mt-3 flex items-center justify-between text-xs text-light-secondary dark:text-dark-secondary'>
                <span>
                  By <strong className='text-light-primary dark:text-dark-primary'>{article.authorName}</strong> @{article.authorHandle}
                </span>
                <span className='font-bold text-main-accent'>Read article →</span>
              </div>
            </article>
          ))}
        </section>
      )}
    </MainContainer>
  );
}

ArticlesPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
