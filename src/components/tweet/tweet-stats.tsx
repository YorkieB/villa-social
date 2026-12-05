/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect, useMemo } from 'react';
import { Popover } from '@headlessui/react';
import { toast } from 'react-hot-toast';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import { manageRetweet, manageLike, manageBookmark } from '@lib/firebase/utils';
import { preventBubbling } from '@lib/utils';
import { ViewTweetStats } from '@components/view/view-tweet-stats';
import { HeroIcon } from '@components/ui/hero-icon';
import { ToolTip } from '@components/ui/tooltip';
import { NumberStats } from './number-stats';
import { TweetOption } from './tweet-option';
import { TweetShare } from './tweet-share';
import type { Tweet } from '@lib/types/tweet';

type TweetStatsProps = Pick<
  Tweet,
  'userLikes' | 'userRetweets' | 'userReplies'
> & {
  reply?: boolean;
  userId: string;
  isOwner: boolean;
  tweetId: string;
  viewTweet?: boolean;
  openModal?: () => void;
  openQuoteModal?: () => void;
};

export function TweetStats({
  reply,
  userId,
  isOwner,
  tweetId,
  userLikes,
  viewTweet,
  userRetweets,
  userReplies: totalReplies,
  openModal,
  openQuoteModal
}: TweetStatsProps): JSX.Element {
  const [localLikes, setLocalLikes] = useState<string[]>(userLikes);
  const [localRetweets, setLocalRetweets] = useState<string[]>(userRetweets);

  useEffect(() => {
    setLocalLikes(userLikes);
  }, [userLikes]);

  useEffect(() => {
    setLocalRetweets(userRetweets);
  }, [userRetweets]);

  const totalLikes = localLikes.length;
  const totalTweets = localRetweets.length;

  const [{ currentReplies, currentTweets, currentLikes }, setCurrentStats] =
    useState({
      currentReplies: totalReplies,
      currentLikes: totalLikes,
      currentTweets: totalTweets
    });

  useEffect(() => {
    setCurrentStats({
      currentReplies: totalReplies,
      currentLikes: totalLikes,
      currentTweets: totalTweets
    });
  }, [totalReplies, totalLikes, totalTweets]);

  const replyMove = useMemo(
    () => (totalReplies > currentReplies ? -25 : 25),
    [totalReplies]
  );

  const likeMove = useMemo(
    () => (totalLikes > currentLikes ? -25 : 25),
    [totalLikes]
  );

  const tweetMove = useMemo(
    () => (totalTweets > currentTweets ? -25 : 25),
    [totalTweets]
  );

  const { userBookmarks } = useAuth();
  const tweetIsLiked = localLikes.includes(userId);
  const tweetIsRetweeted = localRetweets.includes(userId);
  const tweetIsBookmarked = !!userBookmarks?.some(({ id }) => id === tweetId);

  const handleToggleLike = (): void => {
    const nextType = tweetIsLiked ? 'unlike' : 'like';
    setLocalLikes((prev) =>
      nextType === 'like'
        ? prev.includes(userId)
          ? prev
          : [...prev, userId]
        : prev.filter((id) => id !== userId)
    );
    void manageLike(nextType, userId, tweetId)();
  };

  const handleToggleRetweet = (): void => {
    const nextType = tweetIsRetweeted ? 'unretweet' : 'retweet';
    setLocalRetweets((prev) =>
      nextType === 'retweet'
        ? prev.includes(userId)
          ? prev
          : [...prev, userId]
        : prev.filter((id) => id !== userId)
    );
    void manageRetweet(nextType, userId, tweetId)();
  };

  const handleToggleBookmark = async (): Promise<void> => {
    const nextType = tweetIsBookmarked ? 'unbookmark' : 'bookmark';
    await manageBookmark(nextType, userId, tweetId);
    toast.success(
      nextType === 'bookmark'
        ? 'Post added to your Bookmarks'
        : 'Post removed from your Bookmarks'
    );
  };

  const isStatsVisible = !!(totalReplies || totalTweets || totalLikes);

  return (
    <>
      {viewTweet && (
        <ViewTweetStats
          likeMove={likeMove}
          userLikes={userLikes}
          tweetMove={tweetMove}
          replyMove={replyMove}
          userRetweets={userRetweets}
          currentLikes={currentLikes}
          currentTweets={currentTweets}
          currentReplies={currentReplies}
          isStatsVisible={isStatsVisible}
        />
      )}
      <div
        className={cn(
          'flex w-full min-w-0 items-center gap-0.5 text-light-secondary inner:outline-none dark:text-dark-secondary sm:gap-2',
          viewTweet ? 'justify-around py-2' : 'max-w-md justify-between'
        )}
      >
        <TweetOption
          className='hover:text-main-accent focus-visible:text-main-accent'
          iconClassName='group-hover:border-main-accent/40 group-hover:bg-main-accent/10 group-active:bg-main-accent/20 
                         group-focus-visible:bg-main-accent/10 group-focus-visible:ring-main-accent/80'
          tip='Reply'
          move={replyMove}
          stats={currentReplies}
          iconName='ChatBubbleOvalLeftIcon'
          viewTweet={viewTweet}
          onClick={openModal}
        />
        {openQuoteModal ? (
          <Popover className='relative'>
            {({ open, close }): JSX.Element => (
              <>
                <Popover.Button
                  aria-label={
                    currentTweets
                      ? `${tweetIsRetweeted ? 'Undo Repost' : 'Repost'} (${currentTweets})`
                      : 'Repost'
                  }
                  onClick={(e: React.MouseEvent) => e.stopPropagation()}
                  className={cn(
                    'group flex items-center gap-1.5 p-0 transition-none hover:text-accent-green focus-visible:text-accent-green',
                    tweetIsRetweeted &&
                      'text-accent-green [&>i]:border-accent-green/40 [&>i]:bg-accent-green/10 [&>i>svg]:[stroke-width:2px]'
                  )}
                >
                  <i className='relative flex h-8 w-8 items-center justify-center rounded-full border border-light-border not-italic group-hover:border-accent-green/40 group-hover:bg-accent-green/10 group-focus-visible:bg-accent-green/10 group-focus-visible:ring-2 group-focus-visible:ring-accent-green/80 group-active:bg-accent-green/20 dark:border-dark-border'>
                    <HeroIcon
                      className='h-4 w-4'
                      iconName='ArrowPathRoundedSquareIcon'
                    />
                    {!open && (
                      <ToolTip tip={tweetIsRetweeted ? 'Undo Repost' : 'Repost'} />
                    )}
                  </i>
                  {!viewTweet && (
                    <NumberStats move={tweetMove} stats={currentTweets} />
                  )}
                </Popover.Button>
                {open && (
                  <Popover.Panel
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    className='menu-container absolute left-0 bottom-10 z-50 min-w-[160px] whitespace-nowrap py-1 text-xs font-bold text-light-primary dark:text-dark-primary'
                  >
                    <button
                      type='button'
                      onClick={() => {
                        close();
                        handleToggleRetweet();
                      }}
                      className='flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-main-sidebar-background'
                    >
                      <HeroIcon
                        className='h-4 w-4'
                        iconName='ArrowPathRoundedSquareIcon'
                      />
                      <span>{tweetIsRetweeted ? 'Undo Repost' : 'Repost'}</span>
                    </button>
                    <button
                      type='button'
                      onClick={() => {
                        close();
                        openQuoteModal();
                      }}
                      className='flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-main-sidebar-background'
                    >
                      <HeroIcon className='h-4 w-4' iconName='PencilSquareIcon' />
                      <span>Quote Repost</span>
                    </button>
                  </Popover.Panel>
                )}
              </>
            )}
          </Popover>
        ) : (
          <TweetOption
            className={cn(
              'hover:text-accent-green focus-visible:text-accent-green',
              tweetIsRetweeted &&
                'text-accent-green [&>i]:border-accent-green/40 [&>i]:bg-accent-green/10 [&>i>svg]:[stroke-width:2px]'
            )}
            iconClassName='group-hover:border-accent-green/40 group-hover:bg-accent-green/10 group-active:bg-accent-green/20
                           group-focus-visible:bg-accent-green/10 group-focus-visible:ring-accent-green/80'
            tip={tweetIsRetweeted ? 'Undo Repost' : 'Repost'}
            move={tweetMove}
            stats={currentTweets}
            iconName='ArrowPathRoundedSquareIcon'
            viewTweet={viewTweet}
            onClick={handleToggleRetweet}
          />
        )}
        <TweetOption
          className={cn(
            'hover:text-accent-pink focus-visible:text-accent-pink',
            tweetIsLiked && 'text-accent-pink [&>i]:border-accent-pink/40 [&>i]:bg-accent-pink/10 [&>i>svg]:fill-accent-pink'
          )}
          iconClassName='group-hover:border-accent-pink/40 group-hover:bg-accent-pink/10 group-active:bg-accent-pink/20
                         group-focus-visible:bg-accent-pink/10 group-focus-visible:ring-accent-pink/80'
          tip={tweetIsLiked ? 'Unlike' : 'Like'}
          move={likeMove}
          stats={currentLikes}
          iconName='HeartIcon'
          viewTweet={viewTweet}
          onClick={handleToggleLike}
        />
        <TweetOption
          className={cn(
            'hover:text-main-accent focus-visible:text-main-accent',
            tweetIsBookmarked &&
              'text-main-accent [&>i]:border-main-accent/40 [&>i]:bg-main-accent/10 [&>i>svg]:fill-main-accent'
          )}
          iconClassName='group-hover:border-main-accent/40 group-hover:bg-main-accent/10 group-active:bg-main-accent/20
                         group-focus-visible:bg-main-accent/10 group-focus-visible:ring-main-accent/80'
          tip={tweetIsBookmarked ? 'Remove from Bookmarks' : 'Bookmark'}
          iconName='BookmarkIcon'
          viewTweet={viewTweet}
          onClick={() => void handleToggleBookmark()}
        />
        <TweetShare userId={userId} tweetId={tweetId} viewTweet={viewTweet} />
        {isOwner && (
          <TweetOption
            className='hover:text-main-accent focus-visible:text-main-accent'
            iconClassName='group-hover:border-main-accent/40 group-hover:bg-main-accent/10 group-active:bg-main-accent/20 
                           group-focus-visible:bg-main-accent/10 group-focus-visible:ring-main-accent/80'
            tip='Analytics'
            iconName='ChartPieIcon'
            viewTweet={viewTweet}
            disabled
          />
        )}
      </div>
    </>
  );
}
