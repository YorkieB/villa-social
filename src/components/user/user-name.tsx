import cn from 'clsx';
import Link from 'next/link';

export type ShieldColor = 'amber' | 'teal' | 'purple' | 'rose';
export type ShieldEmblem = 'star' | 'rose' | 'wave' | 'crown' | 'heart' | 'bolt';

const SHIELD_HEX: Record<ShieldColor, { fill: string; stroke: string }> = {
  amber: { fill: '#F59E0B', stroke: '#D97706' },
  teal: { fill: '#14B8A6', stroke: '#0D9488' },
  purple: { fill: '#8B5CF6', stroke: '#7C3AED' },
  rose: { fill: '#F43F5E', stroke: '#E11D48' }
};

const DEFAULT_EMBLEM_BY_COLOR: Record<ShieldColor, ShieldEmblem> = {
  amber: 'star',
  teal: 'wave',
  purple: 'crown',
  rose: 'rose'
};

export function VillaShield({
  color = 'amber',
  emblem,
  className = 'h-5 w-5'
}: {
  color?: ShieldColor;
  emblem?: ShieldEmblem;
  className?: string;
}): JSX.Element {
  const { fill, stroke } = SHIELD_HEX[color];
  const activeEmblem = emblem ?? DEFAULT_EMBLEM_BY_COLOR[color];
  return (
    <svg
      viewBox='0 0 24 24'
      className={cn('inline-block shrink-0', className)}
      aria-hidden='true'
    >
      <path
        d='M12 2.25L4.5 5.4V11.2C4.5 16.05 7.7 20.45 12 21.75C16.3 20.45 19.5 16.05 19.5 11.2V5.4L12 2.25Z'
        fill={fill}
        stroke={stroke}
        strokeWidth='1.2'
        strokeLinejoin='round'
      />
      {activeEmblem === 'rose' && (
        <g fill='none' stroke='#FFFFFF' strokeLinecap='round' strokeLinejoin='round'>
          <circle cx='12' cy='10.2' r='2.1' fill='#FFFFFF' stroke='none' />
          <path
            d='M9.6 9.8C9.6 12.1 10.7 13.5 12 13.8C13.3 13.5 14.4 12.1 14.4 9.8'
            strokeWidth='1.4'
          />
          <path d='M12 13.8V16.8' strokeWidth='1.5' />
          <path d='M12 15.4L10.3 14.5M12 15.4L13.7 14.5' strokeWidth='1.2' />
        </g>
      )}
      {activeEmblem === 'star' && (
        <path
          d='M12 7.2L13.25 10.1L16.3 10.4L14 12.45L14.7 15.45L12 13.9L9.3 15.45L10 12.45L7.7 10.4L10.75 10.1L12 7.2Z'
          fill='#FFFFFF'
        />
      )}
      {activeEmblem === 'wave' && (
        <path
          d='M8.5 12V13.5M10.8 9.2V15.3M13.2 8V16.5M15.5 10.5V14'
          stroke='#FFFFFF'
          strokeWidth='1.6'
          strokeLinecap='round'
        />
      )}
      {activeEmblem === 'crown' && (
        <path
          d='M8 14.8L8.8 9.5L12 11.8L15.2 9.5L16 14.8H8Z'
          fill='#FFFFFF'
          stroke='#FFFFFF'
          strokeWidth='0.8'
          strokeLinejoin='round'
        />
      )}
      {activeEmblem === 'heart' && (
        <path
          d='M12 16.3C12 16.3 7.8 13.5 7.8 10.6C7.8 9.3 8.8 8.3 10.1 8.3C10.9 8.3 11.6 8.7 12 9.4C12.4 8.7 13.1 8.3 13.9 8.3C15.2 8.3 16.2 9.3 16.2 10.6C16.2 13.5 12 16.3 12 16.3Z'
          fill='#FFFFFF'
        />
      )}
      {activeEmblem === 'bolt' && (
        <path
          d='M12.8 7.3L8.8 12.4H11.8L11.2 16.7L15.2 11.6H12.2L12.8 7.3Z'
          fill='#FFFFFF'
        />
      )}
    </svg>
  );
}

type UserNameProps = {
  tag?: keyof JSX.IntrinsicElements;
  name: string;
  verified: boolean;
  shieldColor?: ShieldColor;
  shieldEmblem?: ShieldEmblem;
  username?: string;
  className?: string;
  iconClassName?: string;
  disableLink?: boolean;
};

export function UserName({
  tag,
  name,
  verified,
  shieldColor = 'amber',
  shieldEmblem,
  username,
  className,
  iconClassName,
  disableLink
}: UserNameProps): JSX.Element {
  const CustomTag = tag ? tag : 'p';

  const content = (
    <>
      <CustomTag className='truncate'>{name}</CustomTag>
      {verified && (
        <i title={`Verified Villa Shield (${shieldColor})`} className='inline-flex items-center'>
          <VillaShield
            color={shieldColor}
            emblem={shieldEmblem}
            className={iconClassName ?? 'h-5 w-5'}
          />
        </i>
      )}
    </>
  );

  if (disableLink || !username) {
    return (
      <div className={cn('flex items-center gap-1 truncate font-bold', className)}>
        {content}
      </div>
    );
  }

  return (
    <Link href={`/user/${username}`}>
      <a
        className={cn(
          'custom-underline flex min-w-0 max-w-full items-center gap-1 truncate font-bold',
          className
        )}
      >
        {content}
      </a>
    </Link>
  );
}
