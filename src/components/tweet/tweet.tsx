import { forwardRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import { useModal } from '@lib/hooks/useModal';
import { delayScroll } from '@lib/utils';
import { analyzePostSafety } from '@lib/safety/scam-detector';
import {
  canViewerSeePost,
  classifyAgeSafety,
  loadAgeSafetyState
} from '@lib/safety/age-safety';
import { Modal } from '@components/modal/modal';
import { TweetReplyModal } from '@components/modal/tweet-reply-modal';
import { ImagePreview } from '@components/input/image-preview';
import { UserAvatar } from '@components/user/user-avatar';
import { HeroIcon } from '@components/ui/hero-icon';
import { UserTooltip } from '@components/user/user-tooltip';
import { UserName } from '@components/user/user-name';
import { UserUsername } from '@components/user/user-username';
import { TweetActions } from './tweet-actions';
import { TweetStatus } from './tweet-status';
import { TweetStats } from './tweet-stats';
import { TweetDate } from './tweet-date';
import type { Variants } from 'framer-motion';
import type { Tweet as TweetType } from '@lib/types/tweet';
import type { User } from '@lib/types/user';

export type TweetProps = TweetType & {
  user: User;
  modal?: boolean;
  pinned?: boolean;
  profile?: User | null;
  parentTweet?: boolean;
  algorithmReason?: string;
};

export const variants: Variants = {
  initial: { opacity: 0, y: 4 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: 'easeOut' }
  },
  exit: { opacity: 0, transition: { duration: 0.15 } }
};

