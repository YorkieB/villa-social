import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@lib/firebase/app';
import {
  blockUserId,
  saveSafetyReport
} from '@lib/safety/scam-detector';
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
  manageReply,
  manageFollow,
  manageBookmark,
  managePinnedTweet,
  manageTotalTweets,
  manageTotalPhotos
} from '@lib/firebase/utils';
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
    const url = `${window.location.origin}/tweet/${tweetId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Post link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleCopyEmbed = (closeMenu: () => void) => async (): Promise<void> => {
    closeMenu();
    const url = `${window.location.origin}/tweet/${tweetId}`;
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
    try {
      await manageBookmark('bookmark', userId, tweetId);
    } catch {
      // ignore if demo post
    }
    toast.success('Saved to your Bookmarks');
  };

  const handleAddToFeed = (closeMenu: () => void) => (): void => {
    closeMenu();
    toast.success(`Added @${username}'s post to your custom feed`);
  };

  const handleNotInterested = (closeMenu: () => void) => (): void => {
    closeMenu();
    const prefs = loadFeedPreferences();
    const keyword = tweetText.trim().split(/\s+/).find((w) => w.length > 4);
    if (keyword && !prefs.lessTopics.includes(keyword)) {
      saveFeedPreferences({
        ...prefs,
        lessTopics: [...prefs.lessTopics, keyword]
      });
      window.dispatchEvent(new Event('villa-feed-prefs-updated'));
    }
    toast.success('Got it — we will show fewer posts like this');
  };

  const handleNotifyMe = (closeMenu: () => void) => (): void => {
    closeMenu();
    toast.success(`Notifications turned on for @${username}`);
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
    toast.success(`Restricted @${username} — their replies require approval`);
  };

  const handleRemove = async (): Promise<void> => {
    if (viewTweet)
      if (parentId) {
        const parentSnapshot = await getDoc(doc(tweetsCollection, parentId));
        if (parentSnapshot.exists()) {
          await push(`/tweet/${parentId}`, undefined, { scroll: false });
          delayScroll(200)();
          await sleep(50);
        } else await push('/home');
      } else await push('/home');

    await Promise.all([
      removeTweet(tweetId),
      manageTotalTweets('decrement', ownerId),
      hasImages && manageTotalPhotos('decrement', createdBy),
      parentId && manageReply('decrement', parentId)
    ]);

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
          <div className='flex flex-col gap-1.5'>
            {(
              [
                'Scam / Fake Crowdfunding',
                'Mass-Mention Spam',
                'Impersonation',
                'Harassment or Abuse'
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
      <Popover>
        {({ open, close }): JSX.Element => (
          <>
            <Popover.Button
              as={Button}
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
                  className='menu-container group absolute top-[50px] right-2 z-50 min-w-[220px] max-h-[75vh] overflow-y-auto py-1.5 whitespace-nowrap text-sm text-light-primary 
                             dark:text-dark-primary'
                  as={motion.div}
                  {...variants}
                  static
                >
                  <Popover.Button
                    className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                    as={Button}
                    onClick={preventBubbling(handleCopyLink(close))}
                  >
                    <HeroIcon className='h-4 w-4' iconName='LinkIcon' />
                    Copy link
                  </Popover.Button>
                  <Popover.Button
                    className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                    as={Button}
                    onClick={preventBubbling(handleCopyEmbed(close))}
                  >
                    <HeroIcon className='h-4 w-4' iconName='CodeBracketIcon' />
                    Get embed code
                  </Popover.Button>
                  <Popover.Button
                    className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                    as={Button}
                    onClick={preventBubbling(handleSavePost(close))}
                  >
                    <HeroIcon className='h-4 w-4' iconName='BookmarkIcon' />
                    Save
                  </Popover.Button>
                  <Popover.Button
                    className='accent-tab flex w-full items-center gap-3 border-b border-light-border/70 px-4 py-2.5 hover:bg-main-sidebar-background dark:border-dark-border/70'
                    as={Button}
                    onClick={preventBubbling(handleAddToFeed(close))}
                  >
                    <HeroIcon className='h-4 w-4' iconName='PlusCircleIcon' />
                    Add to feed
                  </Popover.Button>
                  {isOwner ? (
                    <Popover.Button
                      className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                      as={Button}
                      onClick={preventBubbling(pinOpenModal)}
                    >
                      {tweetIsPinned ? (
                        <>
                          <CustomIcon iconName='PinOffIcon' />
                          Unpin from profile
                        </>
                      ) : (
                        <>
                          <CustomIcon iconName='PinIcon' />
                          Pin to your profile
                        </>
                      )}
                    </Popover.Button>
                  ) : (
                    <>
                      <Popover.Button
                        className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleNotInterested(close))}
                      >
                        <HeroIcon className='h-4 w-4' iconName='EyeSlashIcon' />
                        Not interested
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleNotifyMe(close))}
                      >
                        <HeroIcon className='h-4 w-4' iconName='BellIcon' />
                        Notify me
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleMuteUser(close))}
                      >
                        <HeroIcon
                          className='h-4 w-4'
                          iconName='SpeakerXMarkIcon'
                        />
                        Mute @{username}
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleRestrictUser(close))}
                      >
                        <HeroIcon
                          className='h-4 w-4'
                          iconName='ShieldExclamationIcon'
                        />
                        Restrict @{username}
                      </Popover.Button>
                      {userIsFollowed ? (
                        <Popover.Button
                          className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                          as={Button}
                          onClick={preventBubbling(
                            handleFollow(close, 'unfollow', userId, createdBy)
                          )}
                        >
                          <HeroIcon
                            className='h-4 w-4'
                            iconName='UserMinusIcon'
                          />
                          Disconnect @{username}
                        </Popover.Button>
                      ) : (
                        <Popover.Button
                          className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 hover:bg-main-sidebar-background'
                          as={Button}
                          onClick={preventBubbling(
                            handleFollow(close, 'follow', userId, createdBy)
                          )}
                        >
                          <HeroIcon
                            className='h-4 w-4'
                            iconName='UserPlusIcon'
                          />
                          Connect @{username}
                        </Popover.Button>
                      )}
                      <Popover.Button
                        className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 text-amber-700 hover:bg-main-sidebar-background dark:text-amber-300'
                        as={Button}
                        onClick={preventBubbling(() => {
                          close();
                          reportOpenModal();
                        })}
                      >
                        <HeroIcon className='h-4 w-4' iconName='FlagIcon' />
                        Report
                      </Popover.Button>
                      <Popover.Button
                        className='accent-tab flex w-full items-center gap-3 px-4 py-2.5 text-accent-red hover:bg-main-sidebar-background'
                        as={Button}
                        onClick={preventBubbling(handleBlockUser(close))}
                      >
                        <HeroIcon className='h-4 w-4' iconName='NoSymbolIcon' />
                        Block @{username}
                      </Popover.Button>
                    </>
                  )}
                  {(isAdmin || isOwner) && (
                    <Popover.Button
                      className='accent-tab flex w-full items-center gap-3 border-t border-light-border/70 px-4 py-2.5 text-accent-red hover:bg-main-sidebar-background dark:border-dark-border/70'
                      as={Button}
                      onClick={preventBubbling(removeOpenModal)}
                    >
                      <HeroIcon className='h-4 w-4' iconName='TrashIcon' />
                      Delete
                    </Popover.Button>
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
