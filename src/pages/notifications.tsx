import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { limit, orderBy, query } from 'firebase/firestore';
import cn from 'clsx';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { tweetsCollection, usersCollection } from '@lib/firebase/collections';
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
import type { User } from '@lib/types/user';
import type { Timestamp } from 'firebase/firestore';

type NotifTab = 'all' | 'mentions' | 'engagement' | 'connections';

type NotificationItem = {
  id: string;
  kind: 'like' | 'repost' | 'reply' | 'mention' | 'follow';
  actor: {
    id: string;
    name: string;
    username: string;
    photoURL: string;
  };
  tweetId?: string;
  snippet?: string;
  timestampMs: number;
  createdAt?: Timestamp | null;
};

function getMillis(ts?: Timestamp | null): number {
  if (!ts) return 0;
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return 0;
}

export default function NotificationsPage(): JSX.Element {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<NotifTab>('all');
  const [lastSeenAt, setLastSeenAt] = useState<number>(0);

  const storageKey = `villa_notifications_seen_at_${user?.id ?? 'guest'}`;

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey) ?? '0');
      if (Number.isFinite(saved)) setLastSeenAt(saved);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const { data: recentTweets, loading: tweetsLoading } = useCollection(
    query(tweetsCollection, orderBy('createdAt', 'desc'), limit(100)),
    { includeUser: true, allowNull: true }
  );

  const { data: allUsers, loading: usersLoading } = useCollection(
    query(usersCollection, limit(100)),
    { allowNull: true }
  );

  const userMap = useMemo(() => {
    const map = new Map<string, User>();
    for (const u of allUsers ?? []) {
      map.set(u.id, u);
    }
    return map;
  }, [allUsers]);

  const notifications = useMemo<NotificationItem[]>(() => {
    if (!user) return [];
    const items: NotificationItem[] = [];
    const myTweetIds = new Set(
      (recentTweets ?? [])
        .filter((t) => t.createdBy === user.id)
        .map((t) => t.id)
    );
    const mentionRegex = user.username
      ? new RegExp(`@${user.username}(?![a-z0-9_])`, 'i')
      : null;

    for (const tweet of recentTweets ?? []) {
      const tweetMs = getMillis(tweet.createdAt);

      if (tweet.createdBy === user.id) {
        for (const likerId of tweet.userLikes ?? []) {
          if (likerId === user.id) continue;
          const actor = userMap.get(likerId);
          items.push({
            id: `like-${tweet.id}-${likerId}`,
            kind: 'like',
            actor: {
              id: likerId,
              name: actor?.name ?? 'Villa Member',
              username: actor?.username ?? 'member',
              photoURL: actor?.photoURL ?? '/villa-avatar.svg'
            },
            tweetId: tweet.id,
            snippet: tweet.text ?? 'your post',
            timestampMs: tweetMs,
            createdAt: tweet.createdAt
          });
        }

        for (const reposterId of tweet.userRetweets ?? []) {
          if (reposterId === user.id) continue;
          const actor = userMap.get(reposterId);
          items.push({
            id: `repost-${tweet.id}-${reposterId}`,
            kind: 'repost',
            actor: {
              id: reposterId,
              name: actor?.name ?? 'Villa Member',
              username: actor?.username ?? 'member',
              photoURL: actor?.photoURL ?? '/villa-avatar.svg'
            },
            tweetId: tweet.id,
            snippet: tweet.text ?? 'your post',
            timestampMs: tweetMs,
            createdAt: tweet.createdAt
          });
        }
      } else {
        const isReplyToMe =
          (tweet.parent?.id && myTweetIds.has(tweet.parent.id)) ||
          (tweet.parent?.username &&
            user.username &&
            tweet.parent.username.toLowerCase() ===
              user.username.toLowerCase());

        if (isReplyToMe) {
          items.push({
            id: `reply-${tweet.id}`,
            kind: 'reply',
            actor: {
              id: tweet.user.id,
              name: tweet.user.name,
              username: tweet.user.username,
              photoURL: tweet.user.photoURL
            },
            tweetId: tweet.id,
            snippet: tweet.text ?? '',
            timestampMs: tweetMs,
            createdAt: tweet.createdAt
          });
        } else if (mentionRegex && tweet.text && mentionRegex.test(tweet.text)) {
          items.push({
            id: `mention-${tweet.id}`,
            kind: 'mention',
            actor: {
              id: tweet.user.id,
              name: tweet.user.name,
              username: tweet.user.username,
              photoURL: tweet.user.photoURL
            },
            tweetId: tweet.id,
            snippet: tweet.text,
            timestampMs: tweetMs,
            createdAt: tweet.createdAt
          });
        }
      }
    }

    for (const followerId of user.followers ?? []) {
      if (followerId === user.id) continue;
      const actor = userMap.get(followerId);
      if (!actor) continue;
      items.push({
        id: `follow-${followerId}`,
        kind: 'follow',
        actor: {
          id: actor.id,
          name: actor.name,
          username: actor.username,
          photoURL: actor.photoURL
        },
        timestampMs: getMillis(actor.updatedAt ?? actor.createdAt),
        createdAt: actor.updatedAt ?? actor.createdAt
      });
    }

    return items.sort((a, b) => b.timestampMs - a.timestampMs);
  }, [user, recentTweets, userMap]);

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

  const handleMarkAllRead = (): void => {
    const now = Date.now();
    setLastSeenAt(now);
    try {
      localStorage.setItem(storageKey, String(now));
    } catch {
      // ignore storage errors
    }
  };

  const unreadCount = notifications.filter(
    (n) => n.timestampMs > lastSeenAt
  ).length;

  const loading = tweetsLoading || usersLoading;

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
            onClick={handleMarkAllRead}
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
                ? `/tweet/${item.tweetId}`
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
                        : 'connected with you';
              const iconName =
                item.kind === 'like'
                  ? 'HeartIcon'
                  : item.kind === 'repost'
                    ? 'ArrowPathRoundedSquareIcon'
                    : item.kind === 'reply' || item.kind === 'mention'
                      ? 'ChatBubbleOvalLeftIcon'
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
                    className={cn(
                      'flex cursor-pointer items-start gap-3 px-4 py-3.5 transition hover:bg-main-sidebar-background/70',
                      isUnread && 'bg-main-accent/5'
                    )}
                  >
                    <div className={cn('mt-1 shrink-0', iconColor)}>
                      <HeroIcon className='h-5 w-5' iconName={iconName} solid={item.kind === 'like'} />
                    </div>
                    <UserAvatar
                      src={item.actor.photoURL}
                      alt={item.actor.name}
                      username={item.actor.username}
                      size={40}
                      noLink
                    />
                    <div className='min-w-0 flex-1'>
                      <p className='text-sm text-light-primary dark:text-dark-primary'>
                        <span className='font-bold'>{item.actor.name}</span>{' '}
                        <span className='text-light-secondary dark:text-dark-secondary'>
                          @{item.actor.username}
                        </span>{' '}
                        {actionText}
                        {item.createdAt && (
                          <span className='ml-1.5 text-xs text-light-secondary dark:text-dark-secondary'>
                            · {formatDate(item.createdAt, 'tweet')}
                          </span>
                        )}
                      </p>
                      {item.snippet && (
                        <p className='mt-1 line-clamp-2 text-xs text-light-secondary dark:text-dark-secondary'>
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
