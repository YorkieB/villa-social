import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { toast } from 'react-hot-toast';
import { storage } from '@lib/firebase/app';
import { useAuth } from '@lib/context/auth-context';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { HeroIcon } from '@components/ui/hero-icon';
import type { ReactElement, ReactNode, ChangeEvent } from 'react';

export const PUBLISHED_REELS_KEY = 'villa_social_published_reels_v1';
const STUDIO_DRAFTS_KEY = 'villa_social_studio_drafts_v1';

type VideoFilter = {
  id: string;
  label: string;
  css: string;
};

const FILTERS: VideoFilter[] = [
  { id: 'none', label: 'Original', css: 'none' },
  {
    id: 'warm',
    label: 'Warm Bento',
    css: 'sepia(0.18) saturate(1.25) contrast(1.04)'
  },
  {
    id: 'golden',
    label: 'Golden Hour',
    css: 'sepia(0.28) brightness(1.06) saturate(1.35)'
  },
  {
    id: 'vintage',
    label: 'Vintage Film',
    css: 'contrast(1.12) saturate(0.85) sepia(0.22)'
  },
  { id: 'mono', label: 'Crisp Mono', css: 'grayscale(1) contrast(1.15)' }
];

type StudioDraft = {
  id: string;
  caption: string;
  soundTitle: string;
  filterId: string;
  updatedAt: string;
};

