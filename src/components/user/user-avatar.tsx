import Link from 'next/link';
import cn from 'clsx';
import { NextImage } from '@components/ui/next-image';
import { getAvatarRingKind, getAvatarRingStyle } from '@lib/user-rings';

type UserAvatarProps = {
  src: string;
  alt: string;
  size?: number;
  username?: string;
  className?: string;
  noLink?: boolean;
  /** Shape of the avatar. 'square' = rounded-lg (Villa default), 'circle' = rounded-full (legacy) */
  shape?: 'square' | 'circle';
};

export function UserAvatar({
  src,
  alt,
  size,
  username,
  className,
  noLink,
  shape = 'square'
}: UserAvatarProps): JSX.Element {
  const pictureSize = size ?? 48;
  const imgRadius = shape === 'circle' ? 'rounded-full' : 'rounded-lg';
  const outerRadius = shape === 'circle' ? 'rounded-full' : 'rounded-[11px]';
  const innerRadius = shape === 'circle' ? 'rounded-full' : 'rounded-[9px]';
  const ringKind = getAvatarRingKind(username);
  const ringStyle = getAvatarRingStyle(ringKind);

  const rawImg = (
    <NextImage
      useSkeleton
      imgClassName={cn('h-full w-full object-cover object-center', imgRadius)}
      width={pictureSize}
      height={pictureSize}
      src={src}
      alt={alt}
      key={src}
    />
  );

  const img = ringStyle ? (
    <span
      title='Founding Member'
      style={{ background: ringStyle }}
      className={cn(
        'inline-flex items-center justify-center p-[2px]',
        outerRadius
      )}
    >
      <span className={cn('block overflow-hidden', innerRadius)}>{rawImg}</span>
    </span>
  ) : (
    rawImg
  );

  if (noLink || !username) {
    return (
      <div className={cn('blur-picture flex self-start', className)}>{img}</div>
    );
  }

  return (
    <Link href={`/user/${username}`}>
      <a className={cn('blur-picture flex self-start', className)}>{img}</a>
    </Link>
  );
}
