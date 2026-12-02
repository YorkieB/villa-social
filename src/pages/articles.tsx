import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import { useAuth } from '@lib/context/auth-context';
import type { ReactElement, ReactNode, ChangeEvent } from 'react';

type ArticleAttachment = {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
};

type Article = {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  coverImage?: string;
  bodyHtml: string;
  attachments?: ArticleAttachment[];
  isPremium?: boolean;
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
    isPremium: false,
    bodyHtml:
      '<p>When we first tracked the acoustic guide in Penzance, the room had just enough natural slapback that adding artificial reverb felt like hiding the story.</p>' +
      '<blockquote>Most modern mixes rush to compress every breath and align every strum to a grid. On this record, we kept the slight tempo lift going into the chorus.</blockquote>' +
      '<p>If you are working on your own demos this week, try muting half your plugins and listening back on a single small speaker. If the song still lands, the arrangement is doing its job.</p>',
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
    isPremium: true,
    bodyHtml:
      '<p>An algorithm can match BPM and key signature, but it cannot tell a listener why a songwriter wrote a bridge at two in the morning.</p>' +
      '<p>Every afternoon on <b>KM Radio UK</b>, we see listeners message in not because a track matched a mood playlist, but because someone on air gave it 30 seconds of honest context before pressing play.</p>',
    authorName: 'Sam Reid',
    authorHandle: 'samreid',
    createdAt: '1 Dec 2026',
    likes: 18
  }
];

const STORAGE_KEY = 'villa_social_articles_v2';
const DRAFTS_STORAGE_KEY = 'villa_social_article_drafts_v1';

type ArticleDraft = {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  coverImage?: string;
  bodyHtml: string;
  isPremium?: boolean;
  updatedAt: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '');
}