export const Tweet = forwardRef<HTMLElement, TweetProps>(function Tweet(
  tweet,
  ref
): JSX.Element {
  const {
    id: tweetId,
    text,
    modal,
    images,
    attachments,
    contentRating,
    parent,
    pinned,
    profile,
    userLikes,
    createdBy,
    createdAt,
    parentTweet,
    userReplies,
    userRetweets,
    user: tweetUserData,
    algorithmReason
  } = tweet;

  const { id: ownerId, name, username, verified, photoURL } = tweetUserData;

  const { user } = useAuth();

  const { open, openModal, closeModal } = useModal();
  const [revealShielded, setRevealShielded] = useState(false);

  const safety = analyzePostSafety({ text, attachments }, tweetUserData);
  const ageState = loadAgeSafetyState();
  const ageClass = classifyAgeSafety(
    { text, attachments, contentRating },
    tweetUserData
  );
  const ageDecision = canViewerSeePost(
    ageClass.rating,
    ageState.ageGroup,
    ageState.hideSensitiveForAdults
  );

  if (ageDecision === 'block' && user?.id !== createdBy) {
    return <></>;
  }

  const isAgeShielded = ageDecision === 'shield' && !revealShielded && !modal;
  const isShielded =
    (safety.level === 'high_risk' || isAgeShielded) &&
    !revealShielded &&
    !modal;

  const tweetLink = `/tweet/${tweetId}`;

  const userId = user?.id as string;

  const isOwner = userId === createdBy;

  const { id: parentId, username: parentUsername = username } = parent ?? {};

  const {
    id: profileId,
    name: profileName,
    username: profileUsername
  } = profile ?? {};

  const reply = !!parent;
  const tweetIsRetweeted = userRetweets.includes(profileId ?? '');

  return (
    <motion.article
      ref={ref}
      {...(!modal ? { ...variants, layout: 'position' } : {})}
      animate={{
        ...variants.animate,
        ...(parentTweet && { transition: { duration: 0.2 } })
      }}
    >
      <Modal
        className='flex items-start justify-center'
        modalClassName='bg-main-background rounded-2xl max-w-xl w-full my-8 overflow-hidden'
        open={open}
        closeModal={closeModal}
      >
        <TweetReplyModal tweet={tweet} closeModal={closeModal} />
      </Modal>
      <Link href={tweetLink} scroll={!reply}>
        <a
          className={cn(
            `accent-tab relative flex flex-col gap-y-3 outline-none
             px-4 py-4 transition-all duration-200
             hover:bg-main-accent/[0.04] dark:hover:bg-main-accent/[0.04]`,
            parentTweet
              ? 'mt-0.5 pt-2.5 pb-0'
              : 'border-b border-light-border dark:border-dark-border'
          )}
          draggable={false}
          onClick={delayScroll(200)}
        >
          <div className='grid grid-cols-[auto,1fr] gap-x-3 gap-y-1'>
            {algorithmReason && !modal && (
              <div className='col-span-2 mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-light-secondary dark:text-dark-secondary'>
                <span className='inline-block h-1.5 w-1.5 rounded-full bg-main-accent' />
                <span>{algorithmReason}</span>
              </div>
            )}
            <AnimatePresence initial={false}>
              {modal ? null : pinned ? (
                <TweetStatus type='pin'>
                  <p className='text-sm font-bold'>Pinned Post</p>
                </TweetStatus>
              ) : (
                tweetIsRetweeted && (
                  <TweetStatus type='tweet'>
                    <Link href={profileUsername as string}>
                      <a className='custom-underline truncate text-sm font-bold'>
                        {userId === profileId ? 'You' : profileName} Reposted
                      </a>
                    </Link>
                  </TweetStatus>
                )
              )}
            </AnimatePresence>
            <div className='flex flex-col items-center gap-2'>
              <UserTooltip avatar modal={modal} {...tweetUserData}>
                {/* shape='square' = rounded-lg avatar, distinct from Twitter's circle */}
                <UserAvatar
                  src={photoURL}
                  alt={name}
                  username={username}
                  noLink
                  shape='square'
                />
              </UserTooltip>
              {parentTweet && (
                <i className='hover-animation h-full w-0.5 bg-light-line-reply/60 dark:bg-dark-line-reply/60 rounded-full' />
              )}
            </div>
            <div className='flex min-w-0 flex-col'>
              <div className='flex justify-between gap-2 text-light-secondary dark:text-dark-secondary'>
                <div className='flex gap-1 truncate xs:overflow-visible xs:whitespace-normal'>
                  <UserTooltip modal={modal} {...tweetUserData}>
                    <UserName
                      name={name}
                      username={username}
                      verified={verified}
                      className='text-light-primary dark:text-dark-primary'
                    />
                  </UserTooltip>
                  <UserTooltip modal={modal} {...tweetUserData}>
                    <UserUsername username={username} />
                  </UserTooltip>
                  <TweetDate tweetLink={tweetLink} createdAt={createdAt} />
                </div>
                <div className='px-4'>
                  {!modal && (
                    <TweetActions
                      isOwner={isOwner}
                      ownerId={ownerId}
                      tweetId={tweetId}
                      parentId={parentId}
                      username={username}
                      tweetText={text ?? ''}
                      autoSignals={safety.signals}
                      hasImages={!!images}
                      createdBy={createdBy}
                    />
                  )}
                </div>
              </div>
              {isShielded ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className='my-2 flex flex-col gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300'>
                      <HeroIcon
                        className='h-4 w-4 shrink-0'
                        iconName='ShieldExclamationIcon'
                      />
                      <span>
                        {isAgeShielded
                          ? 'Hidden: 18+ / Explicit Content'
                          : 'Hidden: Potential Scam or Mass-Mention Spam'}
                      </span>
                    </div>
                    <button
                      type='button'
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setRevealShielded(true);
                      }}
                      className='shrink-0 rounded-full border border-amber-600/40 px-3 py-1 font-bold text-amber-800 hover:bg-amber-500/15 dark:text-amber-200'
                    >
                      Show anyway
                    </button>
                  </div>
                  <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                    Flagged signals:{' '}
                    {[...safety.signals, ...ageClass.reasons].join(' · ')}
                  </p>
                </div>
              ) : (
                <>
                  {safety.level !== 'safe' && !modal && (
                    <div className='my-1 flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200'>
                      <HeroIcon
                        className='h-4 w-4 shrink-0'
                        iconName='ExclamationTriangleIcon'
                      />
                      <span>
                        Safety notice: {safety.signals.join(' · ')}. Verify
                        independently before clicking external payment links.
                      </span>
                    </div>
                  )}
                  {(reply || modal) && (
                    <p
                      className={cn(
                        'text-light-secondary dark:text-dark-secondary',
                        modal && 'order-1 my-2'
                      )}
                    >
                      Replying to{' '}
                      <Link href={`/user/${parentUsername}`}>
                        <a className='custom-underline text-main-accent'>
                          @{parentUsername}
                        </a>
                      </Link>
                    </p>
                  )}
                  {text && (
                    <p className='whitespace-pre-line break-words text-[1rem] leading-[1.55] text-light-primary dark:text-dark-primary'>
                      {text}
                    </p>
                  )}
                </>
              )}
              <div className='mt-1 flex flex-col gap-2'>
                {images && (
                  <ImagePreview
                    tweet
                    imagesPreview={images}
                    previewCount={images.length}
                  />
                )}
                {attachments && attachments.length > 0 && (
                  <div className='flex flex-col gap-2'>
                    {attachments.map((f) => {
                      const isAudio =
                        f.type.startsWith('audio/') ||
                        /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(f.name);
                      if (isAudio) {
                        return (
                          <div
                            key={f.id}
                            onClick={(e) => e.stopPropagation()}
                            className='flex flex-col gap-2 rounded-2xl border border-light-border bg-main-background/80 p-3 dark:border-dark-border'
                          >
                            <div className='flex items-center justify-between gap-2 text-xs font-semibold'>
                              <div className='flex min-w-0 items-center gap-2'>
                                <HeroIcon
                                  className='h-4 w-4 shrink-0 text-main-accent'
                                  iconName='MusicalNoteIcon'
                                />
                                <span className='truncate text-light-primary dark:text-dark-primary'>
                                  {f.name}
                                </span>
                                <span className='shrink-0 text-light-secondary dark:text-dark-secondary'>
                                  {Math.max(1, Math.round(f.size / 1024))} KB
                                </span>
                              </div>
                              {f.url && (
                                <a
                                  href={f.url}
                                  download={f.name}
                                  target='_blank'
                                  rel='noreferrer'
                                  className='shrink-0 rounded-full border border-light-border px-2.5 py-0.5 text-[11px] font-bold text-main-accent hover:bg-main-accent/10 dark:border-dark-border'
                                >
                                  Download
                                </a>
                              )}
                            </div>
                            {f.url && (
                              <audio
                                controls
                                preload='metadata'
                                src={f.url}
                                className='h-9 w-full'
                              />
                            )}
                          </div>
                        );
                      }

                      return (
                        <a
                          key={f.id}
                          href={f.url || '#'}
                          download={f.url ? f.name : undefined}
                          target={f.url ? '_blank' : undefined}
                          rel={f.url ? 'noreferrer' : undefined}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!f.url) e.preventDefault();
                          }}
                          className='inline-flex w-fit items-center gap-2 rounded-xl border border-light-border bg-main-background/70 px-3 py-2 text-xs font-semibold transition-colors hover:border-main-accent/50 dark:border-dark-border'
                        >
                          <HeroIcon
                            className='h-4 w-4 text-main-accent'
                            iconName='PaperClipIcon'
                          />
                          <span className='max-w-[220px] truncate'>{f.name}</span>
                          <span className='text-light-secondary dark:text-dark-secondary'>
                            {Math.max(1, Math.round(f.size / 1024))} KB
                          </span>
                        </a>
                      );
                    })}
                  </div>
                )}
                {!modal && (
                  <TweetStats
                    reply={reply}
                    userId={userId}
                    isOwner={isOwner}
                    tweetId={tweetId}
                    userLikes={userLikes}
                    userReplies={userReplies}
                    userRetweets={userRetweets}
                    openModal={!parent ? openModal : undefined}
                  />
                )}
              </div>
            </div>
          </div>
        </a>
      </Link>
    </motion.article>
  );
});
