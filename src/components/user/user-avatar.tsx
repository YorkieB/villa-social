import Link from 'next/link';
import cn from 'clsx';
import { NextImage } from '@components/ui/next-image';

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

  const img = (
    <NextImage
      useSkeleton
      imgClassName={imgRadius}
      width={pictureSize}
      height={pictureSize}
      src={src}
      alt={alt}
      key={src}
    />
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
