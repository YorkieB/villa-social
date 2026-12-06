import Link from 'next/link';
import { useAuth } from '@lib/context/auth-context';
import { useWindow } from '@lib/context/window-context';
import { useModal } from '@lib/hooks/useModal';
import { useNotifications } from '@lib/hooks/useNotifications';
import { useUnreadMessages } from '@lib/hooks/useUnreadMessages';
import { Modal } from '@components/modal/modal';
import { Input } from '@components/input/input';
import { VillaLogo } from '@components/ui/villa-logo';
import { Button } from '@components/ui/button';
import { HeroIcon } from '@components/ui/hero-icon';
import { SidebarLink } from './sidebar-link';
import { MoreSettings } from './more-settings';
import { SidebarProfile } from './sidebar-profile';
import type { IconName } from '@components/ui/hero-icon';

export type NavLink = {
  href: string;
  linkName: string;
  iconName: IconName;
  disabled?: boolean;
  canBeHidden?: boolean;
};

const navLinks: Readonly<NavLink[]> = [
  {
    href: '/home',
    linkName: 'Home',
    iconName: 'HomeIcon'
  },
  {
    href: '/reels',
    linkName: 'Reels',
    iconName: 'FilmIcon'
  },
  {
    href: '/studio',
    linkName: 'Studio',
    iconName: 'VideoCameraIcon'
  },
  {
    href: '/explore',
    linkName: 'Explore',
    iconName: 'MagnifyingGlassIcon',
    disabled: true,
    canBeHidden: true
  },
  {
    href: '/notifications',
    linkName: 'Notifications',
    iconName: 'BellIcon'
  },
  {
    href: '/messages',
    linkName: 'Messages',
    iconName: 'EnvelopeIcon'
  },
  {
    href: '/bookmarks',
    linkName: 'Bookmarks',
    iconName: 'BookmarkIcon',
    canBeHidden: true
  },
  {
    href: '/circles',
    linkName: 'Circles',
    iconName: 'UserGroupIcon'
  },
  {
    href: '/articles',
    linkName: 'Articles',
    iconName: 'DocumentTextIcon'
  },
  {
    href: '/lists',
    linkName: 'Lists',
    iconName: 'Bars3BottomLeftIcon',
    disabled: true,
    canBeHidden: true
  }
];

export function Sidebar(): JSX.Element {
  const { user, isAdmin } = useAuth();
  const { isMobile } = useWindow();
  const { open, openModal, closeModal } = useModal();
  const { unreadCount } = useNotifications();
  const unreadMessages = useUnreadMessages();
  const username = user?.username as string;

  return (
    <header
      id='sidebar'
      className='flex w-0 shrink-0 xs:sticky xs:top-4 xs:w-20 xs:self-start xl:w-[250px]'
    >
      <Modal
        className='flex items-start justify-center px-3'
        modalClassName='bg-main-sidebar-background rounded-2xl max-w-xl w-full mt-8 overflow-visible border border-light-border dark:border-dark-border'
        open={open}
        closeModal={closeModal}
      >
        <Input modal closeModal={closeModal} />
      </Modal>

      <div
        className='fixed bottom-0 left-0 z-20 flex w-full flex-row items-center justify-between
                   border-t border-light-border bg-main-sidebar-background px-2 py-1.5 shadow-sm
                   dark:border-dark-border xs:sticky xs:top-4 xs:bottom-auto xs:left-auto
                   xs:h-auto xs:w-full xs:flex-col xs:items-stretch xs:gap-3
                   xs:border-0 xs:bg-transparent xs:p-0 xs:shadow-none'
      >
        {/* ── Card 1: Brand + Boxed Nav + CTA ── */}
        <section className='flex w-full flex-row items-center justify-around gap-0.5 xs:flex-col xs:items-stretch xs:gap-2 xs:rounded-2xl xs:border xs:border-light-border xs:bg-main-sidebar-background xs:p-3.5 xs:shadow-sm dark:xs:border-dark-border'>
          <div className='hidden xs:flex mb-1'>
            <Link href='/home'>
              <a className='group flex w-full items-center gap-3 rounded-xl px-1.5 py-1.5 outline-none transition-colors duration-150 hover:bg-main-accent/5'>
                <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-main-accent text-white shadow-sm'>
                  <VillaLogo className='h-6 w-6 text-white' />
                </span>
                <span className='hidden flex-col xl:flex'>
                  <span className='text-base font-extrabold leading-tight tracking-tight text-light-primary dark:text-dark-primary'>
                    Villa Social
                  </span>
                  <span className='text-xs font-medium text-light-secondary dark:text-dark-secondary'>
                    K M Records
                  </span>
                </span>
              </a>
            </Link>
          </div>

          <nav className='flex w-full items-center justify-around gap-0.5 xs:flex-col xs:items-stretch xs:gap-1.5'>
            {navLinks
              .filter((l) => !l.disabled)
              .map(({ ...linkData }) => (
                <SidebarLink
                  {...linkData}
                  badgeCount={
                    linkData.href === '/notifications'
                      ? unreadCount
                      : linkData.href === '/messages'
                        ? unreadMessages
                        : 0
                  }
                  key={linkData.href}
                />
              ))}
            <SidebarLink
              href={`/user/${username}`}
              username={username}
              linkName='Profile'
              iconName='UserIcon'
            />
            {!isMobile && <MoreSettings />}
          </nav>

          <Link href='/premium'>
            <a className='hidden xs:flex mt-1 w-full items-center justify-center gap-2 rounded-xl border border-main-accent/40 bg-main-accent/10 px-3.5 py-2 text-xs font-extrabold text-main-accent transition-all duration-150 hover:bg-main-accent/20 xl:justify-start'>
              <HeroIcon className='h-4 w-4 shrink-0' iconName='SparklesIcon' />
              <span className='hidden xl:inline'>Villa+ Premium</span>
            </a>
          </Link>

          <Button
            className='accent-tab hidden xs:flex mt-2 w-full items-center justify-center gap-2 rounded-xl bg-main-accent px-4 py-2.5 text-sm font-bold text-white shadow-sm outline-none transition-all duration-150 hover:brightness-110 active:scale-[0.97]'
            onClick={openModal}
          >
            <span className='text-lg xl:hidden'>+</span>
            <span className='hidden xl:inline'>+ New Post</span>
          </Button>
        </section>

        {/* ── Card 2: Separate Profile Bento Card ── */}
        {!isMobile && (
          <div className='hidden xs:block rounded-2xl border border-light-border bg-main-sidebar-background p-2 shadow-sm dark:border-dark-border'>
            <SidebarProfile />
            <div className='mt-1 hidden px-2 pb-1 xl:flex'>
              <span className='inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300'>
                <span className='relative flex h-2 w-2'>
                  <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75' />
                  <span className='relative inline-flex h-2 w-2 rounded-full bg-emerald-500' />
                </span>
                Online
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Floating Compose Button */}
      <Button
        aria-label='New Post'
        className='accent-tab fixed bottom-16 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-main-accent text-xl font-bold text-white shadow-lg transition-transform active:scale-95 xs:hidden'
        onClick={openModal}
      >
        +
      </Button>
    </header>
  );
}
