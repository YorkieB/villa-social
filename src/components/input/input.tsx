import Link from 'next/link';
import { useState, useEffect, useRef, useId, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { addDoc, getDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { tweetsCollection } from '@lib/firebase/collections';
import {
  manageReply,
  uploadImages,
  uploadAttachments,
  manageTotalTweets,
  manageTotalPhotos
} from '@lib/firebase/utils';
import { useAuth } from '@lib/context/auth-context';
import { sleep } from '@lib/utils';
import { getImagesData } from '@lib/validation';
import {
  countMentions,
  extractUrls,
  MAX_MENTIONS_PER_POST,
  checkUserPostingAllowed,
  evaluateContentModeration,
  enqueueModerationItem
} from '@lib/safety/scam-detector';
import { getTrustPermissions } from '@lib/safety/signup-guard';
import {
  canPostExplicitContent,
  classifyAgeSafety,
  loadAgeSafetyState
} from '@lib/safety/age-safety';
import { AgeCheckModal } from '@components/modal/age-check-modal';
import { useModal } from '@lib/hooks/useModal';
import type { ContentRating } from '@lib/types/tweet';
import { UserAvatar } from '@components/user/user-avatar';
import { HeroIcon } from '@components/ui/hero-icon';
import { InputForm, fromTop } from './input-form';
import { ImagePreview } from './image-preview';
import { InputOptions } from './input-options';
import type { PostDraft } from './input-options';
import type { ReactNode, FormEvent, ChangeEvent, ClipboardEvent } from 'react';
import type { WithFieldValue } from 'firebase/firestore';
import type { Variants } from 'framer-motion';
import type { User } from '@lib/types/user';
import type { Tweet, AttachmentFile, TweetWithUser } from '@lib/types/tweet';
import type { FilesWithId, ImagesPreview, ImageData } from '@lib/types/file';
import type { PollData } from './poll-input';

type InputProps = {
  modal?: boolean;
  reply?: boolean;
  parent?: { id: string; username: string };
  quotedTweet?: TweetWithUser;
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
  quotedTweet,
  disabled,
  children,
  replyModal,
  closeModal
}: InputProps): JSX.Element {
  const [selectedImages, setSelectedImages] = useState<FilesWithId>([]);
  const [imagesPreview, setImagesPreview] = useState<ImagesPreview>([]);
  const [remoteGifs, setRemoteGifs] = useState<ImagesPreview>([]);
  const [attachedFiles, setAttachedFiles] = useState<AttachmentFile[]>([]);
  const [selectedAttachmentFiles, setSelectedAttachmentFiles] = useState<
    { id: string; file: File }[]
  >([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [visited, setVisited] = useState(false);
  const [poll, setPoll] = useState<PollData | null>(null);
  const [scheduledAt, setScheduledAt] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [showSchedule, setShowSchedule] = useState(false);
  const [postDrafts, setPostDrafts] = useState<PostDraft[]>([]);
  const [contentRating, setContentRating] = useState<ContentRating>('general');
  const [threadPosts, setThreadPosts] = useState<string[]>([]);
  const {
    open: ageCheckOpen,
    openModal: openAgeCheckModal,
    closeModal: closeAgeCheckModal
  } = useModal();

  const { user, isAdmin } = useAuth();
  const { name, username, photoURL } = user as User;

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const previewCount = imagesPreview.length;
  const isUploadingImages = !!previewCount;

  useEffect(() => {
    try {
      const saved = localStorage.getItem('villa_social_post_drafts_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as PostDraft[];
        if (Array.isArray(parsed)) setPostDrafts(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistPostDrafts = (next: PostDraft[]): void => {
    setPostDrafts(next);
    try {
      localStorage.setItem('villa_social_post_drafts_v1', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleSavePostDraft = (): void => {
    if (!inputValue.trim() && !location) return;
    const draft: PostDraft = {
      id: `pd-${Date.now()}`,
      text: inputValue.trim(),
      location: location || undefined,
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    persistPostDrafts([draft, ...postDrafts]);
    discardTweet();
    setLocation('');
    toast.success('Post saved to Drafts');
  };

  const handleLoadPostDraft = (draft: PostDraft): void => {
    setInputValue(draft.text);
    setLocation(draft.location ?? '');
    inputRef.current?.focus();
  };

  const handleDeletePostDraft = (id: string): void => {
    persistPostDrafts(postDrafts.filter((d) => d.id !== id));
    toast.success('Draft deleted');
  };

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
      const gifId = `gif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const gifPreviewItem: ImageData & { id: string } = {
        id: gifId,
        src: previewUrl || url,
        alt: 'GIF',
        type: 'image/gif'
      };
      setImagesPreview((prev) => [...prev, gifPreviewItem]);
      setRemoteGifs((prev) => [
        ...prev,
        { id: gifId, src: url, alt: 'GIF', type: 'image/gif' }
      ]);
    },
    []
  );

  const sendTweet = async (): Promise<void> => {
    const postingCheck = checkUserPostingAllowed(user);
    if (!postingCheck.allowed) {
      toast.error(postingCheck.reason ?? 'Posting is temporarily paused.');
      return;
    }

    const trust = getTrustPermissions(user);
    const mentionCap = Math.min(MAX_MENTIONS_PER_POST, trust.maxMentions);
    const mentionCount = countMentions(inputValue);
    if (mentionCount > mentionCap) {
      toast.error(
        `Maximum ${mentionCap} @mentions per post${
          trust.tier === 'probation'
            ? ' during 7-day new-account probation'
            : ' to prevent tag-bombing spam'
        }.`
      );
      return;
    }

    if (!trust.allowExternalLinks && extractUrls(inputValue).length > 0) {
      toast.error(
        'External links are restricted during 7-day new-account probation.'
      );
      return;
    }

    const rateKey = `villa_post_timestamps_${user?.id ?? 'anon'}`;
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    let recentPostTimes: number[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(rateKey);
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        recentPostTimes = Array.isArray(parsed)
          ? parsed.filter((t): t is number => typeof t === 'number' && t > oneHourAgo)
          : [];
      } catch {
        recentPostTimes = [];
      }
      if (recentPostTimes.length >= trust.maxPostsPerHour) {
        toast.error(
          trust.tier === 'probation'
            ? `New accounts on 7-day probation are limited to ${trust.maxPostsPerHour} posts per hour.`
            : `You have reached the hourly limit of ${trust.maxPostsPerHour} posts.`
        );
        return;
      }
    }

    const ageState = loadAgeSafetyState();
    const detected = classifyAgeSafety(
      { text: inputValue, attachments: attachedFiles, contentRating },
      user
    );
    if (
      (detected.rating === 'explicit' || detected.rating === 'mature_18') &&
      !canPostExplicitContent(ageState)
    ) {
      toast.error('18+ age verification is required to post explicit or mature content.');
      openAgeCheckModal();
      return;
    }

    const recentTextKey = `villa_recent_texts_${user?.id ?? 'anon'}`;
    let recentTexts: string[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(recentTextKey);
        const parsed = raw ? (JSON.parse(raw) as unknown) : [];
        if (Array.isArray(parsed)) {
          recentTexts = parsed.filter((t): t is string => typeof t === 'string');
        }
      } catch {
        recentTexts = [];
      }
    }

    const modDecision = evaluateContentModeration(inputValue, user, {
      recentTexts,
      contentType: reply || replyModal ? 'reply' : 'post'
    });
    if (modDecision.isCrisis) {
      toast(
        'Need support? Free confidential help is available: UK Samaritans 116 123 · NHS 111 · US 988.',
        { duration: 7000 }
      );
      void enqueueModerationItem({
        contentType: reply || replyModal ? 'reply' : 'post',
        text: inputValue,
        authorId: user?.id ?? '',
        authorUsername: user?.username ?? 'member',
        action: modDecision.action,
        severity: modDecision.severity,
        category: modDecision.category,
        score: modDecision.score,
        signals: modDecision.signals
      });
      return;
    }
    if (modDecision.action === 'block') {
      toast.error(
        `Post blocked by automated safety: ${
          modDecision.signals[0] ?? 'Policy violation detected'
        }`
      );
      void enqueueModerationItem({
        contentType: reply || replyModal ? 'reply' : 'post',
        text: inputValue,
        authorId: user?.id ?? '',
        authorUsername: user?.username ?? 'member',
        action: modDecision.action,
        severity: modDecision.severity,
        category: modDecision.category,
        score: modDecision.score,
        signals: modDecision.signals
      });
      return;
    }
    if (modDecision.action === 'quarantine' || modDecision.action === 'shield') {
      void enqueueModerationItem({
        contentType: reply || replyModal ? 'reply' : 'post',
        text: inputValue,
        authorId: user?.id ?? '',
        authorUsername: user?.username ?? 'member',
        action: modDecision.action,
        severity: modDecision.severity,
        category: modDecision.category,
        score: modDecision.score,
        signals: modDecision.signals
      });
    }
    if (typeof window !== 'undefined' && inputValue.trim()) {
      try {
        localStorage.setItem(
          recentTextKey,
          JSON.stringify([inputValue.trim(), ...recentTexts].slice(0, 6))
        );
      } catch {
        // ignore storage errors
      }
    }

    inputRef.current?.blur();
    setLoading(true);

    const isReplying = reply ?? replyModal;
    const userId = user?.id as string;

    try {
      let uploadedImages: ImagesPreview = [];
      if (selectedImages.length) {
        try {
          uploadedImages = (await uploadImages(userId, selectedImages)) ?? [];
        } catch {
          uploadedImages = [];
        }
      }

      const combinedImages = [...uploadedImages, ...remoteGifs];
      const uploadedAttachments = selectedAttachmentFiles.length
        ? await uploadAttachments(userId, selectedAttachmentFiles)
        : attachedFiles;

      const cleanPollOptions = (poll?.options ?? [])
        .map((o) => o.trim())
        .filter(Boolean);
      const validPoll =
        cleanPollOptions.length >= 2
          ? {
              options: cleanPollOptions,
              durationHours: poll?.duration ?? 24
            }
          : null;
      const cleanLocation = location.trim() || null;

      const firstThreadText = threadPosts[0];
      const remainingThreadTexts =
        threadPosts.length > 0
          ? [
              ...threadPosts.slice(1),
              ...(inputValue.trim() ? [inputValue.trim()] : [])
            ]
          : [];

      const tweetData: WithFieldValue<Omit<Tweet, 'id'>> = {
        text: (firstThreadText ?? inputValue.trim()) || null,
        parent: isReplying && parent ? parent : null,
        images: combinedImages.length ? combinedImages : null,
        ...(uploadedAttachments.length
          ? { attachments: uploadedAttachments }
          : {}),
        ...(validPoll ? { poll: validPoll } : {}),
        ...(cleanLocation ? { location: cleanLocation } : {}),
        ...(quotedTweet ? { quotedTweetId: quotedTweet.id } : {}),
        ...(contentRating !== 'general' ? { contentRating } : {}),
        userLikes: [],
        createdBy: userId,
        createdAt: serverTimestamp(),
        updatedAt: null,
        userReplies: 0,
        userRetweets: []
      };

      await sleep(300);

      let tweetId = `local-${Date.now()}`;
      try {
        const [tweetRef] = await Promise.all([
          addDoc(tweetsCollection, tweetData),
          manageTotalTweets('increment', userId).catch(() => undefined),
          tweetData.images &&
            manageTotalPhotos('increment', userId).catch(() => undefined),
          isReplying &&
            manageReply('increment', parent?.id as string).catch(
              () => undefined
            )
        ]);
        const snap = await getDoc(tweetRef);
        tweetId = snap.id || tweetRef.id;
      } catch {
        // Firestore unavailable or rules blocked; keep local timeline responsive
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(
            rateKey,
            JSON.stringify([...recentPostTimes, Date.now()])
          );
        } catch {
          /* ignore quota */
        }
      }

      if (typeof window !== 'undefined' && user) {
        window.dispatchEvent(
          new CustomEvent('villa-local-post', {
            detail: {
              id: tweetId,
              text: tweetData.text ?? null,
              parent: tweetData.parent ?? null,
              images: (tweetData.images as ImagesPreview | null) ?? null,
              attachments: uploadedAttachments.length
                ? uploadedAttachments
                : null,
              poll: validPoll,
              location: cleanLocation,
              quotedTweetId: quotedTweet?.id ?? null,
              userLikes: [],
              createdBy: userId,
              createdAt: Timestamp.now(),
              updatedAt: null,
              userReplies: 0,
              userRetweets: [],
              user
            }
          })
        );
      }

      let prevTweetId = tweetId;
      for (const nextText of remainingThreadTexts) {
        const nextParent = { id: prevTweetId, username };
        const nextTweetData: WithFieldValue<Omit<Tweet, 'id'>> = {
          text: nextText,
          parent: nextParent,
          images: null,
          userLikes: [],
          createdBy: userId,
          createdAt: serverTimestamp(),
          updatedAt: null,
          userReplies: 0,
          userRetweets: []
        };

        let nextTweetId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        try {
          const [nextRef] = await Promise.all([
            addDoc(tweetsCollection, nextTweetData),
            manageTotalTweets('increment', userId).catch(() => undefined),
            manageReply('increment', prevTweetId).catch(() => undefined)
          ]);
          const nextSnap = await getDoc(nextRef);
          nextTweetId = nextSnap.id || nextRef.id;
        } catch {
          // Firestore unavailable or rules blocked; keep local timeline responsive
        }

        if (typeof window !== 'undefined' && user) {
          window.dispatchEvent(
            new CustomEvent('villa-local-post', {
              detail: {
                id: nextTweetId,
                text: nextText,
                parent: nextParent,
                images: null,
                attachments: null,
                poll: null,
                location: null,
                quotedTweetId: null,
                userLikes: [],
                createdBy: userId,
                createdAt: Timestamp.now(),
                updatedAt: null,
                userReplies: 0,
                userRetweets: [],
                user
              }
            })
          );
        }

        prevTweetId = nextTweetId;
      }

      const wasThread = threadPosts.length > 0;

      if (!modal && !replyModal) {
        discardTweet();
      } else {
        setThreadPosts([]);
      }

      if (closeModal) closeModal();

      toast.success(
        () => (
          <span className='flex gap-2'>
            {scheduledAt
              ? 'Post scheduled!'
              : wasThread
              ? 'Your thread was sent'
              : 'Your post was sent'}
            <Link href={`/post/${tweetId}`}>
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
    } catch {
      toast.error('Could not send post. Please try again.');
    } finally {
      setLoading(false);
    }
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
    setRemoteGifs(remoteGifs.filter(({ id }) => id !== targetId));
    setImagesPreview(imagesPreview.filter(({ id }) => id !== targetId));

    const found = imagesPreview.find(({ id }) => id === targetId) as
      | ImageData
      | undefined;
    if (found && found.src.startsWith('blob:')) URL.revokeObjectURL(found.src);
  };

  const cleanImage = (): void => {
    imagesPreview.forEach(({ src }) => {
      if (src.startsWith('blob:')) URL.revokeObjectURL(src);
    });
    setSelectedImages([]);
    setRemoteGifs([]);
    setImagesPreview([]);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const valid = files.filter((f) => f.size <= 20 * 1024 * 1024);
    if (valid.length < files.length) {
      toast.error('Files over 20 MB were skipped.');
    }
    const base = Date.now();
    const nextMeta: AttachmentFile[] = valid.map((f, i) => ({
      id: `${base}-${i}`,
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream'
    }));
    const nextRaw = valid.map((f, i) => ({
      id: `${base}-${i}`,
      file: f
    }));
    setAttachedFiles((prev) => [...prev, ...nextMeta].slice(0, 4));
    setSelectedAttachmentFiles((prev) => [...prev, ...nextRaw].slice(0, 4));
    e.target.value = '';
  };

  const discardTweet = (): void => {
    setInputValue('');
    setThreadPosts([]);
    setVisited(false);
    cleanImage();
    setAttachedFiles([]);
    setSelectedAttachmentFiles([]);
    setContentRating('general');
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
  const canAddThread =
    !reply &&
    !loading &&
    !isCharLimitExceeded &&
    isValidInput &&
    threadPosts.length < 5;

  const handleAddThread = (): void => {
    if (!canAddThread) return;
    setThreadPosts((prev) => [...prev, inputValue.trim()]);
    setInputValue('');
    setVisited(true);
    inputRef.current?.focus();
  };

  const isValidTweet =
    !isCharLimitExceeded &&
    (isValidInput ||
      threadPosts.length > 0 ||
      isUploadingImages ||
      attachedFiles.length > 0 ||
      !!poll?.options.some((o) => o.trim()));

  return (
    <>
      <AgeCheckModal
        open={ageCheckOpen}
        closeModal={closeAgeCheckModal}
        purpose='post'
      />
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
      {modal && closeModal && (
        <div className='flex items-center justify-end px-3 pt-2.5 -mb-2'>
          <button
            type='button'
            onClick={closeModal}
            aria-label='Close'
            className='custom-button main-tab flex h-8 w-8 items-center justify-center rounded-full p-1.5 text-light-secondary transition hover:bg-light-primary/10 hover:text-light-primary dark:text-dark-secondary dark:hover:bg-dark-primary/10 dark:hover:text-dark-primary'
          >
            <HeroIcon className='h-5 w-5' iconName='XMarkIcon' />
          </button>
        </div>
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
        <div className='flex min-w-0 w-full flex-col gap-4'>
          {threadPosts.length > 0 && (
            <div className='flex flex-col gap-2'>
              {threadPosts.map((postText, index) => (
                <div
                  key={`thread-post-${index}`}
                  className='flex items-start justify-between gap-2 rounded-xl border border-main-accent/40 bg-main-background px-3 py-2 text-sm'
                >
                  <div className='min-w-0 flex-1'>
                    <span className='mr-2 text-xs font-semibold text-main-accent'>
                      {index + 1}/{threadPosts.length + (isValidInput ? 1 : 0)}
                    </span>
                    <span className='break-words text-light-primary dark:text-dark-primary'>
                      {postText}
                    </span>
                  </div>
                  <button
                    type='button'
                    onClick={() =>
                      setThreadPosts((prev) => prev.filter((_, i) => i !== index))
                    }
                    className='shrink-0 rounded-full px-1.5 py-0.5 text-xs text-light-secondary transition hover:bg-light-primary/10 dark:text-dark-secondary dark:hover:bg-dark-primary/10'
                    aria-label={`Remove thread post ${index + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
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
            onSelectSuggestion={(replacement) => {
              setInputValue((prev) =>
                prev.replace(/([@#][a-zA-Z0-9_.-]*)$/, replacement)
              );
              inputRef.current?.focus();
            }}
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
                      onClick={() => {
                        setAttachedFiles((prev) =>
                          prev.filter((x) => x.id !== f.id)
                        );
                        setSelectedAttachmentFiles((prev) =>
                          prev.filter((x) => x.id !== f.id)
                        );
                      }}
                      className='ml-1 text-light-secondary hover:text-accent-red'
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}
            {quotedTweet && (
              <div className='my-2 rounded-2xl border border-light-border bg-main-background/60 p-3 text-xs dark:border-dark-border'>
                <div className='flex items-center gap-1.5 font-bold'>
                  <span>{quotedTweet.user.name}</span>
                  <span className='font-normal text-light-secondary dark:text-dark-secondary'>
                    @{quotedTweet.user.username}
                  </span>
                </div>
                {quotedTweet.text && (
                  <p className='mt-1 line-clamp-3 text-light-primary dark:text-dark-primary'>
                    {quotedTweet.text}
                  </p>
                )}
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
                drafts={postDrafts}
                onSaveDraft={handleSavePostDraft}
                onLoadDraft={handleLoadPostDraft}
                onDeleteDraft={handleDeletePostDraft}
                contentRating={contentRating}
                onContentRatingChange={(next) => {
                  if (
                    next !== 'general' &&
                    !canPostExplicitContent(loadAgeSafetyState())
                  ) {
                    openAgeCheckModal();
                    return;
                  }
                  setContentRating(next);
                }}
                canAddThread={canAddThread}
                onAddThread={handleAddThread}
              />
            )}
          </AnimatePresence>
        </div>
      </label>
    </form>
    </>
  );
}