function estimateReadTime(html: string): number {
  const words = stripHtml(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ArticlesPage(): JSX.Element {
  const { user } = useAuth();
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [drafts, setDrafts] = useState<ArticleDraft[]>([]);
  const [mode, setMode] = useState<'list' | 'drafts' | 'write' | 'read'>('list');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [tag, setTag] = useState('Liner Notes');
  const [coverImage, setCoverImage] = useState<string>('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [attachments, setAttachments] = useState<ArticleAttachment[]>([]);
  const [isPremium, setIsPremium] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Article[];
        if (Array.isArray(parsed) && parsed.length > 0) setArticles(parsed);
      }
      const savedDrafts = localStorage.getItem(DRAFTS_STORAGE_KEY);
      if (savedDrafts) {
        const parsedDrafts = JSON.parse(savedDrafts) as ArticleDraft[];
        if (Array.isArray(parsedDrafts)) setDrafts(parsedDrafts);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (mode === 'write' && editorRef.current && bodyHtml && !editorRef.current.innerHTML) {
      editorRef.current.innerHTML = bodyHtml;
    }
  }, [mode, bodyHtml]);

  const persist = (next: Article[]): void => {
    setArticles(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const persistDrafts = (next: ArticleDraft[]): void => {
    setDrafts(next);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const execFormat = (command: string, value?: string): void => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setBodyHtml(editorRef.current.innerHTML);
    }
  };

  const handleCoverUpload = async (
    e: ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Cover image must be under 5 MB');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setCoverImage(dataUrl);
    e.target.value = '';
  };

  const handleInlineImageUpload = async (
    e: ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5 MB');
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    editorRef.current?.focus();
    document.execCommand(
      'insertHTML',
      false,
      `<figure style="margin: 14px 0;"><img src="${dataUrl}" alt="${file.name}" style="max-width:100%;border-radius:14px;display:block;margin:0 auto;" /></figure><p><br/></p>`
    );
    if (editorRef.current) setBodyHtml(editorRef.current.innerHTML);
    e.target.value = '';
  };

  const handleAttachmentUpload = async (
    e: ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const valid = files.filter((f) => f.size <= 20 * 1024 * 1024);
    if (valid.length < files.length) {
      toast.error('Files over 20 MB were skipped');
    }
    const uploaded: ArticleAttachment[] = await Promise.all(
      valid.map(async (f, idx) => ({
        id: `att-${Date.now()}-${idx}`,
        name: f.name,
        size: f.size,
        type: f.type || 'application/octet-stream',
        url: URL.createObjectURL(f)
      }))
    );
    setAttachments((prev) => [...prev, ...uploaded].slice(0, 4));
    e.target.value = '';
  };

  const handleInsertLink = (): void => {
    const url = window.prompt('Enter link URL (https://...)');
    if (!url) return;
    execFormat('createLink', url);
  };

  const resetEditor = (): void => {
    setTitle('');
    setSubtitle('');
    setTag('Liner Notes');
    setCoverImage('');
    setBodyHtml('');
    setAttachments([]);
    setIsPremium(false);
    setEditingDraftId(null);
    if (editorRef.current) editorRef.current.innerHTML = '';
  };

  const handleSaveDraft = (): void => {
    const currentHtml = editorRef.current?.innerHTML ?? bodyHtml;
    const plain = stripHtml(currentHtml);
    if (!title.trim() && !plain && !coverImage) {
      toast.error('Write a title or body before saving a draft');
      return;
    }
    const draftId = editingDraftId ?? `draft-${Date.now()}`;
    const draft: ArticleDraft = {
      id: draftId,
      title: title.trim() || 'Untitled Draft',
      subtitle: subtitle.trim(),
      tag: tag.trim() || 'Liner Notes',
      coverImage: coverImage || undefined,
      bodyHtml: sanitizeHtml(currentHtml),
      isPremium,
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    const nextDrafts = [
      draft,
      ...drafts.filter((d) => d.id !== draftId)
    ];
    persistDrafts(nextDrafts);
    resetEditor();
    setMode('drafts');
    toast.success('Article draft saved');
  };

  const openDraft = (draft: ArticleDraft): void => {
    setEditingDraftId(draft.id);
    setTitle(draft.title === 'Untitled Draft' ? '' : draft.title);
    setSubtitle(draft.subtitle);
    setTag(draft.tag);
    setCoverImage(draft.coverImage ?? '');
    setBodyHtml(draft.bodyHtml);
    setIsPremium(!!draft.isPremium);
    setMode('write');
  };

  const deleteDraft = (id: string): void => {
    persistDrafts(drafts.filter((d) => d.id !== id));
    toast.success('Draft deleted');
  };

  const handlePublish = (e: React.FormEvent): void => {
    e.preventDefault();
    const currentHtml = editorRef.current?.innerHTML ?? bodyHtml;
    const plain = stripHtml(currentHtml);
    if (!title.trim() || (!plain && !currentHtml.includes('<img'))) {
      toast.error('Please add both a title and article content');
      return;
    }
    const created: Article = {
      id: `art-${Date.now()}`,
      title: title.trim(),
      subtitle: subtitle.trim(),
      tag: tag.trim() || 'Essay',
      coverImage: coverImage || undefined,
      bodyHtml: sanitizeHtml(currentHtml),
      attachments: attachments.length ? attachments : undefined,
      isPremium,
      authorName: user?.name ?? 'Villa Member',
      authorHandle: user?.username ?? 'member',
      createdAt: 'Just now',
      likes: 0
    };
    const next = [created, ...articles];
    persist(next);
    if (editingDraftId) {
      persistDrafts(drafts.filter((d) => d.id !== editingDraftId));
    }
    resetEditor();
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
  const plainBody = stripHtml(bodyHtml);
  const wordCount = plainBody.split(/\s+/).filter(Boolean).length;

  return (
    <MainContainer>
      <SEO title='Articles / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Articles'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <div className='flex items-center gap-2'>
          <div className='inline-flex rounded-full border border-light-border bg-main-background p-0.5 dark:border-dark-border'>
            <button
              type='button'
              onClick={() => setMode('list')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                mode === 'list' || mode === 'read'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
              }`}
            >
              Published
            </button>
            <button
              type='button'
              onClick={() => setMode('drafts')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                mode === 'drafts'
                  ? 'bg-main-accent text-white'
                  : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
              }`}
            >
              Drafts ({drafts.length})
            </button>
          </div>
          <button
            type='button'
            onClick={() => {
              if (mode === 'write') {
                resetEditor();
                setMode('list');
              } else {
                resetEditor();
                setMode('write');
              }
            }}
            className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-95'
          >
            {mode === 'write' ? 'Cancel' : '+ Write Article'}
          </button>
        </div>
      </MainHeader>

      {mode === 'write' && (
        <form onSubmit={handlePublish} className='flex flex-col gap-4 p-5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <span className='rounded-full bg-main-accent/15 px-3 py-1 text-xs font-bold text-main-accent'>
                Long-Form Studio Editor
              </span>
              <Link href='/premium'>
                <a className='inline-flex items-center gap-1 rounded-full border border-main-accent/30 bg-main-accent/5 px-2.5 py-1 text-[11px] font-bold text-main-accent hover:bg-main-accent/10'>
                  <HeroIcon className='h-3.5 w-3.5' iconName='SparklesIcon' />
                  Villa+ Feature
                </a>
              </Link>
            </div>
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              {wordCount} words · {estimateReadTime(bodyHtml)} min read
            </span>
          </div>

          {/* Cover Image */}
          <div>
            <input
              ref={coverInputRef}
              type='file'
              accept='image/*'
              className='hidden'
              onChange={handleCoverUpload}
            />
            {coverImage ? (
              <div className='relative overflow-hidden rounded-2xl border border-light-border dark:border-dark-border'>
                <img
                  src={coverImage}
                  alt='Article cover'
                  className='max-h-56 w-full object-cover'
                />
                <button
                  type='button'
                  onClick={() => setCoverImage('')}
                  className='absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white hover:bg-black'
                >
                  Remove Cover
                </button>
              </div>
            ) : (
              <button
                type='button'
                onClick={() => coverInputRef.current?.click()}
                className='inline-flex items-center gap-2 rounded-xl border border-dashed border-light-border bg-main-background/50 px-3.5 py-2 text-xs font-bold text-light-secondary hover:border-main-accent hover:text-main-accent dark:border-dark-border'
              >
                <HeroIcon className='h-4 w-4' iconName='PhotoIcon' />
                Add Cover Image
              </button>
            )}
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

          {/* Rich Text Toolbar */}
          <div className='flex flex-wrap items-center gap-1 rounded-xl border border-light-border bg-main-background p-1.5 dark:border-dark-border'>
            <input
              ref={inlineImageInputRef}
              type='file'
              accept='image/*'
              className='hidden'
              onChange={handleInlineImageUpload}
            />
            <input
              ref={attachmentInputRef}
              type='file'
              multiple
              accept='audio/*,.mp3,.wav,.m4a,.pdf,.zip,.txt'
              className='hidden'
              onChange={handleAttachmentUpload}
            />

            <button
              type='button'
              title='Bold'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('bold');
              }}
              className='rounded-lg px-2.5 py-1 text-xs font-black hover:bg-main-accent/15 hover:text-main-accent'
            >
              B
            </button>
            <button
              type='button'
              title='Italic'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('italic');
              }}
              className='rounded-lg px-2.5 py-1 text-xs italic font-serif font-semibold hover:bg-main-accent/15 hover:text-main-accent'
            >
              I
            </button>
            <button
              type='button'
              title='Underline'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('underline');
              }}
              className='rounded-lg px-2.5 py-1 text-xs font-semibold underline hover:bg-main-accent/15 hover:text-main-accent'
            >
              U
            </button>
            <button
              type='button'
              title='Heading'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('formatBlock', 'H2');
              }}
              className='rounded-lg px-2.5 py-1 text-xs font-bold hover:bg-main-accent/15 hover:text-main-accent'
            >
              H2
            </button>
            <button
              type='button'
              title='Quote'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('formatBlock', 'BLOCKQUOTE');
              }}
              className='rounded-lg px-2.5 py-1 text-xs font-bold hover:bg-main-accent/15 hover:text-main-accent'
            >
              &ldquo; Quote
            </button>

            <span className='mx-1 h-4 w-px bg-light-border dark:bg-dark-border' />

            <button
              type='button'
              title='Align Left'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('justifyLeft');
              }}
              className='rounded-lg px-2 py-1 text-xs font-semibold hover:bg-main-accent/15 hover:text-main-accent'
            >
              Left
            </button>
            <button
              type='button'
              title='Align Center'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('justifyCenter');
              }}
              className='rounded-lg px-2 py-1 text-xs font-semibold hover:bg-main-accent/15 hover:text-main-accent'
            >
              Center
            </button>
            <button
              type='button'
              title='Align Right'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('justifyRight');
              }}
              className='rounded-lg px-2 py-1 text-xs font-semibold hover:bg-main-accent/15 hover:text-main-accent'
            >
              Right
            </button>

            <span className='mx-1 h-4 w-px bg-light-border dark:bg-dark-border' />

            <button
              type='button'
              title='Bullet List'
              onMouseDown={(e) => {
                e.preventDefault();
                execFormat('insertUnorderedList');
              }}
              className='rounded-lg px-2 py-1 text-xs font-semibold hover:bg-main-accent/15 hover:text-main-accent'
            >
              • List
            </button>
            <button
              type='button'
              title='Insert Link'
              onMouseDown={(e) => {
                e.preventDefault();
                handleInsertLink();
              }}
              className='rounded-lg px-2 py-1 text-xs font-semibold hover:bg-main-accent/15 hover:text-main-accent'
            >
              Link
            </button>
            <button
              type='button'
              title='Insert Image'
              onClick={() => inlineImageInputRef.current?.click()}
              className='inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-main-accent hover:bg-main-accent/15'
            >
              <HeroIcon className='h-3.5 w-3.5' iconName='PhotoIcon' />
              Image
            </button>
            <button
              type='button'
              title='Attach MP3 or File'
              onClick={() => attachmentInputRef.current?.click()}
              className='inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-main-accent hover:bg-main-accent/15'
            >
              <HeroIcon className='h-3.5 w-3.5' iconName='PaperClipIcon' />
              MP3 / File
            </button>
          </div>

          {/* Rich Text Editable Area */}
          <div className='relative'>
            {!plainBody && !bodyHtml.includes('<img') && (
              <p className='pointer-events-none absolute left-4 top-4 text-sm text-light-secondary/70'>
                Write your full story, liner notes, gear breakdown, or essay.
                Select text to apply Bold, Italic, Center, Quotes, or insert
                images &amp; MP3s...
              </p>
            )}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={() => {
                if (editorRef.current) setBodyHtml(editorRef.current.innerHTML);
              }}
              className='min-h-[320px] w-full rounded-2xl border border-light-border bg-main-background p-4 text-[15px] leading-relaxed text-light-primary outline-none focus:border-main-accent dark:border-dark-border dark:text-dark-primary [&_blockquote]:border-l-4 [&_blockquote]:border-main-accent [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:my-2 [&_h2]:text-xl [&_h2]:font-extrabold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5'
            />
          </div>

          {attachments.length > 0 && (
            <div className='flex flex-wrap gap-2'>
              {attachments.map((att) => (
                <span
                  key={att.id}
                  className='inline-flex items-center gap-1.5 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs font-semibold dark:border-dark-border'
                >
                  <HeroIcon
                    className='h-4 w-4 text-main-accent'
                    iconName='MusicalNoteIcon'
                  />
                  {att.name}
                  <button
                    type='button'
                    onClick={() =>
                      setAttachments((prev) =>
                        prev.filter((x) => x.id !== att.id)
                      )
                    }
                    className='ml-1 text-light-secondary hover:text-accent-red'
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className='flex flex-wrap items-center justify-between gap-3'>
            <label className='flex cursor-pointer items-center gap-2 text-xs font-semibold text-light-secondary dark:text-dark-secondary'>
              <input
                type='checkbox'
                checked={isPremium}
                onChange={(e) => setIsPremium(e.target.checked)}
                className='h-4 w-4 accent-main-accent'
              />
              Mark as Villa+ Subscriber Article
            </label>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={handleSaveDraft}
                className='rounded-full border border-light-border bg-main-background px-4 py-2 text-sm font-bold text-light-primary hover:border-main-accent/50 dark:border-dark-border dark:text-dark-primary'
              >
                Save Draft
              </button>
              <button
                type='submit'
                className='rounded-full bg-main-accent px-5 py-2 text-sm font-bold text-white hover:brightness-95'
              >
                Publish Article
              </button>
            </div>
          </div>
        </form>
      )}

      {mode === 'read' && activeArticle && (
        <article className='flex flex-col gap-4 p-6'>
          {activeArticle.coverImage && (
            <img
              src={activeArticle.coverImage}
              alt={activeArticle.title}
              className='max-h-72 w-full rounded-2xl object-cover'
            />
          )}

          <div className='flex flex-wrap items-center gap-2'>
            <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 text-xs font-bold text-main-accent'>
              {activeArticle.tag}
            </span>
            {activeArticle.isPremium && (
              <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-700'>
                <HeroIcon className='h-3 w-3' iconName='SparklesIcon' />
                Villa+
              </span>
            )}
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              {estimateReadTime(activeArticle.bodyHtml)} min read ·{' '}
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

          <div
            className='space-y-3 text-[15.5px] leading-[1.75] text-light-primary dark:text-dark-primary [&_a]:text-main-accent [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-main-accent [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_img]:my-3 [&_img]:rounded-2xl [&_ul]:list-disc [&_ul]:pl-5'
            dangerouslySetInnerHTML={{
              __html: sanitizeHtml(activeArticle.bodyHtml)
            }}
          />

          {activeArticle.attachments && activeArticle.attachments.length > 0 && (
            <div className='mt-2 flex flex-col gap-2 border-t border-light-border pt-4 dark:border-dark-border'>
              <p className='text-xs font-bold uppercase tracking-wide text-light-secondary'>
                Attached Audio &amp; Files
              </p>
              {activeArticle.attachments.map((att) => {
                const isAudio =
                  att.type.startsWith('audio/') ||
                  /\.(mp3|wav|m4a|ogg)$/i.test(att.name);
                return isAudio ? (
                  <div
                    key={att.id}
                    className='rounded-2xl border border-light-border bg-main-background p-3 dark:border-dark-border'
                  >
                    <p className='mb-1.5 text-xs font-bold'>{att.name}</p>
                    <audio controls src={att.url} className='h-9 w-full' />
                  </div>
                ) : (
                  <a
                    key={att.id}
                    href={att.url}
                    download={att.name}
                    className='inline-flex w-fit items-center gap-2 rounded-xl border border-light-border px-3 py-2 text-xs font-bold hover:border-main-accent'
                  >
                    <HeroIcon
                      className='h-4 w-4 text-main-accent'
                      iconName='PaperClipIcon'
                    />
                    {att.name}
                  </a>
                );
              })}
            </div>
          )}
        </article>
      )}

      {mode === 'drafts' && (
        <section className='divide-y divide-light-border dark:divide-dark-border'>
          {drafts.length === 0 ? (
            <div className='p-10 text-center'>
              <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
                No article drafts yet
              </p>
              <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
                Start writing an article and click Save Draft to continue it later.
              </p>
            </div>
          ) : (
            drafts.map((draft) => (
              <article
                key={draft.id}
                className='flex items-start justify-between gap-4 p-5'
              >
                <div className='min-w-0 flex-1'>
                  <div className='flex items-center gap-2 text-xs'>
                    <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 font-bold text-main-accent'>
                      Draft · {draft.tag}
                    </span>
                    <span className='text-light-secondary dark:text-dark-secondary'>
                      Saved {draft.updatedAt}
                    </span>
                  </div>
                  <h2 className='mt-2 truncate text-base font-extrabold text-light-primary dark:text-dark-primary'>
                    {draft.title}
                  </h2>
                  <p className='mt-1 line-clamp-2 text-sm text-light-secondary dark:text-dark-secondary'>
                    {stripHtml(draft.bodyHtml) || 'No body text yet'}
                  </p>
                </div>
                <div className='flex shrink-0 items-center gap-2'>
                  <button
                    type='button'
                    onClick={() => openDraft(draft)}
                    className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-95'
                  >
                    Resume
                  </button>
                  <button
                    type='button'
                    onClick={() => deleteDraft(draft.id)}
                    className='rounded-full border border-light-border px-3 py-1.5 text-xs font-bold text-light-secondary hover:border-accent-red hover:text-accent-red dark:border-dark-border'
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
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
              {article.coverImage && (
                <img
                  src={article.coverImage}
                  alt={article.title}
                  className='mb-3 max-h-48 w-full rounded-2xl object-cover'
                />
              )}
              <div className='flex items-center gap-2 text-xs'>
                <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 font-bold text-main-accent'>
                  {article.tag}
                </span>
                {article.isPremium && (
                  <span className='inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-bold text-amber-700'>
                    <HeroIcon className='h-3 w-3' iconName='SparklesIcon' />
                    Villa+
                  </span>
                )}
                <span className='text-light-secondary dark:text-dark-secondary'>
                  {estimateReadTime(article.bodyHtml)} min read ·{' '}
                  {article.createdAt}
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
                {stripHtml(article.bodyHtml)}
              </p>
              <div className='mt-3 flex items-center justify-between text-xs text-light-secondary dark:text-dark-secondary'>
                <span>
                  By{' '}
                  <strong className='text-light-primary dark:text-dark-primary'>
                    {article.authorName}
                  </strong>{' '}
                  @{article.authorHandle}
                </span>
                <span className='font-bold text-main-accent'>
                  Read article →
                </span>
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
