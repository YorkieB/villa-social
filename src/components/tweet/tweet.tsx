import { forwardRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AnimatePresence, motion } from 'framer-motion';
import { doc } from 'firebase/firestore';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import { useModal } from '@lib/hooks/useModal';
import { useDocument } from '@lib/hooks/useDocument';
import { tweetsCollection } from '@lib/firebase/collections';
import { delayScroll } from '@lib/utils';
import { formatDate } from '@lib/date';
import { analyzePostSafety } from '@lib/safety/scam-detector';
import {
  canViewerSeePost,
  classifyAgeSafety,
  loadAgeSafetyState
} from '@lib/safety/age-safety';
import { Modal } from '@components/modal/modal';
import { TweetReplyModal } from '@components/modal/tweet-reply-modal';
import { Input } from '@components/input/input';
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
import { RichPostText } from './rich-post-text';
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
    poll,
    article,
    location,
    quotedTweetId,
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
  const router = useRouter();

  const { open, openModal, closeModal } = useModal();
  const {
    open: quoteOpen,
    openModal: openQuoteModal,
    closeModal: closeQuoteModal
  } = useModal();
  const [revealShielded, setRevealShielded] = useState(false);
  const [selectedPollIdx, setSelectedPollIdx] = useState<number | null>(null);

  const { data: quotedPost } = useDocument(
    doc(tweetsCollection, quotedTweetId || 'null'),
    {
      includeUser: true,
      allowNull: true,
      disabled: !quotedTweetId || modal
    }
  );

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

  const tweetLink = `/post/${tweetId}`;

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
        modalClassName='bg-main-background rounded-2xl max-w-xl w-full my-8'
        open={open}
        closeModal={closeModal}
      >
        <TweetReplyModal tweet={tweet} closeModal={closeModal} />
      </Modal>
      <Modal
        className='flex items-start justify-center'
        modalClassName='bg-main-sidebar-background rounded-2xl max-w-xl w-full my-8 overflow-visible border border-light-border dark:border-dark-border'
        open={quoteOpen}
        closeModal={closeQuoteModal}
      >
        <Input modal quotedTweet={tweet} closeModal={closeQuoteModal} />
      </Modal>
      <div
        className={cn(
          `accent-tab relative flex cursor-pointer flex-col gap-y-3 outline-none
           px-4 py-4 transition-all duration-200
           hover:bg-main-accent/[0.04] dark:hover:bg-main-accent/[0.04]`,
          parentTweet
            ? 'mt-0.5 pt-2.5 pb-0'
            : 'border-b border-light-border dark:border-dark-border'
        )}
        onClick={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.closest('a, button, input, textarea, [role="button"], [role="dialog"]')) {
            return;
          }
          if (typeof window !== 'undefined' && window.getSelection()?.toString()) {
            return;
          }
          delayScroll(200)();
          void router.push(tweetLink, undefined, { scroll: !reply });
        }}
      >
          <div className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1'>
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
                  shape='square'
                />
              </UserTooltip>
              {parentTweet && (
                <i className='hover-animation h-full w-0.5 bg-light-line-reply/60 dark:bg-dark-line-reply/60 rounded-full' />
              )}
            </div>
            <div className='flex min-w-0 flex-col'>
              <div className='flex items-center justify-between gap-2 text-light-secondary dark:text-dark-secondary'>
                <div className='flex min-w-0 flex-1 items-center gap-1'>
                  <div className='min-w-0 shrink overflow-hidden xs:overflow-visible'>
                    <UserTooltip modal={modal} {...tweetUserData}>
                      <UserName
                        name={name}
                        username={username}
                        verified={verified}
                        className='text-light-primary dark:text-dark-primary'
                      />
                    </UserTooltip>
                  </div>
                  <div className='min-w-0 shrink overflow-hidden xs:overflow-visible'>
                    <UserTooltip modal={modal} {...tweetUserData}>
                      <UserUsername username={username} />
                    </UserTooltip>
                  </div>
                  <TweetDate tweetLink={tweetLink} createdAt={createdAt} />
                </div>
                <div className='shrink-0 pl-1 xs:px-4'>
                  {!modal && (
                    <TweetActions
                      isOwner={isOwner}
                      ownerId={ownerId}
                      tweetId={tweetId}
                      parentId={parentId}
                      username={username}
                      tweetText={text ?? ''}
                      tweetImages={images ?? null}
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
                          : safety.signals.some((s) => /self-harm|crisis/i.test(s))
                            ? 'Sensitive Content: Crisis / Self-Harm'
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
                        {safety.signals.some((s) => /self-harm|crisis/i.test(s))
                          ? 'Support available: Free, confidential help 24/7 — UK Samaritans 116 123 · NHS 111 · US 988.'
                          : safety.signals.some((s) =>
                                /payment|scam|solicitation|shortened link|phishing/i.test(s)
                              )
                            ? `Safety notice: ${safety.signals.join(' · ')}. Verify independently before clicking external payment links.`
                            : `Safety notice: ${safety.signals.join(' · ')}.`}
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
                  {text && <RichPostText text={text} />}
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
                {poll && poll.options.length >= 2 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className='my-2 flex flex-col gap-2 rounded-2xl border border-light-border bg-main-background/60 p-3 dark:border-dark-border'
                  >
                    {poll.options.map((opt, idx) => {
                      const isPicked = selectedPollIdx === idx;
                      const pct =
                        selectedPollIdx === null ? 0 : isPicked ? 100 : 0;
                      return (
                        <button
                          key={`${tweetId}-poll-${idx}`}
                          type='button'
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedPollIdx(idx);
                          }}
                          className={`relative flex items-center justify-between overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                            isPicked
                              ? 'border-main-accent text-main-accent'
                              : 'border-light-border hover:border-main-accent/50 dark:border-dark-border'
                          }`}
                        >
                          {selectedPollIdx !== null && (
                            <span
                              className='absolute inset-y-0 left-0 bg-main-accent/15 transition-all'
                              style={{ width: `${pct}%` }}
                            />
                          )}
                          <span className='relative z-10'>
                            {isPicked ? `✓ ${opt}` : opt}
                          </span>
                          {selectedPollIdx !== null && (
                            <span className='relative z-10 text-[11px] text-light-secondary dark:text-dark-secondary'>
                              {pct}%
                            </span>
                          )}
                        </button>
                      );
                    })}
                    <span className='text-[11px] text-light-secondary dark:text-dark-secondary'>
                      {selectedPollIdx !== null ? '1 vote · ' : ''}
                      {poll.durationHours >= 24
                        ? `${Math.round(poll.durationHours / 24)}d poll`
                        : `${poll.durationHours}h poll`}
                    </span>
                  </div>
                )}
                {article && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      void router.push(`/articles?id=${article.id}`);
                    }}
                    className='my-2 cursor-pointer overflow-hidden rounded-2xl border border-light-border bg-main-background/70 transition hover:border-main-accent dark:border-dark-border'
                  >
                    {article.coverImage && (
                      <img
                        src={article.coverImage}
                        alt={article.title}
                        className='max-h-48 w-full object-cover'
                      />
                    )}
                    <div className='p-3.5'>
                      <div className='flex flex-wrap items-center gap-2 text-[11px]'>
                        <span className='rounded-full bg-main-accent/15 px-2.5 py-0.5 font-bold text-main-accent'>
                          Article · {article.tag}
                        </span>
                        <span className='text-light-secondary dark:text-dark-secondary'>
                          {article.readTimeMinutes} min read
                        </span>
                      </div>
                      <h3 className='mt-1.5 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                        {article.title}
                      </h3>
                      {article.subtitle && (
                        <p className='mt-1 line-clamp-2 text-xs text-light-secondary dark:text-dark-secondary'>
                          {article.subtitle}
                        </p>
                      )}
                      <span className='mt-2 inline-block text-xs font-bold text-main-accent'>
                        Read article →
                      </span>
                    </div>
                  </div>
                )}
                {location && (
                  <div className='my-1 inline-flex w-fit items-center gap-1 text-xs font-semibold text-main-accent'>
                    <HeroIcon className='h-3.5 w-3.5' iconName='MapPinIcon' />
                    <span>{location}</span>
                  </div>
                )}
                {quotedPost && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      void router.push(`/post/${quotedPost.id}`);
                    }}
                    className='my-2 cursor-pointer rounded-2xl border border-light-border bg-main-background/60 p-3 text-xs transition hover:border-main-accent/50 dark:border-dark-border'
                  >
                    <div className='flex items-center gap-1.5 font-bold'>
                      <span>{quotedPost.user.name}</span>
                      <span className='font-normal text-light-secondary dark:text-dark-secondary'>
                        @{quotedPost.user.username}
                      </span>
                      <span className='font-normal text-light-secondary dark:text-dark-secondary'>
                        · {formatDate(quotedPost.createdAt, 'tweet')}
                      </span>
                    </div>
                    {quotedPost.text && (
                      <p className='mt-1 whitespace-pre-line text-light-primary dark:text-dark-primary'>
                        {quotedPost.text}
                      </p>
                    )}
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
                    openModal={openModal}
                    openQuoteModal={openQuoteModal}
                  />
                )}
              </div>
            </div>
          </div>
      </div>
    </motion.article>
  );
});
