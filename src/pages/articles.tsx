import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { addDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'react-hot-toast';
import { tweetsCollection } from '@lib/firebase/collections';
import { ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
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
  const router = useRouter();
  const { user } = useAuth();
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [drafts, setDrafts] = useState<ArticleDraft[]>([]);
  const [listTab, setListTab] = useState<'published' | 'drafts'>('published');
  const [mode, setMode] = useState<'welcome' | 'write' | 'read'>('welcome');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [tag, setTag] = useState('Essay');
  const [coverImage, setCoverImage] = useState<string>('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [attachments, setAttachments] = useState<ArticleAttachment[]>([]);
  const [isPremium, setIsPremium] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState('');

  const editorRef = useRef<HTMLDivElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const queryId = typeof router.query.id === 'string' ? router.query.id : null;
    if (queryId && articles.some((a) => a.id === queryId)) {
      setActiveArticleId(queryId);
      setMode('read');
    }
  }, [router.query.id, articles]);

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
    if (
      mode === 'write' &&
      editorRef.current &&
      editorRef.current.innerHTML !== bodyHtml
    ) {
      editorRef.current.innerHTML = bodyHtml;
    }
  }, [mode, editingDraftId, editingArticleId]); // eslint-disable-line react-hooks/exhaustive-deps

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

  useEffect(() => {
    if (mode !== 'write' || editingArticleId) return;
    const currentHtml = editorRef.current?.innerHTML ?? bodyHtml;
    const plain = stripHtml(currentHtml);
    if (!title.trim() && !plain && !coverImage) return;

    setAutosaveStatus('Saving...');
    const timer = window.setTimeout(() => {
      const draftId = editingDraftId ?? `draft-${Date.now()}`;
      if (!editingDraftId) setEditingDraftId(draftId);
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      });
      const draft: ArticleDraft = {
        id: draftId,
        title: title.trim() || 'Untitled Draft',
        subtitle: subtitle.trim(),
        tag: tag.trim() || 'Liner Notes',
        coverImage: coverImage || undefined,
        bodyHtml: sanitizeHtml(currentHtml),
        isPremium,
        updatedAt: timeLabel
      };
      setDrafts((prev) => {
        const next = [draft, ...prev.filter((d) => d.id !== draftId)];
        try {
          localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      setAutosaveStatus(`Autosaved at ${timeLabel}`);
    }, 800);

    return () => window.clearTimeout(timer);
  }, [
    mode,
    editingArticleId,
    editingDraftId,
    title,
    subtitle,
    tag,
    coverImage,
    bodyHtml,
    isPremium
  ]);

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
    setEditingArticleId(null);
    setAutosaveStatus('');
    if (editorRef.current) editorRef.current.innerHTML = '';
  };

  const startNewArticle = (): void => {
    resetEditor();
    setActiveArticleId(null);
    setMode('write');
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
    const nextDrafts = [draft, ...drafts.filter((d) => d.id !== draftId)];
    persistDrafts(nextDrafts);
    resetEditor();
    setListTab('drafts');
    setMode('welcome');
    toast.success('Article draft saved');
  };

  const openDraft = (draft: ArticleDraft): void => {
    setEditingArticleId(null);
    setEditingDraftId(draft.id);
    setTitle(draft.title === 'Untitled Draft' ? '' : draft.title);
    setSubtitle(draft.subtitle);
    setTag(draft.tag);
    setCoverImage(draft.coverImage ?? '');
    setBodyHtml(draft.bodyHtml);
    setIsPremium(!!draft.isPremium);
    setActiveArticleId(null);
    setMenuId(null);
    setMode('write');
  };

  const openArticleForEdit = (article: Article): void => {
    setEditingDraftId(null);
    setEditingArticleId(article.id);
    setTitle(article.title);
    setSubtitle(article.subtitle);
    setTag(article.tag);
    setCoverImage(article.coverImage ?? '');
    setBodyHtml(article.bodyHtml);
    setAttachments(article.attachments ?? []);
    setIsPremium(!!article.isPremium);
    setActiveArticleId(article.id);
    setMenuId(null);
    setMode('write');
  };

  const deleteDraft = (id: string): void => {
    persistDrafts(drafts.filter((d) => d.id !== id));
    if (editingDraftId === id) {
      resetEditor();
      setMode('welcome');
    }
    setMenuId(null);
    toast.success('Draft deleted');
  };

  const deleteArticle = (id: string): void => {
    persist(articles.filter((a) => a.id !== id));
    if (activeArticleId === id) {
      setActiveArticleId(null);
      setMode('welcome');
    }
    setMenuId(null);
    toast.success('Article deleted');
  };

  const handlePublish = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const currentHtml = editorRef.current?.innerHTML ?? bodyHtml;
    const plain = stripHtml(currentHtml);
    if (!title.trim() || (!plain && !currentHtml.includes('<img'))) {
      toast.error('Please add both a title and article content');
      return;
    }

    if (editingArticleId) {
      const next = articles.map((a) =>
        a.id === editingArticleId
          ? {
              ...a,
              title: title.trim(),
              subtitle: subtitle.trim(),
              tag: tag.trim() || 'Essay',
              coverImage: coverImage || undefined,
              bodyHtml: sanitizeHtml(currentHtml),
              attachments: attachments.length ? attachments : undefined,
              isPremium
            }
          : a
      );
      persist(next);
      const updatedId = editingArticleId;
      resetEditor();
      setListTab('published');
      setActiveArticleId(updatedId);
      setMode('read');
      toast.success('Article updated!');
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
    if (user?.id) {
      try {
        const safeCover =
          created.coverImage && created.coverImage.length <= 450000
            ? created.coverImage
            : undefined;
        await addDoc(tweetsCollection, {
          id: '',
          text: `Published a new article: ${created.title}`,
          images: null,
          article: {
            id: created.id,
            title: created.title,
            ...(created.subtitle ? { subtitle: created.subtitle } : {}),
            tag: created.tag,
            ...(safeCover ? { coverImage: safeCover } : {}),
            readTimeMinutes: estimateReadTime(created.bodyHtml)
          },
          parent: null,
          userLikes: [],
          createdBy: user.id,
          createdAt: serverTimestamp(),
          updatedAt: null,
          userReplies: 0,
          userRetweets: []
        });
      } catch {
        // ignore timeline sync error if offline
      }
    }
    resetEditor();
    setListTab('published');
    setActiveArticleId(created.id);
    setMode('read');
    toast.success('Article published to timeline!');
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
  const q = searchQuery.trim().toLowerCase();
  const filteredDrafts = q
    ? drafts.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.subtitle.toLowerCase().includes(q) ||
          d.tag.toLowerCase().includes(q)
      )
    : drafts;
  const filteredArticles = q
    ? articles.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.subtitle.toLowerCase().includes(q) ||
          a.tag.toLowerCase().includes(q) ||
          a.authorHandle.toLowerCase().includes(q)
      )
    : articles;
  const showRightPaneOnMobile = mode !== 'welcome';

  return (
    <>
      <SEO title='Articles / Villa Social' />
      <main className='hover-animation flex h-[calc(100vh-5.5rem)] w-full max-w-5xl flex-1 overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border md:h-[calc(100vh-2rem)]'>
        {/* Left Pressroom Sidebar: Drafts & Published Articles */}
        <aside
          className={`${
            showRightPaneOnMobile ? 'hidden md:flex' : 'flex'
          } h-full w-full shrink-0 flex-col border-r border-light-border dark:border-dark-border md:w-[340px]`}
        >
          <div className='flex items-center justify-between px-4 py-3.5'>
            <h1 className='text-xl font-extrabold text-light-primary dark:text-dark-primary'>
              Articles
            </h1>
            <button
              type='button'
              aria-label='Write Article'
              title='Write Article'
              onClick={() => startNewArticle()}
              className='flex h-9 w-9 items-center justify-center rounded-full bg-main-accent/15 text-main-accent transition-colors hover:bg-main-accent hover:text-white'
            >
              <HeroIcon className='h-5 w-5' iconName='PencilSquareIcon' />
            </button>
          </div>

          <div className='space-y-2.5 border-b border-light-border px-3.5 pb-3 dark:border-dark-border'>
            <div className='grid grid-cols-2 rounded-full border border-light-border bg-main-background p-1 text-xs font-bold dark:border-dark-border'>
              <button
                type='button'
                onClick={() => setListTab('drafts')}
                className={`rounded-full py-1.5 text-center transition-colors ${
                  listTab === 'drafts'
                    ? 'bg-main-accent text-white shadow-xs'
                    : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
                }`}
              >
                Drafts ({drafts.length})
              </button>
              <button
                type='button'
                onClick={() => setListTab('published')}
                className={`rounded-full py-1.5 text-center transition-colors ${
                  listTab === 'published'
                    ? 'bg-main-accent text-white shadow-xs'
                    : 'text-light-secondary hover:text-light-primary dark:text-dark-secondary'
                }`}
              >
                Published ({articles.length})
              </button>
            </div>
            <div className='flex items-center gap-2 rounded-full border border-light-border bg-main-background px-3 py-1.5 dark:border-dark-border'>
              <HeroIcon
                className='h-4 w-4 text-light-secondary'
                iconName='MagnifyingGlassIcon'
              />
              <input
                type='search'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search articles & drafts...'
                className='w-full bg-transparent text-xs outline-none'
              />
            </div>
          </div>

          <div className='min-h-0 flex-1 space-y-2.5 overflow-y-scroll p-3 pb-24 md:pb-4'>
            {listTab === 'drafts' ? (
              filteredDrafts.length === 0 ? (
                <div className='rounded-2xl border border-light-border p-6 text-center text-xs text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
                  {q
                    ? 'No drafts match your search.'
                    : 'No saved drafts yet. Start writing to save a draft!'}
                </div>
              ) : (
                filteredDrafts.map((draft) => {
                  const isSelected =
                    mode === 'write' && editingDraftId === draft.id;
                  return (
                    <div
                      key={draft.id}
                      onClick={() => openDraft(draft)}
                      className={`relative cursor-pointer rounded-2xl border p-3.5 transition-all hover:border-main-accent/60 ${
                        isSelected
                          ? 'border-main-accent bg-main-accent/10 shadow-sm'
                          : 'border-light-border bg-main-background/50 dark:border-dark-border'
                      }`}
                    >
                      <div className='flex items-center justify-between gap-2'>
                        <div className='flex flex-wrap items-center gap-1.5 text-[11px]'>
                          <span className='rounded-full bg-amber-500/15 px-2 py-0.5 font-bold text-amber-700 dark:text-amber-400'>
                            Draft
                          </span>
                          <span className='text-light-secondary dark:text-dark-secondary'>
                            · {draft.updatedAt}
                          </span>
                        </div>
                        <button
                          type='button'
                          aria-label='Draft options'
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuId(menuId === draft.id ? null : draft.id);
                          }}
                          className='rounded-full p-1 text-light-secondary hover:bg-main-background'
                        >
                          <HeroIcon
                            className='h-4 w-4'
                            iconName='EllipsisHorizontalIcon'
                          />
                        </button>
                      </div>
                      <h2 className='mt-1.5 line-clamp-2 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                        {draft.title}
                      </h2>
                      <p className='mt-1 line-clamp-2 text-xs text-light-secondary dark:text-dark-secondary'>
                        {draft.subtitle ||
                          stripHtml(draft.bodyHtml) ||
                          'Empty draft'}
                      </p>
                      {menuId === draft.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className='absolute right-3 top-10 z-30 w-36 rounded-xl border border-light-border bg-main-sidebar-background p-1 text-xs font-semibold shadow-lg dark:border-dark-border'
                        >
                          <button
                            type='button'
                            onClick={() => openDraft(draft)}
                            className='flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-main-background'
                          >
                            Open in editor
                          </button>
                          <button
                            type='button'
                            onClick={() => deleteDraft(draft.id)}
                            className='flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-accent-red hover:bg-accent-red/10'
                          >
                            Delete draft
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )
            ) : filteredArticles.length === 0 ? (
              <div className='rounded-2xl border border-light-border p-6 text-center text-xs text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
                No articles match your search.
              </div>
            ) : (
              filteredArticles.map((article) => {
                const isSelected =
                  (mode === 'read' || mode === 'write') &&
                  activeArticleId === article.id;
                return (
                  <div
                    key={article.id}
                    onClick={() => {
                      setActiveArticleId(article.id);
                      setMenuId(null);
                      setMode('read');
                    }}
                    className={`relative cursor-pointer rounded-2xl border p-3.5 transition-all hover:border-main-accent/60 ${
                      isSelected
                        ? 'border-main-accent bg-main-accent/10 shadow-sm'
                        : 'border-light-border bg-main-background/50 dark:border-dark-border'
                    }`}
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex flex-wrap items-center gap-1.5 text-[11px]'>
                        <span className='rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-400'>
                          Published
                        </span>
                        <span className='rounded-full bg-main-accent/15 px-2 py-0.5 font-bold text-main-accent'>
                          {article.tag}
                        </span>
                        {article.isPremium && (
                          <span className='rounded-full bg-amber-500/15 px-2 py-0.5 font-bold text-amber-700 dark:text-amber-400'>
                            Villa+
                          </span>
                        )}
                        <span className='text-light-secondary dark:text-dark-secondary'>
                          · {article.createdAt}
                        </span>
                      </div>
                      <button
                        type='button'
                        aria-label='Article options'
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(menuId === article.id ? null : article.id);
                        }}
                        className='rounded-full p-1 text-light-secondary hover:bg-main-background'
                      >
                        <HeroIcon
                          className='h-4 w-4'
                          iconName='EllipsisHorizontalIcon'
                        />
                      </button>
                    </div>
                    <h2 className='mt-1.5 line-clamp-2 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                      {article.title}
                    </h2>
                    <p className='mt-1 line-clamp-2 text-xs text-light-secondary dark:text-dark-secondary'>
                      {article.subtitle || stripHtml(article.bodyHtml)}
                    </p>
                    <div className='mt-2 flex items-center justify-between gap-2 text-[11px] text-light-secondary dark:text-dark-secondary'>
                      <span className='truncate'>
                        <strong className='text-light-primary dark:text-dark-primary'>
                          {article.authorName}
                        </strong>{' '}
                        @{article.authorHandle}
                      </span>
                      <span className='shrink-0'>
                        {estimateReadTime(article.bodyHtml)} min ·{' '}
                        {article.likes} likes
                      </span>
                    </div>
                    {menuId === article.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className='absolute right-3 top-10 z-30 w-36 rounded-xl border border-light-border bg-main-sidebar-background p-1 text-xs font-semibold shadow-lg dark:border-dark-border'
                      >
                        <button
                          type='button'
                          onClick={() => openArticleForEdit(article)}
                          className='flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-main-background'
                        >
                          Edit article
                        </button>
                        <button
                          type='button'
                          onClick={() => deleteArticle(article.id)}
                          className='flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-accent-red hover:bg-accent-red/10'
                        >
                          Delete article
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pressroom Canvas: Welcome / Rich-Text Editor / Reader View */}
        <section
          className={`${
            showRightPaneOnMobile ? 'flex' : 'hidden md:flex'
          } h-full min-w-0 flex-1 flex-col`}
        >
          {mode === 'welcome' && (
            <div className='flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-scroll p-6'>
              <div className='w-full max-w-md rounded-3xl border border-light-border bg-gradient-to-br from-amber-500/10 via-main-background to-orange-500/5 p-6 text-center shadow-sm dark:border-dark-border'>
                <span className='inline-flex items-center gap-1.5 rounded-full bg-main-accent/15 px-3 py-1 text-[11px] font-bold text-main-accent'>
                  <HeroIcon className='h-3.5 w-3.5' iconName='DocumentTextIcon' />
                  Articles
                </span>
                <h2 className='mt-3 text-2xl font-extrabold text-light-primary dark:text-dark-primary'>
                  Your Villa Articles
                </h2>
                <p className='mt-1.5 text-xs leading-relaxed text-light-secondary dark:text-dark-secondary'>
                  Pick an article or draft on the left, or start writing a new
                  long-form story, essay, or guide.
                </p>
                <button
                  type='button'
                  onClick={startNewArticle}
                  className='mt-5 rounded-full bg-main-accent px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-95'
                >
                  Write Article
                </button>
              </div>
            </div>
          )}

          {mode === 'write' && (
            <div className='flex min-h-0 flex-1 flex-col'>
              <div className='flex flex-wrap items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={() => {
                      resetEditor();
                      setMode('welcome');
                    }}
                    className='inline-flex items-center gap-1 rounded-full border border-light-border px-3 py-1 text-xs font-bold hover:border-main-accent dark:border-dark-border'
                  >
                    <HeroIcon className='h-3.5 w-3.5' iconName='ArrowLeftIcon' />
                    Back
                  </button>
                  <span className='rounded-full bg-main-accent/15 px-3 py-1 text-xs font-bold text-main-accent'>
                    Long-Form Studio Editor
                  </span>
                  <Link href='/premium'>
                    <a className='hidden items-center gap-1 rounded-full border border-main-accent/30 bg-main-accent/5 px-2.5 py-1 text-[11px] font-bold text-main-accent hover:bg-main-accent/10 sm:inline-flex'>
                      <HeroIcon
                        className='h-3.5 w-3.5'
                        iconName='SparklesIcon'
                      />
                      Villa+ Feature
                    </a>
                  </Link>
                </div>
                <span className='text-xs text-light-secondary dark:text-dark-secondary'>
                  {wordCount} words · {estimateReadTime(bodyHtml)} min read
                  {autosaveStatus ? ` · ${autosaveStatus}` : ''}
                </span>
              </div>

              <form
                onSubmit={handlePublish}
                className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-scroll p-5 pb-24 md:pb-6'
              >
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
                        alt='Cover preview'
                        className='max-h-56 w-full object-cover'
                      />
                      <button
                        type='button'
                        onClick={() => setCoverImage('')}
                        className='absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white'
                      >
                        Remove Cover
                      </button>
                    </div>
                  ) : (
                    <button
                      type='button'
                      onClick={() => coverInputRef.current?.click()}
                      className='flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-light-border bg-main-background/50 py-5 text-xs font-bold text-light-secondary hover:border-main-accent hover:text-main-accent dark:border-dark-border'
                    >
                      <HeroIcon className='h-4 w-4' iconName='PhotoIcon' />
                      Add Cover Image (optional)
                    </button>
                  )}
                </div>

                <input
                  type='text'
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder='Article headline...'
                  className='w-full border-b border-light-border bg-transparent pb-2 text-2xl font-extrabold text-light-primary outline-none placeholder:text-light-secondary/60 focus:border-main-accent dark:border-dark-border dark:text-dark-primary'
                />

                <div className='grid gap-2 sm:grid-cols-3'>
                  <input
                    type='text'
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder='Subtitle / deck (optional)...'
                    className='rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border sm:col-span-2'
                  />
                  <input
                    type='text'
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder='Topic (e.g. Essay, Guide, Story)'
                    className='rounded-xl border border-light-border bg-main-background px-3 py-2 text-sm outline-none focus:border-main-accent dark:border-dark-border'
                  />
                </div>

                {/* Rich-Text Formatting Toolbar */}
                <div className='flex flex-wrap items-center gap-1 rounded-2xl border border-light-border bg-main-background p-2 dark:border-dark-border'>
                  <button
                    type='button'
                    title='Bold'
                    onClick={() => execFormat('bold')}
                    className='rounded-lg px-2.5 py-1 text-xs font-extrabold hover:bg-main-sidebar-background'
                  >
                    B
                  </button>
                  <button
                    type='button'
                    title='Italic'
                    onClick={() => execFormat('italic')}
                    className='rounded-lg px-2.5 py-1 text-xs font-bold italic hover:bg-main-sidebar-background'
                  >
                    I
                  </button>
                  <button
                    type='button'
                    title='Underline'
                    onClick={() => execFormat('underline')}
                    className='rounded-lg px-2.5 py-1 text-xs font-bold underline hover:bg-main-sidebar-background'
                  >
                    U
                  </button>
                  <span className='mx-1 h-4 w-px bg-light-border dark:bg-dark-border' />
                  <button
                    type='button'
                    title='Heading 2'
                    onClick={() => execFormat('formatBlock', 'H2')}
                    className='rounded-lg px-2.5 py-1 text-xs font-bold hover:bg-main-sidebar-background'
                  >
                    H2
                  </button>
                  <button
                    type='button'
                    title='Blockquote'
                    onClick={() => execFormat('formatBlock', 'BLOCKQUOTE')}
                    className='rounded-lg px-2.5 py-1 text-xs font-bold hover:bg-main-sidebar-background'
                  >
                    &ldquo;Quote&rdquo;
                  </button>
                  <span className='mx-1 h-4 w-px bg-light-border dark:bg-dark-border' />
                  <button
                    type='button'
                    title='Align Left'
                    onClick={() => execFormat('justifyLeft')}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-main-sidebar-background'
                  >
                    Left
                  </button>
                  <button
                    type='button'
                    title='Align Center'
                    onClick={() => execFormat('justifyCenter')}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-main-sidebar-background'
                  >
                    Center
                  </button>
                  <button
                    type='button'
                    title='Align Right'
                    onClick={() => execFormat('justifyRight')}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-main-sidebar-background'
                  >
                    Right
                  </button>
                  <span className='mx-1 h-4 w-px bg-light-border dark:bg-dark-border' />
                  <button
                    type='button'
                    title='Bullet List'
                    onClick={() => execFormat('insertUnorderedList')}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-main-sidebar-background'
                  >
                    • List
                  </button>
                  <button
                    type='button'
                    title='Insert Link'
                    onClick={handleInsertLink}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold hover:bg-main-sidebar-background'
                  >
                    Link
                  </button>
                  <button
                    type='button'
                    title='Insert Inline Photo'
                    onClick={() => inlineImageInputRef.current?.click()}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold text-main-accent hover:bg-main-sidebar-background'
                  >
                    + Photo
                  </button>
                  <button
                    type='button'
                    title='Attach Audio or File'
                    onClick={() => attachmentInputRef.current?.click()}
                    className='rounded-lg px-2.5 py-1 text-xs font-semibold text-main-accent hover:bg-main-sidebar-background'
                  >
                    + Attach File
                  </button>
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
                    accept='audio/*,video/*,application/pdf,.doc,.docx,.txt'
                    className='hidden'
                    onChange={handleAttachmentUpload}
                  />
                </div>

                {/* ContentEditable Rich Text Body */}
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() =>
                    setBodyHtml(editorRef.current?.innerHTML ?? '')
                  }
                  data-placeholder='Write your long-form piece here — select text to bold, italicise, centre, quote, or add inline photos...'
                  className='min-h-[240px] w-full rounded-2xl border border-light-border bg-main-background p-4 text-[15px] leading-relaxed outline-none focus:border-main-accent dark:border-dark-border [&:empty]:before:text-light-secondary/60 [&:empty]:before:content-[attr(data-placeholder)] [&_a]:text-main-accent [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-main-accent [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:mt-3 [&_h2]:text-xl [&_h2]:font-extrabold [&_ul]:list-disc [&_ul]:pl-5'
                />

                {attachments.length > 0 && (
                  <div className='flex flex-col gap-2 rounded-2xl border border-light-border bg-main-background p-3 dark:border-dark-border'>
                    <p className='text-xs font-bold text-light-secondary'>
                      Attached Files ({attachments.length}/4)
                    </p>
                    {attachments.map((att) => (
                      <div
                        key={att.id}
                        className='flex items-center justify-between gap-2 text-xs'
                      >
                        <span className='truncate font-semibold'>
                          {att.name} ({Math.round(att.size / 1024)} KB)
                        </span>
                        <button
                          type='button'
                          onClick={() =>
                            setAttachments((prev) =>
                              prev.filter((a) => a.id !== att.id)
                            )
                          }
                          className='font-bold text-accent-red'
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className='flex flex-wrap items-center justify-between gap-3 pt-1'>
                  <label className='inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-light-secondary'>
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
                      {editingArticleId ? 'Update Article' : 'Publish Article'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {mode === 'read' && activeArticle && (
            <div className='flex min-h-0 flex-1 flex-col'>
              <div className='flex items-center justify-between gap-2 border-b border-light-border px-4 py-3 dark:border-dark-border'>
                <button
                  type='button'
                  onClick={() => {
                    setActiveArticleId(null);
                    setMode('welcome');
                  }}
                  className='inline-flex items-center gap-1 rounded-full border border-light-border px-3 py-1 text-xs font-bold hover:border-main-accent dark:border-dark-border'
                >
                  <HeroIcon className='h-3.5 w-3.5' iconName='ArrowLeftIcon' />
                  Articles
                </button>
                <div className='flex items-center gap-2'>
                  <button
                    type='button'
                    onClick={() => openArticleForEdit(activeArticle)}
                    className='rounded-full border border-light-border px-3 py-1 text-xs font-bold hover:border-main-accent dark:border-dark-border'
                  >
                    Edit
                  </button>
                  <button
                    type='button'
                    onClick={() => deleteArticle(activeArticle.id)}
                    className='rounded-full border border-light-border px-3 py-1 text-xs font-bold text-accent-red hover:bg-accent-red/10 dark:border-dark-border'
                  >
                    Delete
                  </button>
                </div>
              </div>

              <article className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-scroll p-6 pb-24 md:pb-8'>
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

                <h2 className='text-2xl font-extrabold leading-tight text-light-primary dark:text-dark-primary'>
                  {activeArticle.title}
                </h2>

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

                {activeArticle.attachments &&
                  activeArticle.attachments.length > 0 && (
                    <div className='mt-2 flex flex-col gap-2 border-t border-light-border pt-4 dark:border-dark-border'>
                      <p className='text-xs font-bold uppercase tracking-wide text-light-secondary'>
                        Attached Audio &amp; Files
                      </p>
                      {activeArticle.attachments.map((att) => {
                        const isAudio = att.type.startsWith('audio/');
                        return (
                          <div
                            key={att.id}
                            className='flex flex-col gap-1.5 rounded-xl border border-light-border bg-main-background p-3 text-xs dark:border-dark-border'
                          >
                            <div className='flex items-center justify-between'>
                              <span className='font-bold'>{att.name}</span>
                              <a
                                href={att.url}
                                download={att.name}
                                className='font-bold text-main-accent underline'
                              >
                                Download
                              </a>
                            </div>
                            {isAudio && (
                              <audio
                                controls
                                src={att.url}
                                className='h-8 w-full'
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
              </article>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

ArticlesPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>{page}</MainLayout>
  </ProtectedLayout>
);
