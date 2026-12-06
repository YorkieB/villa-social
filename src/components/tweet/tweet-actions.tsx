import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import {
  doc,
  getDoc,
  addDoc,
  updateDoc,
  collection,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '@lib/firebase/app';
import {
  blockUserId,
  saveSafetyReport
} from '@lib/safety/scam-detector';
import {
  hidePostId,
  loadCustomFeeds,
  togglePostInCustomFeed,
  createCustomFeed,
  loadLocalSavedPostIds,
  toggleLocalSavedPostId,
  loadNotifyUserIds,
  toggleNotifyUserId,
  loadRestrictedUserIds,
  toggleRestrictedUserId
} from '@lib/safety/post-menu-actions';
import type { CustomFeed } from '@lib/safety/post-menu-actions';
import type { ReportReason } from '@lib/safety/scam-detector';
import { Popover } from '@headlessui/react';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { toast } from 'react-hot-toast';
import { useAuth } from '@lib/context/auth-context';
import { useModal } from '@lib/hooks/useModal';
import { tweetsCollection } from '@lib/firebase/collections';
import {
  removeTweet,
  uploadImages,
  manageReply,
  manageFollow,
  manageBookmark,
  managePinnedTweet,
  manageTotalTweets,
  manageTotalPhotos
} from '@lib/firebase/utils';
import { getImagesData } from '@lib/validation';
import { EmojiPicker } from '@components/input/emoji-picker';
import { GifPicker } from '@components/input/gif-picker';
import type { FilesWithId, ImagesPreview } from '@lib/types/file';
import {
  loadFeedPreferences,
  saveFeedPreferences
} from '@lib/algorithm/ethical-feed';
import { delayScroll, preventBubbling, sleep } from '@lib/utils';
import { Modal } from '@components/modal/modal';
import { ActionModal } from '@components/modal/action-modal';
import { Button } from '@components/ui/button';
import { ToolTip } from '@components/ui/tooltip';
import { HeroIcon } from '@components/ui/hero-icon';
import { CustomIcon } from '@components/ui/custom-icon';
import type { Variants } from 'framer-motion';
import type { Tweet } from '@lib/types/tweet';
import type { User } from '@lib/types/user';

export const variants: Variants = {
  initial: { opacity: 0, y: -25 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', duration: 0.4 }
  },
  exit: { opacity: 0, y: -25, transition: { duration: 0.2 } }
};

type TweetActionsProps = Pick<Tweet, 'createdBy'> & {
  isOwner: boolean;
  ownerId: string;
  tweetId: string;
  username: string;
  tweetText?: string;
  tweetImages?: ImagesPreview | null;
  autoSignals?: string[];
  parentId?: string;
  hasImages: boolean;
  viewTweet?: boolean;
};

type PinModalData = Record<'title' | 'description' | 'mainBtnLabel', string>;

const pinModalData: Readonly<PinModalData[]> = [
  {
    title: 'Pin post to profile?',
    description:
      'This will appear at the top of your profile and replace any previously pinned post.',
    mainBtnLabel: 'Pin'
  },
  {
    title: 'Unpin post from profile?',
    description:
      'This will no longer appear automatically at the top of your profile.',
    mainBtnLabel: 'Unpin'
  }
];

export function TweetActions({
  isOwner,
  ownerId,
  tweetId,
  parentId,
  username,
  tweetText = '',
  tweetImages = null,
  autoSignals = [],
  hasImages,
  viewTweet,
  createdBy
}: TweetActionsProps): JSX.Element {
  const { user, isAdmin } = useAuth();
  const { push } = useRouter();
  const [reportReason, setReportReason] = useState<ReportReason>(
    'Scam / Fake Crowdfunding'
  );
  const [reportDetails, setReportDetails] = useState('');
  const [isSavedLocal, setIsSavedLocal] = useState(() =>
    loadLocalSavedPostIds().includes(tweetId)
  );
  const [isNotified, setIsNotified] = useState(() =>
    loadNotifyUserIds().includes(createdBy)
  );
  const [isRestricted, setIsRestricted] = useState(() =>
    loadRestrictedUserIds().includes(createdBy)
  );
  const [customFeeds, setCustomFeeds] = useState<CustomFeed[]>(() =>
    loadCustomFeeds()
  );
  const [newFeedName, setNewFeedName] = useState('');

  const {
    open: feedOpen,
    openModal: feedOpenModal,
    closeModal: feedCloseModal
  } = useModal();

  const {
    open: reportOpen,
    openModal: reportOpenModal,
    closeModal: reportCloseModal
  } = useModal();

  const {
    open: removeOpen,
    openModal: removeOpenModal,
    closeModal: removeCloseModal
  } = useModal();

  const {
    open: pinOpen,
    openModal: pinOpenModal,
    closeModal: pinCloseModal
  } = useModal();

  const {
    open: editOpen,
    openModal: editOpenModal,
    closeModal: editCloseModal
  } = useModal();

  const [editText, setEditText] = useState(tweetText);
  const [editImages, setEditImages] = useState<ImagesPreview>(tweetImages ?? []);
  const [editSelectedFiles, setEditSelectedFiles] = useState<FilesWithId>([]);
  const [editShowGif, setEditShowGif] = useState(false);
  const [editShowEmoji, setEditShowEmoji] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const editFileRef = useRef<HTMLInputElement>(null);

  const { id: userId, following, pinnedTweet } = user as User;

  const isInAdminControl = isAdmin && !isOwner;
  const tweetIsPinned = pinnedTweet === tweetId;

  const handleSubmitReport = async (): Promise<void> => {
    const reportId = `rep-${Date.now()}`;
    saveSafetyReport({
      id: reportId,
      tweetId,
      targetUserId: createdBy,
      targetUsername: username,
      tweetText,
      reason: reportReason,
      details: reportDetails.trim() || undefined,
      reportedBy: userId,
      reportedByUsername: user?.username ?? 'member',
      createdAt: new Date().toLocaleString(),
      status: 'open',
      autoSignals
    });
    try {
      await addDoc(collection(db, 'reports'), {
        tweetId,
        targetUserId: createdBy,
        targetUsername: username,
        tweetText,
        reason: reportReason,
        details: reportDetails.trim() || null,
        reportedBy: userId,
        reportedByUsername: user?.username ?? 'member',
        status: 'open',
        autoSignals,
        createdAt: serverTimestamp()
      });
    } catch {
      // local safety queue already recorded
    }
    setReportDetails('');
    reportCloseModal();
    toast.success(`Reported @${username} to Trust & Safety`);
  };

  const handleBlockUser = (closeMenu: () => void) => (): void => {
    closeMenu();
    blockUserId(createdBy);
    toast.success(`Blocked @${username}. Their posts are now hidden.`);
  };

  const handleCopyLink = (closeMenu: () => void) => async (): Promise<void> => {
    closeMenu();
    const url = `${window.location.origin}/post/${tweetId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Post link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleCopyEmbed = (closeMenu: () => void) => async (): Promise<void> => {
    closeMenu();
    const url = `${window.location.origin}/post/${tweetId}`;
    const embed = `<blockquote class="villa-social-post"><p>${tweetText.slice(0, 140)}</p><a href="${url}">View on Villa Social (@${username})</a></blockquote>`;
    try {
      await navigator.clipboard.writeText(embed);
      toast.success('Embed code copied');
    } catch {
      toast.error('Could not copy embed code');
    }
  };

  const handleSavePost = (closeMenu: () => void) => async (): Promise<void> => {
    closeMenu();
    const added = toggleLocalSavedPostId(tweetId);
    setIsSavedLocal(added);
    try {
      await manageBookmark(added ? 'bookmark' : 'unbookmark', userId, tweetId);
    } catch {
      // ignore if demo post
    }
    toast.success(added ? 'Saved to your Bookmarks' : 'Removed from Bookmarks');
  };

  const handleAddToFeed = (closeMenu: () => void) => (): void => {
    closeMenu();
    setCustomFeeds(loadCustomFeeds());
    feedOpenModal();
  };

  const handleNotInterested = (closeMenu: () => void) => (): void => {
    closeMenu();
    hidePostId(tweetId);
    const prefs = loadFeedPreferences();
    const keyword = tweetText.trim().split(/\s+/).find((w) => w.length > 4);
    if (keyword && !prefs.lessTopics.includes(keyword)) {
      saveFeedPreferences({
        ...prefs,
        lessTopics: [...prefs.lessTopics, keyword]
      });
      window.dispatchEvent(new Event('villa-feed-prefs-updated'));
    }
    toast.success('Hidden — we will show fewer posts like this');
  };

  const handleNotifyMe = (closeMenu: () => void) => (): void => {
    closeMenu();
    const added = toggleNotifyUserId(createdBy);
    setIsNotified(added);
    toast.success(
      added
        ? `Notifications turned on for @${username}`
        : `Notifications turned off for @${username}`
    );
  };

  const handleMuteUser = (closeMenu: () => void) => (): void => {
    closeMenu();
    const prefs = loadFeedPreferences();
    if (!prefs.muteKeywords.includes(username)) {
      saveFeedPreferences({
        ...prefs,
        muteKeywords: [...prefs.muteKeywords, username]
      });
      window.dispatchEvent(new Event('villa-feed-prefs-updated'));
    }
    toast.success(`Muted @${username}`);
  };

  const handleRestrictUser = (closeMenu: () => void) => (): void => {
    closeMenu();
    const added = toggleRestrictedUserId(createdBy);
    setIsRestricted(added);
    toast.success(
      added
        ? `Restricted @${username} — their replies require approval`
        : `Unrestricted @${username}`
    );
  };

  const handleRemove = async (): Promise<void> => {
    if (viewTweet)
      if (parentId) {
        const parentSnapshot = await getDoc(doc(tweetsCollection, parentId));
        if (parentSnapshot.exists()) {
          await push(`/post/${parentId}`, undefined, { scroll: false });
          delayScroll(200)();
          await sleep(50);
        } else await push('/home');
      } else await push('/home');

    await Promise.all([
      removeTweet(tweetId),
      manageTotalTweets('decrement', ownerId).catch(() => undefined),
      hasImages && manageTotalPhotos('decrement', createdBy).catch(() => undefined),
      parentId && manageReply('decrement', parentId).catch(() => undefined)
    ]);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('villa-local-post-deleted', { detail: { id: tweetId } })
      );
    }

    toast.success(
      `${isInAdminControl ? `@${username}'s` : 'Your'} post was deleted`
    );

    removeCloseModal();
  };

  const handlePin = async (): Promise<void> => {
    await managePinnedTweet(tweetIsPinned ? 'unpin' : 'pin', userId, tweetId);
    toast.success(
      `Your post was ${tweetIsPinned ? 'unpinned' : 'pinned'} to your profile`
    );
    pinCloseModal();
  };

  const handleEditImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const files = e.target.files;
    const data = getImagesData(files, {
      currentFiles: editImages.length,
      allowUploadingVideos: true
    });
    if (!data) {
      toast.error('Please choose up to 4 valid image or video files.');
      return;
    }
    setEditImages((prev) => [...prev, ...data.imagesPreviewData]);
    setEditSelectedFiles((prev) => [...prev, ...data.selectedImagesData]);
  };

  const handleRemoveEditMedia = (id: string): void => {
    setEditImages((prev) => prev.filter((item) => item.id !== id));
    setEditSelectedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveEdit = async (): Promise<void> => {
    const clean = editText.trim();
    if (!clean && editImages.length === 0) {
      toast.error('Post cannot be empty.');
      return;
    }
    setSavingEdit(true);
    try {
      const localIds = new Set(editSelectedFiles.map((f) => f.id));
      const keptExistingOrGifs = editImages.filter((i) => !localIds.has(i.id));
      const uploaded = editSelectedFiles.length
        ? (await uploadImages(userId, editSelectedFiles)) ?? []
        : [];
      const finalImages = [...keptExistingOrGifs, ...uploaded];

      await updateDoc(doc(tweetsCollection, tweetId), {
        text: clean || null,
        images: finalImages.length ? finalImages : null,
        updatedAt: serverTimestamp()
      });
      toast.success('Post updated');
      editCloseModal();
    } catch {
      toast.error('Could not update post. Please try again.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleFollow =
    (closeMenu: () => void, ...args: Parameters<typeof manageFollow>) =>
    async (): Promise<void> => {
      const [type] = args;

      closeMenu();
      await manageFollow(...args);

      toast.success(
        `You ${type === 'follow' ? 'followed' : 'unfollowed'} @${username}`
      );
    };

  const userIsFollowed = following.includes(createdBy);

  const currentPinModalData = useMemo(
    () => pinModalData[+tweetIsPinned],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pinOpen]
  );

  return (
    <>
      <Modal
        modalClassName='max-w-xs bg-main-background w-full p-8 rounded-2xl'
        open={removeOpen}
        closeModal={removeCloseModal}
      >
        <ActionModal
          title='Delete post?'
          description={`This can’t be undone and it will be removed from ${
            isInAdminControl ? `@${username}'s` : 'your'
          } profile, the timeline of any accounts that follow ${
            isInAdminControl ? `@${username}` : 'you'
          }, and from Villa search results.`}
          mainBtnClassName='bg-accent-red hover:bg-accent-red/90 active:bg-accent-red/75 accent-tab
                            focus-visible:bg-accent-red/90'
          mainBtnLabel='Delete'
          focusOnMainBtn
          action={handleRemove}
          closeModal={removeCloseModal}
        />
      </Modal>
      <Modal
        modalClassName='max-w-xs bg-main-background w-full p-8 rounded-2xl'
        open={pinOpen}
        closeModal={pinCloseModal}
      >
        <ActionModal
          {...currentPinModalData}
          mainBtnClassName='bg-light-primary hover:bg-light-primary/90 active:bg-light-primary/80 dark:text-light-primary
                            dark:bg-light-border dark:hover:bg-light-border/90 dark:active:bg-light-border/75'
          focusOnMainBtn
          action={handlePin}
          closeModal={pinCloseModal}
        />
      </Modal>
      <Modal
        modalClassName='max-w-lg bg-main-sidebar-background w-full p-6 rounded-2xl border border-light-border dark:border-dark-border'
        open={editOpen}
        closeModal={editCloseModal}
      >
        <div className='flex flex-col gap-3'>
          <div className='flex items-center gap-2 text-base font-extrabold text-light-primary dark:text-dark-primary'>
            <HeroIcon
              className='h-5 w-5 text-main-accent'
              iconName='PencilSquareIcon'
            />
            Edit post
          </div>
          <textarea
            rows={4}
            maxLength={500}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            placeholder='Update your post...'
            className='w-full rounded-xl border border-light-border bg-main-background p-3 text-sm outline-none focus:border-main-accent dark:border-dark-border'
          />
          {editImages.length > 0 && (
            <div className='grid grid-cols-2 gap-2'>
              {editImages.map((img) => (
                <div
                  key={img.id}
                  className='relative h-36 overflow-hidden rounded-xl border border-light-border dark:border-dark-border'
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    className='h-full w-full object-cover'
                  />
                  <button
                    type='button'
                    aria-label='Remove media'
                    onClick={() => handleRemoveEditMedia(img.id)}
                    className='absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-black'
                  >
                    <HeroIcon className='h-4 w-4' iconName='XMarkIcon' />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className='relative flex items-center justify-between border-t border-light-border pt-3 dark:border-dark-border'>
            <div className='flex items-center gap-1 text-main-accent'>
              <input
                ref={editFileRef}
                type='file'
                accept='image/*,video/*'
                multiple
                onChange={handleEditImageUpload}
                className='hidden'
              />
              <button
                type='button'
                aria-label='Add media'
                onClick={() => editFileRef.current?.click()}
                className='rounded-full p-2 hover:bg-main-accent/10'
              >
                <HeroIcon className='h-5 w-5' iconName='PhotoIcon' />
              </button>
              <div className='relative'>
                <button
                  type='button'
                  aria-label='Add GIF'
                  onClick={() => {
                    setEditShowGif((v) => !v);
                    setEditShowEmoji(false);
                  }}
                  className='flex h-9 w-9 items-center justify-center rounded-full hover:bg-main-accent/10'
                >
                  <span className='rounded border border-current px-1 py-0.5 text-[10px] font-extrabold leading-none'>
                    GIF
                  </span>
                </button>
                {editShowGif && (
                  <GifPicker
                    placement='top'
                    onGifSelect={(url, previewUrl) => {
                      setEditImages((prev) => [
                        ...prev,
                        {
                          id: `gif-${Date.now()}`,
                          src: previewUrl || url,
                          alt: 'GIF',
                          type: 'image/gif'
                        }
                      ]);
                      setEditShowGif(false);
                    }}
                    onClose={() => setEditShowGif(false)}
                  />
                )}
              </div>
              <div className='relative'>
                <button
                  type='button'
                  aria-label='Add emoji'
                  onClick={() => {
                    setEditShowEmoji((v) => !v);
                    setEditShowGif(false);
                  }}
                  className='rounded-full p-2 hover:bg-main-accent/10'
                >
                  <HeroIcon className='h-5 w-5' iconName='FaceSmileIcon' />
                </button>
                {editShowEmoji && (
                  <EmojiPicker
                    placement='top'
                    onEmojiClick={(emoji) =>
                      setEditText((prev) => prev + emoji)
                    }
                    onClose={() => setEditShowEmoji(false)}
                  />
                )}
              </div>
            </div>
            <div className='flex gap-2'>
              <button
                type='button'
                onClick={editCloseModal}
                disabled={savingEdit}
                className='rounded-full border border-light-border px-4 py-1.5 text-xs font-bold dark:border-dark-border'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={savingEdit || (!editText.trim() && editImages.length === 0)}
                onClick={() => void handleSaveEdit()}
                className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white hover:brightness-95 disabled:opacity-50'
              >
                {savingEdit ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      </Modal>
      <Modal
        modalClassName='max-w-sm bg-main-sidebar-background w-full p-6 rounded-2xl border border-light-border dark:border-dark-border'
        open={reportOpen}
        closeModal={reportCloseModal}
      >
        <div className='flex flex-col gap-3'>
          <div className='flex items-center gap-2 text-base font-extrabold text-light-primary dark:text-dark-primary'>
            <HeroIcon
              className='h-5 w-5 text-accent-red'
              iconName='ShieldExclamationIcon'
            />
            Report @{username}
          </div>
          <p className='text-xs text-light-secondary dark:text-dark-secondary'>
            Help keep Villa Social safe. This post will be hidden for you
            immediately and sent to Trust &amp; Safety.
          </p>
          <div className='flex max-h-60 flex-col gap-1.5 overflow-y-auto pr-1'>
            {(
              [
                'Scam / Fake Crowdfunding',
                'Mass-Mention Spam',
                'Impersonation',
                'Harassment or Abuse',
                'Hate Speech or Discrimination',
                'Misinformation or Harmful Advice',
                'Non-Consensual or Explicit Content',
                'Self-Harm or Suicide',
                'Copyright / IP Infringement',
                'Other'
              ] as ReportReason[]
            ).map((reason) => (
              <button
                key={reason}
                type='button'
                onClick={() => setReportReason(reason)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${
                  reportReason === reason
                    ? 'border-main-accent bg-main-accent/10 text-main-accent'
                    : 'border-light-border dark:border-dark-border'
                }`}
              >
                {reason}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder='Optional details...'
            className='rounded-xl border border-light-border bg-main-background p-2.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
          />
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              onClick={reportCloseModal}
              className='rounded-full border border-light-border px-4 py-1.5 text-xs font-bold dark:border-dark-border'
            >
              Cancel
            </button>
            <button
              type='button'
              onClick={() => void handleSubmitReport()}
              className='rounded-full bg-accent-red px-4 py-1.5 text-xs font-bold text-white'
            >
              Submit Report
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        modalClassName='max-w-sm bg-main-sidebar-background w-full p-6 rounded-2xl border border-light-border dark:border-dark-border'
        open={feedOpen}
        closeModal={feedCloseModal}
      >
        <div className='flex flex-col gap-3'>
          <div className='flex items-center justify-between'>
            <span className='text-base font-extrabold text-light-primary dark:text-dark-primary'>
              Add to feed
            </span>
            <button
              type='button'
              onClick={feedCloseModal}
              className='text-xs font-bold text-light-secondary hover:text-light-primary'
            >
              Done
            </button>
          </div>
          <div className='flex flex-col gap-1.5'>
            {customFeeds.map((f) => {
              const inFeed = f.postIds.includes(tweetId);
              return (
                <button
                  key={f.id}
                  type='button'
                  onClick={() => {
                    const { feeds, added } = togglePostInCustomFeed(
                      f.id,
                      tweetId
                    );
                    setCustomFeeds(feeds);
                    toast.success(
                      added ? `Added to ${f.name}` : `Removed from ${f.name}`
                    );
                  }}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    inFeed
                      ? 'border-main-accent bg-main-accent/10 text-main-accent'
                      : 'border-light-border dark:border-dark-border'
                  }`}
                >
                  <span>{f.name}</span>
                  <span>{inFeed ? '✓ Added' : '+ Add'}</span>
                </button>
              );
            })}
          </div>
          <div className='flex gap-2 border-t border-light-border pt-3 dark:border-dark-border'>
            <input
              type='text'
              value={newFeedName}
              onChange={(e) => setNewFeedName(e.target.value)}
              placeholder='New custom feed name...'
              className='min-w-0 flex-1 rounded-xl border border-light-border bg-main-background px-3 py-1.5 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
            <button
              type='button'
              onClick={() => {
                if (!newFeedName.trim()) return;
                const next = createCustomFeed(newFeedName, tweetId);
                setCustomFeeds(next);
                setNewFeedName('');
                toast.success('Created custom feed & added post');
              }}
              className='rounded-xl bg-main-accent px-3 py-1.5 text-xs font-bold text-white'
            >
              Create
            </button>
          </div>
        </div>
      </Modal>
      <Popover>
        {({ open, close }): JSX.Element => (
          <>
            <Popover.Button
              as={Button}
              aria-label='Post options'
              className={cn(
                `main-tab group group absolute top-2 right-2 p-2 
                 hover:bg-main-accent/10 focus-visible:bg-main-accent/10
                 focus-visible:!ring-main-accent/80 active:bg-main-accent/20`,
                open && 'bg-main-accent/10 [&>div>svg]:text-main-accent'
              )}
            >
              <div className='group relative'>
                <HeroIcon
                  className='h-5 w-5 text-light-secondary group-hover:text-main-accent
                             group-focus-visible:text-main-accent dark:text-dark-secondary/80'
                  iconName='EllipsisHorizontalIcon'
                />
                {!open && <ToolTip tip='More' />}
              </div>
            </Popover.Button>
            <AnimatePresence>
              {open && (
                <Popover.Panel
                  className='menu-container group absolute top-[50px] right-2 z-50 min-w-[220px] max-h-[340px] overflow-y-auto py-1.5 whitespace-nowrap text-sm text-light-primary 
                             dark:text-dark-primary'
                  as={motion.div}
                  {...variants}
                  static
                >
                  {isOwner && (
                    <Popover.Button
                      className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                      as={Button}
                      onClick={preventBubbling(() => {
                        setEditText(tweetText);
                        setEditImages(tweetImages ?? []);
                        setEditSelectedFiles([]);
                        setEditShowGif(false);
                        setEditShowEmoji(false);
                        close();
                        editOpenModal();
                      })}
                    >
                      <span>Edit post</span>
                      <HeroIcon className='h-4 w-4 text-main-accent' iconName='PencilSquareIcon' />
                    </Popover.Button>
                  )}
                  {isOwner && (
                    <Popover.Button
                      className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                      as={Button}
                      onClick={preventBubbling(pinOpenModal)}
                    >
                      {tweetIsPinned ? (
                        <>
                          <span>Unpin from profile</span>
                          <CustomIcon iconName='PinOffIcon' />
                        </>
                      ) : (
                        <>
                          <span>Pin to your profile</span>
                          <CustomIcon iconName='PinIcon' />
                        </>
                      )}
                    </Popover.Button>
                  )}
                  {(isAdmin || isOwner) && (
                    <Popover.Button
                      className='accent-tab flex w-full items-center justify-between gap-4 border-b border-light-border/70 px-4 py-2.5 text-accent-red hover:bg-main-sidebar-background dark:border-dark-border/70'
                      as={Button}
                      onClick={preventBubbling(removeOpenModal)}
                    >
                      <span>Delete</span>
                      <HeroIcon className='h-4 w-4' iconName='TrashIcon' />
                    </Popover.Button>
                  )}
                  <Popover.Button
                    className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                    as={Button}
                    onClick={preventBubbling(handleCopyLink(close))}
                  >
                    <span>Copy link</span>
                    <HeroIcon className='h-4 w-4 text-light-secondary' iconName='LinkIcon' />
                  </Popover.Button>
                  <Popover.Button
                    className='accent-tab flex w-full items-center justify-between gap-4 border-b border-light-border/70 px-4 py-2.5 hover:bg-main-sidebar-background dark:border-dark-border/70'
                    as={Button}
                    onClick={preventBubbling(handleCopyEmbed(close))}
                  >
                    <span>Get embed code</span>
                    <HeroIcon className='h-4 w-4 text-light-secondary' iconName='CodeBracketIcon' />
                  </Popover.Button>
                  <Popover.Button
                    className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                    as={Button}
                    onClick={preventBubbling(handleSavePost(close))}
                  >
                    <span>{isSavedLocal ? 'Saved ✓' : 'Save'}</span>
                    <HeroIcon className='h-4 w-4 text-light-secondary' iconName='BookmarkIcon' />
                  </Popover.Button>
                  <Popover.Button
                    className='accent-tab flex w-full items-center justify-between gap-4 border-b border-light-border/70 px-4 py-2.5 hover:bg-main-sidebar-background dark:border-dark-border/70'
                    as={Button}
                    onClick={preventBubbling(handleAddToFeed(close))}
                  >
                    <span>Add to feed</span>
                    <HeroIcon className='h-4 w-4 text-light-secondary' iconName='ChevronRightIcon' />
                  </Popover.Button>
                  {!isOwner && (
                    <>
                      <Popover.Button
                        className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleNotInterested(close))}
                      >
                        <span>Not interested</span>
                        <HeroIcon className='h-4 w-4 text-light-secondary' iconName='EyeSlashIcon' />
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleNotifyMe(close))}
                      >
                        <span>{isNotified ? 'Notifications on ✓' : 'Notify me'}</span>
                        <HeroIcon className='h-4 w-4 text-light-secondary' iconName='BellIcon' />
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleMuteUser(close))}
                      >
                        <span>Mute</span>
                        <HeroIcon className='h-4 w-4 text-light-secondary' iconName='SpeakerXMarkIcon' />
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleRestrictUser(close))}
                      >
                        <span>{isRestricted ? 'Restricted ✓' : 'Restrict'}</span>
                        <HeroIcon className='h-4 w-4 text-light-secondary' iconName='ShieldExclamationIcon' />
                      </Popover.Button>
                      {userIsFollowed ? (
                        <Popover.Button
                          className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                          as={Button}
                          onClick={preventBubbling(
                            handleFollow(close, 'unfollow', userId, createdBy)
                          )}
                        >
                          <span>Disconnect</span>
                          <HeroIcon className='h-4 w-4 text-light-secondary' iconName='UserMinusIcon' />
                        </Popover.Button>
                      ) : (
                        <Popover.Button
                          className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 hover:bg-main-sidebar-background'
                          as={Button}
                          onClick={preventBubbling(
                            handleFollow(close, 'follow', userId, createdBy)
                          )}
                        >
                          <span>Connect</span>
                          <HeroIcon className='h-4 w-4 text-light-secondary' iconName='UserPlusIcon' />
                        </Popover.Button>
                      )}
                      <Popover.Button
                        className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 text-accent-red hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(() => {
                          close();
                          reportOpenModal();
                        })}
                      >
                        <span>Report</span>
                        <HeroIcon className='h-4 w-4' iconName='FlagIcon' />
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center justify-between gap-4 px-4 py-2.5 text-accent-red hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleBlockUser(close))}
                      >
                        <span>Block @{username}</span>
                        <HeroIcon className='h-4 w-4' iconName='NoSymbolIcon' />
                      </Popover.Button>
                    </>
                  )}
                </Popover.Panel>
              )}
            </AnimatePresence>
          </>
        )}
      </Popover>
    </>
  );
}