export default function StudioPage(): JSX.Element {
  const { user } = useAuth();
  const router = useRouter();

  const [videoUrl, setVideoUrl] = useState<string>('');
  const [videoName, setVideoName] = useState<string>('');
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [audioName, setAudioName] = useState<string>('');
  const [soundTitle, setSoundTitle] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('none');
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(60);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<StudioDraft[]>([]);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const videoFileRef = useRef<File | Blob | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const livePreviewRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STUDIO_DRAFTS_KEY);
      if (raw) setDrafts(JSON.parse(raw) as StudioDraft[]);
    } catch {
      // ignore storage errors
    }
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleVideoUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    videoFileRef.current = file;
    setVideoUrl(URL.createObjectURL(file));
    setVideoName(file.name);
    e.target.value = '';
  };

  const handleAudioUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioUrl(URL.createObjectURL(file));
    setAudioName(file.name);
    if (!soundTitle) setSoundTitle(file.name.replace(/\.[^.]+$/, ''));
    e.target.value = '';
  };

  const startCameraRecording = async (): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      streamRef.current = stream;
      if (livePreviewRef.current) {
        livePreviewRef.current.srcObject = stream;
        void livePreviewRef.current.play();
      }
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        videoFileRef.current = blob;
        setVideoUrl(URL.createObjectURL(blob));
        setVideoName('studio-recording.webm');
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };
      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      toast.success('Recording started');
    } catch {
      toast.error(
        'Camera/microphone access unavailable — upload a video file instead.'
      );
    }
  };

  const stopCameraRecording = (): void => {
    recorderRef.current?.stop();
    setIsRecording(false);
    toast.success('Recording saved to Studio preview');
  };

  const handleSaveDraft = (): void => {
    const draft: StudioDraft = {
      id: `sd-${Date.now()}`,
      caption: caption.trim() || 'Untitled Reel Draft',
      soundTitle: soundTitle.trim() || 'Original Sound',
      filterId: selectedFilter,
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    const next = [draft, ...drafts];
    setDrafts(next);
    try {
      localStorage.setItem(STUDIO_DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    toast.success('Studio draft saved');
  };

  const handleLoadDraft = (draft: StudioDraft): void => {
    setCaption(draft.caption);
    setSoundTitle(draft.soundTitle);
    setSelectedFilter(draft.filterId || 'none');
    toast.success('Draft loaded into Studio');
  };

  const handleDeleteDraft = (id: string): void => {
    const next = drafts.filter((d) => d.id !== id);
    setDrafts(next);
    try {
      localStorage.setItem(STUDIO_DRAFTS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    toast.success('Draft removed');
  };

  const handlePublishToReels = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!videoUrl.trim()) {
      toast.error('Upload, record, or enter a video URL before publishing');
      return;
    }
    setPublishing(true);
    setUploadProgress(null);
    let finalVideoUrl = videoUrl.trim();

    try {
      if (videoFileRef.current) {
        const fileOrBlob = videoFileRef.current;
        const safeName = (videoName || 'reel.mp4').replace(
          /[^a-zA-Z0-9._-]/g,
          '_'
        );
        try {
          storage.maxUploadRetryTime = 20000;
          const storageRef = ref(
            storage,
            `reels/${user?.id ?? 'member'}/${Date.now()}-${safeName}`
          );
          const task = uploadBytesResumable(storageRef, fileOrBlob);
          await new Promise<void>((resolve, reject) => {
            task.on(
              'state_changed',
              (snapshot) => {
                if (snapshot.totalBytes > 0) {
                  setUploadProgress(
                    Math.round(
                      (snapshot.bytesTransferred / snapshot.totalBytes) * 100
                    )
                  );
                }
              },
              (err) => reject(err),
              () => resolve()
            );
          });
          finalVideoUrl = await getDownloadURL(storageRef);
        } catch (err) {
          if (fileOrBlob.size <= 2 * 1024 * 1024) {
            finalVideoUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onload = () =>
                resolve(
                  typeof reader.result === 'string'
                    ? reader.result
                    : finalVideoUrl
                );
              reader.onerror = () => resolve(finalVideoUrl);
              reader.readAsDataURL(fileOrBlob);
            });
          } else {
            const msg =
              err instanceof Error ? err.message : 'Video upload failed';
            toast.error(`Upload failed: ${msg}`);
            return;
          }
        }
      }

      if (finalVideoUrl.startsWith('blob:')) {
        toast.error('Could not persist video file — please try again');
        return;
      }

      const newReel = {
        id: `reel-${Date.now()}`,
        authorName: user?.name ?? 'Villa Member',
        authorHandle: user?.username ?? 'member',
        avatar: user?.photoURL ?? '/villa-avatar.svg',
        caption: caption.trim() || 'Created in Villa Studio',
        soundTitle:
          soundTitle.trim() ||
          `Original Sound — ${user?.name ?? 'Villa Member'}`,
        videoUrl: finalVideoUrl,
        filterCss: activeFilter.css,
        likes: 0,
        comments: []
      };
      try {
        const existingRaw = localStorage.getItem(PUBLISHED_REELS_KEY);
        const existing = existingRaw
          ? (JSON.parse(existingRaw) as Array<{ videoUrl?: string }>).filter(
              (r) =>
                typeof r.videoUrl === 'string' && !r.videoUrl.startsWith('blob:')
            )
          : [];
        localStorage.setItem(
          PUBLISHED_REELS_KEY,
          JSON.stringify([newReel, ...existing])
        );
      } catch {
        // ignore storage errors
      }
      toast.success('Published to Villa Reels!');
      await router.push('/reels');
    } finally {
      setPublishing(false);
      setUploadProgress(null);
    }
  };

  const activeFilter =
    FILTERS.find((f) => f.id === selectedFilter) ?? FILTERS[0];

  return (
    <MainContainer>
      <SEO title='Creator Studio / Villa Social' />
      <MainHeader
        useMobileSidebar
        title='Creator Studio'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <Link href='/reels'>
          <a className='rounded-full border border-light-border bg-main-background px-3.5 py-1.5 text-xs font-bold hover:border-main-accent/50 dark:border-dark-border'>
            View Reels
          </a>
        </Link>
      </MainHeader>

      <div className='grid gap-6 p-5 md:grid-cols-[260px,minmax(0,1fr)]'>
        {/* Left: 9:16 Vertical Preview Monitor */}
        <div className='flex flex-col items-center gap-3'>
          <div className='relative flex h-[440px] w-full max-w-[260px] items-center justify-center overflow-hidden rounded-3xl border border-light-border bg-black shadow-lg dark:border-dark-border'>
            {isRecording ? (
              <video
                ref={livePreviewRef}
                muted
                playsInline
                className='h-full w-full bg-black object-contain'
                style={{ filter: activeFilter.css }}
              />
            ) : videoUrl ? (
              <video
                src={videoUrl}
                aria-label='Studio video preview'
                controls
                loop
                playsInline
                className='h-full w-full bg-black object-contain'
                style={{ filter: activeFilter.css }}
              />
            ) : (
              <div className='flex flex-col items-center gap-2 p-6 text-center text-white/75'>
                <HeroIcon className='h-10 w-10 text-main-accent' iconName='FilmIcon' />
                <p className='text-xs font-bold'>9:16 Studio Monitor</p>
                <p className='text-[11px] text-white/60'>
                  Upload a video or record with your camera to preview here.
                </p>
              </div>
            )}
            {isRecording && (
              <span className='absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-accent-red px-2.5 py-0.5 text-[10px] font-bold text-white'>
                ● REC
              </span>
            )}
          </div>
          {audioUrl && (
            <div className='w-full rounded-2xl border border-light-border bg-main-background p-2.5 dark:border-dark-border'>
              <p className='mb-1 truncate text-[11px] font-bold text-main-accent'>
                ♪ {audioName}
              </p>
              <audio controls src={audioUrl} className='h-8 w-full' />
            </div>
          )}
        </div>

        {/* Right: Studio Controls */}
        <form
          onSubmit={handlePublishToReels}
          className='flex min-w-0 flex-col gap-4'
        >
          <div className='min-w-0'>
            <p className='mb-2 text-xs font-extrabold uppercase tracking-wide text-light-secondary'>
              1. Video Source
            </p>
            <input
              ref={videoInputRef}
              type='file'
              aria-label='Upload video file'
              accept='video/mp4,video/webm,video/quicktime,video/*'
              className='hidden'
              onChange={handleVideoUpload}
            />
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              <button
                type='button'
                onClick={() => videoInputRef.current?.click()}
                className='inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl border border-dashed border-main-accent/60 bg-main-accent/10 px-4 py-2 text-xs font-bold text-main-accent hover:bg-main-accent/20'
              >
                <HeroIcon
                  className='h-4 w-4 shrink-0'
                  iconName='ArrowUpTrayIcon'
                />
                <span className='truncate'>
                  {videoName ? `✓ ${videoName}` : 'Upload Video (.mp4 / .mov)'}
                </span>
              </button>
              {(videoUrl || videoName) && (
                <button
                  type='button'
                  aria-label='Remove uploaded video'
                  onClick={() => {
                    videoFileRef.current = null;
                    setVideoUrl('');
                    setVideoName('');
                    if (videoInputRef.current) videoInputRef.current.value = '';
                  }}
                  className='inline-flex items-center gap-1.5 rounded-xl border border-accent-red/40 bg-accent-red/10 px-3 py-2 text-xs font-bold text-accent-red hover:bg-accent-red/20'
                >
                  <HeroIcon className='h-4 w-4 shrink-0' iconName='TrashIcon' />
                  <span>Remove</span>
                </button>
              )}
              {isRecording ? (
                <button
                  type='button'
                  onClick={stopCameraRecording}
                  className='inline-flex items-center gap-2 rounded-xl bg-accent-red px-4 py-2 text-xs font-bold text-white'
                >
                  Stop Recording
                </button>
              ) : (
                <button
                  type='button'
                  onClick={() => void startCameraRecording()}
                  className='inline-flex items-center gap-2 rounded-xl border border-light-border bg-main-background px-4 py-2 text-xs font-bold hover:border-main-accent/50 dark:border-dark-border'
                >
                  <HeroIcon className='h-4 w-4 text-main-accent' iconName='VideoCameraIcon' />
                  Record Camera
                </button>
              )}
            </div>
            <input
              type='text'
              aria-label='Video URL'
              value={videoUrl.startsWith('blob:') ? '' : videoUrl}
              onChange={(e) => {
                videoFileRef.current = null;
                setVideoName('');
                setVideoUrl(e.target.value);
              }}
              placeholder='Or paste video URL (.mp4 / /reels/...)'
              className='mt-2 w-full rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>

          <div>
            <p className='mb-2 text-xs font-extrabold uppercase tracking-wide text-light-secondary'>
              2. Visual Look &amp; Filter
            </p>
            <div className='flex flex-wrap gap-1.5'>
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type='button'
                  aria-pressed={selectedFilter === f.id}
                  onClick={() => setSelectedFilter(f.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    selectedFilter === f.id
                      ? 'border-main-accent bg-main-accent text-white'
                      : 'border-light-border bg-main-background text-light-secondary dark:border-dark-border'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className='grid gap-3 sm:grid-cols-2'>
            <div>
              <label className='mb-1 flex justify-between text-xs font-bold'>
                <span>Trim Start</span>
                <span className='text-main-accent'>{trimStart}s</span>
              </label>
              <input
                type='range'
                aria-label='Trim Start seconds'
                min={0}
                max={30}
                value={trimStart}
                onChange={(e) => setTrimStart(Number(e.target.value))}
                className='w-full accent-main-accent'
              />
            </div>
            <div>
              <label className='mb-1 flex justify-between text-xs font-bold'>
                <span>Trim End</span>
                <span className='text-main-accent'>{trimEnd}s</span>
              </label>
              <input
                type='range'
                aria-label='Trim End seconds'
                min={5}
                max={120}
                value={trimEnd}
                onChange={(e) => setTrimEnd(Number(e.target.value))}
                className='w-full accent-main-accent'
              />
            </div>
          </div>

          <div>
            <p className='mb-2 text-xs font-extrabold uppercase tracking-wide text-light-secondary'>
              3. Sound / MP3 Backing Track
            </p>
            <input
              ref={audioInputRef}
              type='file'
              aria-label='Upload audio file'
              accept='audio/*,.mp3,.wav,.m4a'
              className='hidden'
              onChange={handleAudioUpload}
            />
            <div className='flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={() => audioInputRef.current?.click()}
                className='inline-flex items-center gap-1.5 rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs font-bold hover:border-main-accent/50 dark:border-dark-border'
              >
                <HeroIcon className='h-4 w-4 text-main-accent' iconName='MusicalNoteIcon' />
                {audioName ? 'Change MP3' : 'Attach MP3 / Audio'}
              </button>
              <input
                type='text'
                aria-label='Track or sound title'
                value={soundTitle}
                onChange={(e) => setSoundTitle(e.target.value)}
                placeholder='Track / Sound title...'
                className='min-w-[180px] flex-1 rounded-xl border border-light-border bg-main-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
              />
            </div>
          </div>

          <div>
            <p className='mb-2 text-xs font-extrabold uppercase tracking-wide text-light-secondary'>
              4. Caption &amp; Hashtags
            </p>
            <textarea
              rows={3}
              aria-label='Reel caption and hashtags'
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder='Describe your video, tag collaborators @username, and add #hashtags...'
              className='w-full rounded-2xl border border-light-border bg-main-background p-3 text-sm outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>

          <div className='flex flex-wrap items-center justify-end gap-2 border-t border-light-border pt-3 dark:border-dark-border'>
            <button
              type='button'
              onClick={handleSaveDraft}
              className='rounded-full border border-light-border bg-main-background px-4 py-2 text-xs font-bold hover:border-main-accent/50 dark:border-dark-border'
            >
              Save Draft ({drafts.length})
            </button>
            <button
              type='submit'
              disabled={publishing}
              className='rounded-full bg-main-accent px-5 py-2 text-xs font-bold text-white hover:brightness-95 disabled:opacity-50'
            >
              {publishing
                ? uploadProgress !== null
                  ? `Uploading ${uploadProgress}%...`
                  : 'Publishing...'
                : 'Publish to Reels'}
            </button>
          </div>
        </form>
      </div>

      {drafts.length > 0 && (
        <section className='border-t border-light-border p-5 pb-28 dark:border-dark-border sm:pb-5'>
          <h2 className='mb-3 text-xs font-extrabold uppercase tracking-wide text-light-secondary'>
            Saved Drafts ({drafts.length})
          </h2>
          <div className='flex flex-col gap-2.5'>
            {drafts.map((draft) => {
              const filterLabel =
                FILTERS.find((f) => f.id === draft.filterId)?.label ??
                'Original';
              return (
                <div
                  key={draft.id}
                  className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-light-border bg-main-background px-4 py-3 dark:border-dark-border'
                >
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-bold text-light-primary dark:text-dark-primary'>
                      {draft.caption}
                    </p>
                    <p className='mt-0.5 truncate text-xs text-light-secondary dark:text-dark-secondary'>
                      {draft.soundTitle} · {filterLabel} · Saved{' '}
                      {draft.updatedAt}
                    </p>
                  </div>
                  <div className='flex items-center gap-2'>
                    <button
                      type='button'
                      onClick={() => handleLoadDraft(draft)}
                      className='rounded-full border border-main-accent/40 bg-main-accent/10 px-3 py-1 text-xs font-bold text-main-accent hover:bg-main-accent/20'
                    >
                      Load
                    </button>
                    <button
                      type='button'
                      onClick={() => handleDeleteDraft(draft.id)}
                      className='rounded-full border border-light-border px-3 py-1 text-xs font-bold text-light-secondary hover:border-accent-red/50 hover:text-accent-red dark:border-dark-border'
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </MainContainer>
  );
}

StudioPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
