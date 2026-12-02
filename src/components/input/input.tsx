import Link from 'next/link';
import { useState, useEffect, useRef, useId, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { addDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { tweetsCollection } from '@lib/firebase/collections';
import {
  manageReply,
  uploadImages,
  manageTotalTweets,
  manageTotalPhotos
} from '@lib/firebase/utils';
import { useAuth } from '@lib/context/auth-context';
import { sleep } from '@lib/utils';
import { getImagesData } from '@lib/validation';
import { UserAvatar } from '@components/user/user-avatar';
import { HeroIcon } from '@components/ui/hero-icon';
import { InputForm, fromTop } from './input-form';
import { ImagePreview } from './image-preview';
import { InputOptions } from './input-options';
import type { ReactNode, FormEvent, ChangeEvent, ClipboardEvent } from 'react';
import type { WithFieldValue } from 'firebase/firestore';
import type { Variants } from 'framer-motion';
import type { User } from '@lib/types/user';
import type { Tweet, AttachmentFile } from '@lib/types/tweet';
import type { FilesWithId, ImagesPreview, ImageData } from '@lib/types/file';
import type { PollData } from './poll-input';

type InputProps = {
  modal?: boolean;
  reply?: boolean;
  parent?: { id: string; username: string };
  disabled?: boolean;
  children?: ReactNode;
  replyModal?: boolean;
  closeModal?: () => void;
};

export const variants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 }
};

