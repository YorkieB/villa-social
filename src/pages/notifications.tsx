import { useMemo, useState } from 'react';
import Link from 'next/link';
import cn from 'clsx';
import { useNotifications } from '@lib/hooks/useNotifications';
import { formatDate } from '@lib/date';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { UserAvatar } from '@components/user/user-avatar';
import { HeroIcon } from '@components/ui/hero-icon';
import { Loading } from '@components/ui/loading';
import type { ReactElement, ReactNode } from 'react';

type NotifTab = 'all' | 'mentions' | 'engagement' | 'connections';

export default function NotificationsPage(): JSX.Element {
  const { notifications, unreadCount, lastSeenAt, markAllRead, loading } =
    useNotifications();
  const [activeTab, setActiveTab] = useState<NotifTab>('all');

  const filtered = useMemo(() => {
    if (activeTab === 'all') return notifications;
    if (activeTab === 'mentions') {
      return notifications.filter(
        (n) => n.kind === 'mention' || n.kind === 'reply'
      );
    }
    if (activeTab === 'engagement') {
      return notifications.filter(
        (n) => n.kind === 'like' || n.kind === 'repost'
      );
    }
    return notifications.filter((n) => n.kind === 'follow');
  }, [notifications, activeTab]);

  return (
    <MainContainer>
      <SEO title='Notifications / Villa Social' />
      <MainHeader className='flex items-center justify-between gap-2'>
        <div>
          <h2 className='text-xl font-bold'>Notifications</h2>
          <p className='text-xs text-light-secondary dark:text-dark-secondary'>
            {unreadCount > 0
              ? `${unreadCount} recent ${
                  unreadCount === 1 ? 'update' : 'updates'
                }`
              : 'All caught up'}
          </p>
        </div>
        {notifications.length > 0 && (
          <button
            type='button'
            onClick={markAllRead}
            className='rounded-full border border-light-border px-3 py-1.5 text-xs font-bold text-main-accent transition hover:border-main-accent hover:bg-main-accent/10 dark:border-dark-border'
          >
            Mark all read
          </button>
        )}
      </MainHeader>

      <div className='flex border-b border-light-border dark:border-dark-border'>
        {(
          [
            ['all', 'All'],
            ['mentions', 'Replies & Mentions'],
            ['engagement', 'Likes & Reposts'],
            ['connections', 'Connections']
          ] as [NotifTab, string][]
        ).map(([tabKey, label]) => (
          <button
            key={tabKey}
            type='button'
            onClick={() => setActiveTab(tabKey)}
            className={cn(
              'flex-1 whitespace-nowrap px-3 py-3 text-xs font-bold transition hover:bg-main-sidebar-background sm:text-sm',
              activeTab === tabKey
                ? 'border-b-2 border-main-accent text-main-accent'
                : 'text-light-secondary dark:text-dark-secondary'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <section>
        {loading ? (
          <Loading className='mt-6' />
        ) : filtered.length === 0 ? (
          <div className='flex flex-col items-center justify-center px-6 py-16 text-center'>
            <div className='mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-main-accent/30 bg-main-accent/10 text-main-accent'>
              <HeroIcon className='h-7 w-7' iconName='BellIcon' />
            </div>
            <p className='text-lg font-semibold tracking-tight text-light-primary dark:text-dark-primary'>
              No notifications yet
            </p>
            <p className='mt-1.5 max-w-sm text-sm text-light-secondary dark:text-dark-secondary'>
              When people like, repost, reply, mention you, or connect with
              you, it will show up here in real time.
            </p>
          </div>
        ) : (
          <div className='divide-y divide-light-border dark:divide-dark-border'>
            {filtered.map((item) => {
              const isUnread = item.timestampMs > lastSeenAt;
              const href = item.tweetId
                ? `/post/${item.tweetId}`
                : `/user/${item.actor.username}`;
              const actionText =
                item.kind === 'like'
                  ? 'liked your post'
                  : item.kind === 'repost'
                    ? 'reposted your post'
                    : item.kind === 'reply'
                      ? 'replied to your post'
                      : item.kind === 'mention'
                        ? 'mentioned you in a post'
                        : item.kind === 'topic'
                          ? `posted in #${item.topicTag ?? 'topic'}`
                          : 'connected with you';
              const iconName =
                item.kind === 'like'
                  ? 'HeartIcon'
                  : item.kind === 'repost'
                    ? 'ArrowPathRoundedSquareIcon'
                    : item.kind === 'reply' || item.kind === 'mention'
                      ? 'ChatBubbleOvalLeftIcon'
                      : item.kind === 'topic'
                        ? 'HashtagIcon'
                        : 'UserPlusIcon';
              const iconColor =
                item.kind === 'like'
                  ? 'text-accent-pink'
                  : item.kind === 'repost'
                    ? 'text-accent-green'
                    : 'text-main-accent';

              return (
                <Link href={href} key={item.id}>
                  <div
                    onClick={() => {
                      if (isUnread) markAllRead();
                    }}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 px-4 py-3.5 transition hover:bg-main-sidebar-background/70',
                      isUnread && 'bg-main-accent/5'
                    )}
                  >
                    <div className={cn('mt-1 shrink-0', iconColor)}>
                      <HeroIcon
                        className='h-5 w-5'
                        iconName={iconName}
                        solid={item.kind === 'like'}
                      />
                    </div>
                    <UserAvatar
                      src={item.actor.photoURL}
                      alt={item.actor.name}
                      username={item.actor.username}
                      size={40}
                      noLink
                    />
                    <div className='min-w-0 flex-1'>
                      <p className='text-[15px] leading-snug text-light-primary dark:text-dark-primary'>
                        <span className='font-bold'>{item.actor.name}</span>{' '}
                        <span className='text-light-secondary dark:text-dark-secondary'>
                          @{item.actor.username}
                        </span>{' '}
                        {actionText}
                        {item.createdAt && (
                          <span className='ml-1.5 text-sm text-light-secondary dark:text-dark-secondary'>
                            · {formatDate(item.createdAt, 'tweet')}
                          </span>
                        )}
                      </p>
                      {item.snippet && (
                        <p className='mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-light-secondary dark:text-dark-secondary'>
                          {item.snippet}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </MainContainer>
  );
}

NotificationsPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
