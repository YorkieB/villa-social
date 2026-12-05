import { useRouter } from 'next/router';
import Link from 'next/link';
import cn from 'clsx';
import { preventBubbling } from '@lib/utils';
import { HeroIcon } from '@components/ui/hero-icon';
import type { NavLink } from './sidebar';

type SidebarLinkProps = NavLink & {
  username?: string;
  badgeCount?: number;
};

export function SidebarLink({
  href,
  username,
  iconName,
  linkName,
  disabled,
  canBeHidden,
  badgeCount = 0
}: SidebarLinkProps): JSX.Element {
  const { asPath } = useRouter();
  const isActive = username ? asPath.includes(username) : asPath === href;

  return (
    <Link href={href}>
      <a
        aria-label={linkName}
        className={cn(
          'group py-0.5 outline-none',
          canBeHidden ? 'hidden xs:flex' : 'flex',
          disabled && 'cursor-not-allowed opacity-50'
        )}
        onClick={disabled ? preventBubbling() : undefined}
      >
        <div
          className={cn(
            `relative flex w-full items-center justify-center gap-3
             rounded-xl border px-2.5 py-2 text-[0.95rem] leading-none transition-all duration-150
             xs:px-3.5 xs:py-2.5
             group-hover:border-main-accent/40 group-hover:bg-main-accent/10
             group-focus-visible:ring-2 group-focus-visible:ring-main-accent/40 xl:justify-start`,
            isActive
              ? 'border-main-accent/40 bg-main-accent/15 font-bold text-main-accent'
              : 'border-light-border bg-main-background/40 font-medium text-light-primary dark:border-dark-border dark:text-dark-primary'
          )}
        >
          <HeroIcon
            className={cn(
              'h-5 w-5 shrink-0 transition-transform duration-150 group-hover:scale-105',
              isActive
                ? 'text-main-accent'
                : 'text-light-primary dark:text-dark-primary'
            )}
            iconName={iconName}
            solid={isActive}
          />
          <span className='hidden xl:inline'>{linkName}</span>
          {badgeCount > 0 && (
            <span className='ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full bg-main-accent px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-white'>
              {badgeCount > 99 ? '99+' : badgeCount}
            </span>
          )}
        </div>
      </a>
    </Link>
  );
}