export function Input({
  modal,
  reply,
  parent,
  disabled,
  children,
  replyModal,
  closeModal
}: InputProps): JSX.Element {
  const [selectedImages, setSelectedImages] = useState<FilesWithId>([]);
  const [imagesPreview, setImagesPreview] = useState<ImagesPreview>([]);
  const [attachedFiles, setAttachedFiles] = useState<AttachmentFile[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [visited, setVisited] = useState(false);
  const [poll, setPoll] = useState<PollData | null>(null);
  const [scheduledAt, setScheduledAt] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [showSchedule, setShowSchedule] = useState(false);

  const { user, isAdmin } = useAuth();
  const { name, username, photoURL } = user as User;

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const previewCount = imagesPreview.length;
  const isUploadingImages = !!previewCount;

  useEffect(
    () => {
      if (modal) inputRef.current?.focus();
      return cleanImage;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleEmojiInsert = useCallback(
    (emoji: string): void => {
      const textarea = inputRef.current;
      if (!textarea) {
        setInputValue((v) => v + emoji);
        return;
      }
      const start = textarea.selectionStart ?? inputValue.length;
      const end = textarea.selectionEnd ?? inputValue.length;
      const next = inputValue.slice(0, start) + emoji + inputValue.slice(end);
      setInputValue(next);
      // Restore cursor after state update
      requestAnimationFrame(() => {
        textarea.selectionStart = start + emoji.length;
        textarea.selectionEnd = start + emoji.length;
        textarea.focus();
      });
    },
    [inputValue]
  );

  const handleGifSelect = useCallback(
    (url: string, previewUrl: string): void => {
      const gifPreviewItem: ImageData & { id: string } = {
        id: url,
        src: previewUrl,
        alt: 'GIF',
        type: 'image/gif'
      };
      // Add as a "preview" item — GIF URL will be stored directly
      setImagesPreview((prev) => [...prev, gifPreviewItem]);
      // Store a pseudo-File object so upload handles it
      fetch(url)
        .then((r) => r.blob())
        .then((blob) => {
          const file = new File([blob], 'gif.gif', {
            type: 'image/gif'
          }) as File & { id: string };
          file.id = url;
          setSelectedImages((prev) => [...prev, file]);
        })
        .catch(() => {
          toast.error('Could not load GIF');
        });
    },
    []
  );

  const sendTweet = async (): Promise<void> => {
    inputRef.current?.blur();
    setLoading(true);

    const isReplying = reply ?? replyModal;
    const userId = user?.id as string;

    const tweetData: WithFieldValue<Omit<Tweet, 'id'>> = {
      text: inputValue.trim() || null,
      parent: isReplying && parent ? parent : null,
      images: await uploadImages(userId, selectedImages),
      ...(attachedFiles.length ? { attachments: attachedFiles } : {}),
      userLikes: [],
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: null,
      userReplies: 0,
      userRetweets: []
    };

    await sleep(500);

    const [tweetRef] = await Promise.all([
      addDoc(tweetsCollection, tweetData),
      manageTotalTweets('increment', userId),
      tweetData.images && manageTotalPhotos('increment', userId),
      isReplying && manageReply('increment', parent?.id as string)
    ]);

    const { id: tweetId } = await getDoc(tweetRef);

    if (!modal && !replyModal) {
      discardTweet();
      setLoading(false);
    }

    if (closeModal) closeModal();

    toast.success(
      () => (
        <span className='flex gap-2'>
          {scheduledAt ? 'Post scheduled!' : 'Your post was sent'}
          <Link href={`/tweet/${tweetId}`}>
            <a className='custom-underline font-bold'>View</a>
          </Link>
        </span>
      ),
      { duration: 6000 }
    );

    // Reset extras
    setPoll(null);
    setScheduledAt('');
    setLocation('');
    setShowSchedule(false);
  };

  const handleImageUpload = (
    e: ChangeEvent<HTMLInputElement> | ClipboardEvent<HTMLTextAreaElement>
  ): void => {
    const isClipboardEvent = 'clipboardData' in e;

    if (isClipboardEvent) {
      const isPastingText = e.clipboardData.getData('text');
      if (isPastingText) return;
    }

    const files = isClipboardEvent ? e.clipboardData.files : e.target.files;

    const imagesData = getImagesData(files, {
      currentFiles: previewCount,
      allowUploadingVideos: true
    });

    if (!imagesData) {
      toast.error('Please choose a GIF or photo up to 4');
      return;
    }

    const { imagesPreviewData, selectedImagesData } = imagesData;

    setImagesPreview([...imagesPreview, ...imagesPreviewData]);
    setSelectedImages([...selectedImages, ...selectedImagesData]);

    inputRef.current?.focus();
  };

  const removeImage = (targetId: string) => (): void => {
    setSelectedImages(selectedImages.filter(({ id }) => id !== targetId));
    setImagesPreview(imagesPreview.filter(({ id }) => id !== targetId));

    const found = imagesPreview.find(({ id }) => id === targetId) as
      | ImageData
      | undefined;
    if (found) URL.revokeObjectURL(found.src);
  };

  const cleanImage = (): void => {
    imagesPreview.forEach(({ src }) => URL.revokeObjectURL(src));
    setSelectedImages([]);
    setImagesPreview([]);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const next: AttachmentFile[] = files
      .filter((f) => f.size <= 20 * 1024 * 1024)
      .map((f, i) => ({
        id: `${Date.now()}-${i}`,
        name: f.name,
        size: f.size,
        type: f.type || 'application/octet-stream'
      }));
    if (next.length < files.length) {
      toast.error('Files over 20 MB were skipped.');
    }
    setAttachedFiles((prev) => [...prev, ...next].slice(0, 4));
    e.target.value = '';
  };

  const discardTweet = (): void => {
    setInputValue('');
    setVisited(false);
    cleanImage();
    setAttachedFiles([]);
    inputRef.current?.blur();
  };

  const handleChange = ({
    target: { value }
  }: ChangeEvent<HTMLTextAreaElement>): void => setInputValue(value);

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void sendTweet();
  };

  const handleFocus = (): void => setVisited(!loading);

  const formId = useId();

  const inputLimit = isAdmin ? 560 : 280;
  const inputLength = inputValue.length;
  const isValidInput = !!inputValue.trim().length;
  const isCharLimitExceeded = inputLength > inputLimit;
  const isValidTweet =
    !isCharLimitExceeded &&
    (isValidInput ||
      isUploadingImages ||
      attachedFiles.length > 0 ||
      !!poll?.options.some((o) => o.trim()));

  return (
    <form
      className={cn('flex flex-col', {
        '-mx-4': reply,
        'gap-2': replyModal,
        'cursor-not-allowed': disabled
      })}
      onSubmit={handleSubmit}
    >
      {loading && (
        <motion.i className='h-1 animate-pulse bg-main-accent' {...variants} />
      )}
      {children}
      {reply && visited && (
        <motion.p
          className='ml-[75px] -mb-2 mt-2 text-light-secondary dark:text-dark-secondary'
          {...fromTop}
        >
          Replying to{' '}
          <Link href={`/user/${parent?.username as string}`}>
            <a className='custom-underline text-main-accent'>
              {parent?.username as string}
            </a>
          </Link>
        </motion.p>
      )}
      <label
        className={cn(
          'hover-animation grid w-full grid-cols-[auto,1fr] gap-3 px-4 py-3',
          reply
            ? 'pt-3 pb-1'
            : replyModal
              ? 'pt-0'
              : 'border-b-2 border-light-border dark:border-dark-border',
          (disabled || loading) && 'pointer-events-none opacity-50'
        )}
        htmlFor={formId}
      >
        <UserAvatar src={photoURL} alt={name} username={username} />
        <div className='flex w-full flex-col gap-4'>
          <InputForm
            modal={modal}
            reply={reply}
            formId={formId}
            visited={visited}
            loading={loading}
            inputRef={inputRef}
            replyModal={replyModal}
            inputValue={inputValue}
            isValidTweet={isValidTweet}
            isUploadingImages={isUploadingImages}
            sendTweet={sendTweet}
            handleFocus={handleFocus}
            discardTweet={discardTweet}
            handleChange={handleChange}
            handleImageUpload={handleImageUpload}
          >
            {isUploadingImages && (
              <ImagePreview
                imagesPreview={imagesPreview}
                previewCount={previewCount}
                removeImage={!loading ? removeImage : undefined}
              />
            )}
            {attachedFiles.length > 0 && (
              <div className='mt-2 flex flex-wrap gap-2'>
                {attachedFiles.map((f) => (
                  <span
                    key={f.id}
                    className='inline-flex items-center gap-1.5 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs font-semibold dark:border-dark-border'
                  >
                    <HeroIcon
                      className='h-4 w-4 text-main-accent'
                      iconName='PaperClipIcon'
                    />
                    <span className='max-w-[180px] truncate'>{f.name}</span>
                    <span className='text-light-secondary dark:text-dark-secondary'>
                      ({Math.max(1, Math.round(f.size / 1024))} KB)
                    </span>
                    <button
                      type='button'
                      onClick={() =>
                        setAttachedFiles((prev) =>
                          prev.filter((x) => x.id !== f.id)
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
          </InputForm>
          <AnimatePresence initial={false}>
            {(reply ? reply && visited && !loading : !loading) && (
              <InputOptions
                reply={reply}
                modal={modal}
                inputLimit={inputLimit}
                inputLength={inputLength}
                isValidTweet={isValidTweet}
                isCharLimitExceeded={isCharLimitExceeded}
                handleImageUpload={handleImageUpload}
                handleFileUpload={handleFileUpload}
                onEmojiInsert={handleEmojiInsert}
                onGifSelect={handleGifSelect}
                onPollChange={setPoll}
                onScheduleChange={(v) => {
                  setScheduledAt(v);
                  setShowSchedule(!!v);
                }}
                onLocationChange={setLocation}
                scheduledAt={showSchedule ? scheduledAt : undefined}
                location={location}
              />
            )}
          </AnimatePresence>
        </div>
      </label>
    </form>
  );
}
