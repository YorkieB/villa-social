import cn from 'clsx';
import { preventBubbling } from '@lib/utils';
import { HeroIcon } from '@components/ui/hero-icon';
import { ToolTip } from '@components/ui/tooltip';
import { NumberStats } from './number-stats';
import type { IconName } from '@components/ui/hero-icon';

type TweetOption = {
  tip: string;
  move?: number;
  stats?: number;
  iconName: IconName;
  disabled?: boolean;
  className: string;
  viewTweet?: boolean;
  iconClassName: string;
  onClick?: (...args: unknown[]) => unknown;
};

export function TweetOption({
  tip,
  move,
  stats,
  disabled,
  iconName,
  className,
  viewTweet,
  iconClassName,
  onClick
}: TweetOption): JSX.Element {
  return (
    <button
      aria-label={stats ? `${tip} (${stats})` : tip}
      className={cn(
        `group flex items-center gap-1.5 p-0 transition-none
         disabled:cursor-not-allowed inner:transition inner:duration-200`,
        disabled && 'cursor-not-allowed',
        className
      )}
      onClick={preventBubbling(onClick)}
    >
      <i
        className={cn(
          'relative flex h-8 w-8 items-center justify-center rounded-full border border-light-border not-italic group-focus-visible:ring-2 dark:border-dark-border',
          iconClassName
        )}
      >
        <HeroIcon
          className={viewTweet ? 'h-4 w-4' : 'h-4 w-4'}
          iconName={iconName}
        />
        <ToolTip tip={tip} />
      </i>
      {!viewTweet && (
        <NumberStats move={move as number} stats={stats as number} />
      )}
    </button>
  );
}
