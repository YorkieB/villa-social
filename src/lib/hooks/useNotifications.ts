import { useCallback, useEffect, useMemo, useState } from 'react';
import { limit, orderBy, query } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { tweetsCollection, usersCollection } from '@lib/firebase/collections';
import type { User } from '@lib/types/user';
import type { Timestamp } from 'firebase/firestore';

export type NotificationItem = {
  id: string;
  kind: 'like' | 'repost' | 'reply' | 'mention' | 'follow' | 'topic';
  actor: {
    id: string;
    name: string;
    username: string;
    photoURL: string;
  };
  tweetId?: string;
  topicTag?: string;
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

export function useNotifications(): {
  notifications: NotificationItem[];
  unreadCount: number;
  lastSeenAt: number;
  markAllRead: () => void;
  loading: boolean;
} {
  const { user } = useAuth();
  const [lastSeenAt, setLastSeenAt] = useState<number>(0);
  const [localTopicTags, setLocalTopicTags] = useState<string[]>([]);

  const storageKey = `villa_notifications_seen_at_${user?.id ?? 'guest'}`;

  useEffect(() => {
    const syncTopics = (): void => {
      try {
        const raw = localStorage.getItem('villa_social_topic_notifications_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed)) {
            setLocalTopicTags(
              parsed
                .filter((t): t is string => typeof t === 'string')
                .map((t) => t.toLowerCase())
            );
          }
        }
      } catch {
        // ignore storage errors
      }
    };
    syncTopics();
    if (typeof window !== 'undefined') {
      window.addEventListener('villa-topic-notifications-updated', syncTopics);
      return () =>
        window.removeEventListener(
          'villa-topic-notifications-updated',
          syncTopics
        );
    }
    return undefined;
  }, []);

  useEffect(() => {
    const syncSeen = (): void => {
      try {
        const saved = Number(localStorage.getItem(storageKey) ?? '0');
        if (Number.isFinite(saved)) setLastSeenAt(saved);
      } catch {
        // ignore storage errors
      }
    };
    syncSeen();
    if (typeof window !== 'undefined') {
      window.addEventListener('villa-notifications-seen', syncSeen);
      return () =>
        window.removeEventListener('villa-notifications-seen', syncSeen);
    }
    return undefined;
  }, [storageKey]);

  const { data: recentTweets, loading: tweetsLoading } = useCollection(
    query(tweetsCollection, orderBy('createdAt', 'desc'), limit(80)),
    { includeUser: true, allowNull: true }
  );

  const { data: allUsers, loading: usersLoading } = useCollection(
    query(usersCollection, limit(80)),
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
    const topicNotifSet = new Set([
      ...(user.topicNotifications ?? []).map((t) => t.toLowerCase()),
      ...localTopicTags
    ]);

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
        } else if (topicNotifSet.size > 0 && tweet.text) {
          const tagsInText = tweet.text.match(/#([A-Za-z0-9_]+)/g) ?? [];
          const matchedTag = tagsInText
            .map((t) => t.slice(1).toLowerCase())
            .find((t) => topicNotifSet.has(t));
          if (matchedTag) {
            items.push({
              id: `topic-${tweet.id}`,
              kind: 'topic',
              actor: {
                id: tweet.user.id,
                name: tweet.user.name,
                username: tweet.user.username,
                photoURL: tweet.user.photoURL
              },
              tweetId: tweet.id,
              topicTag: matchedTag,
              snippet: tweet.text,
              timestampMs: tweetMs,
              createdAt: tweet.createdAt
            });
          }
        }
      }
    }

    for (const followerId of user.followers ?? []) {
      if (followerId === user.id) continue;
      const actor = userMap.get(followerId);
      if (!actor) continue;
      const followTs = user.followerTimestamps?.[followerId] ?? actor.createdAt;
      items.push({
        id: `follow-${followerId}`,
        kind: 'follow',
        actor: {
          id: actor.id,
          name: actor.name,
          username: actor.username,
          photoURL: actor.photoURL
        },
        timestampMs: getMillis(followTs),
        createdAt: followTs
      });
    }

    return items.sort((a, b) => b.timestampMs - a.timestampMs);
  }, [user, recentTweets, userMap, localTopicTags]);

  const markAllRead = useCallback((): void => {
    const now = Date.now();
    setLastSeenAt(now);
    try {
      localStorage.setItem(storageKey, String(now));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('villa-notifications-seen'));
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.timestampMs > lastSeenAt).length,
    [notifications, lastSeenAt]
  );

  return {
    notifications,
    unreadCount,
    lastSeenAt,
    markAllRead,
    loading: tweetsLoading || usersLoading
  };
}
