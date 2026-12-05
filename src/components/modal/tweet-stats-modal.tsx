import { MainHeader } from '@components/home/main-header';
import type { ReactNode } from 'react';
import type { StatsType } from '@components/view/view-tweet-stats';

type TweetStatsModalProps = {
  children: ReactNode;
  statsType: StatsType | null;
  handleClose: () => void;
};

export function TweetStatsModal({
  children,
  statsType,
  handleClose
}: TweetStatsModalProps): JSX.Element {
  return (
    <div className='flex max-h-[75vh] flex-col overflow-hidden'>
      <MainHeader
        useActionButton
        disableSticky
        tip='Close'
        iconName='XMarkIcon'
        className='flex w-full shrink-0 items-center gap-6 border-b border-light-border dark:border-dark-border'
        title={`${statsType === 'likes' ? 'Liked' : 'Reposted'} by`}
        action={handleClose}
      />
      <div className='flex-1 overflow-y-auto'>{children}</div>
    </div>
  );
}
