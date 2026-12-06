import { doc, updateDoc } from 'firebase/firestore';
import { auth } from '@lib/firebase/app';
import { usersCollection } from '@lib/firebase/collections';

export type CustomFeed = {
  id: string;
  name: string;
  postIds: string[];
  pinToHeader?: boolean;
};

const scopedKey = (base: string): string => {
  const uid = auth.currentUser?.uid;
  return uid ? `${base}_${uid}` : base;
};

const HIDDEN_POSTS_KEY = 'villa_social_hidden_posts_v1';
const SAVED_POSTS_KEY = 'villa_social_saved_posts_v1';
const NOTIFY_USERS_KEY = 'villa_social_notify_users_v1';
const RESTRICTED_USERS_KEY = 'villa_social_restricted_users_v1';
const CUSTOM_FEEDS_KEY = 'villa_social_custom_feeds_v1';

const DEFAULT_FEEDS: CustomFeed[] = [
  { id: 'feed-songcraft', name: 'Songcraft & Demos', postIds: [] },
  { id: 'feed-kmradio', name: 'KM Radio Picks', postIds: [] },
  { id: 'feed-studio', name: 'Late Night Studio', postIds: [] }
];

function readStringList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(scopedKey(key));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function toggleStringList(key: string, value: string): { list: string[]; added: boolean } {
  const current = readStringList(key);
  const exists = current.includes(value);
  const next = exists ? current.filter((x) => x !== value) : [...current, value];
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(key), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  return { list: next, added: !exists };
}

export const loadHiddenPostIds = (): string[] => readStringList(HIDDEN_POSTS_KEY);
export const hidePostId = (tweetId: string): string[] => {
  const current = readStringList(HIDDEN_POSTS_KEY);
  if (current.includes(tweetId)) return current;
  const next = [...current, tweetId];
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(HIDDEN_POSTS_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  return next;
};

export const loadLocalSavedPostIds = (): string[] => readStringList(SAVED_POSTS_KEY);
export const toggleLocalSavedPostId = (tweetId: string): boolean =>
  toggleStringList(SAVED_POSTS_KEY, tweetId).added;

export const loadNotifyUserIds = (): string[] => readStringList(NOTIFY_USERS_KEY);
export const toggleNotifyUserId = (userId: string): boolean =>
  toggleStringList(NOTIFY_USERS_KEY, userId).added;

export const loadRestrictedUserIds = (): string[] =>
  readStringList(RESTRICTED_USERS_KEY);
export const toggleRestrictedUserId = (userId: string): boolean =>
  toggleStringList(RESTRICTED_USERS_KEY, userId).added;

function persistCustomFeeds(next: CustomFeed[]): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(CUSTOM_FEEDS_KEY), JSON.stringify(next));
  }
  const uid = auth.currentUser?.uid;
  if (uid) {
    void updateDoc(doc(usersCollection, uid), {
      customFeeds: next
    }).catch(() => undefined);
  }
}

export function syncCustomFeedsFromUser(
  firestoreFeeds?: CustomFeed[] | null
): CustomFeed[] {
  const local = loadCustomFeeds();
  if (!Array.isArray(firestoreFeeds) || firestoreFeeds.length === 0) {
    return local;
  }
  const merged: CustomFeed[] = [...firestoreFeeds];
  for (const lf of local) {
    if (!merged.some((f) => f.id === lf.id)) {
      merged.push(lf);
    }
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(CUSTOM_FEEDS_KEY), JSON.stringify(merged));
  }
  return merged;
}

export function loadCustomFeeds(): CustomFeed[] {
  if (typeof window === 'undefined') return DEFAULT_FEEDS;
  try {
    const raw = localStorage.getItem(scopedKey(CUSTOM_FEEDS_KEY));
    if (!raw) return DEFAULT_FEEDS;
    const parsed = JSON.parse(raw) as CustomFeed[];
    return Array.isArray(parsed) ? parsed : DEFAULT_FEEDS;
  } catch {
    return DEFAULT_FEEDS;
  }
}

export function togglePostInCustomFeed(
  feedId: string,
  tweetId: string
): { feeds: CustomFeed[]; added: boolean } {
  const feeds = loadCustomFeeds();
  let added = false;
  const next = feeds.map((f) => {
    if (f.id !== feedId) return f;
    const exists = f.postIds.includes(tweetId);
    added = !exists;
    return {
      ...f,
      postIds: exists
        ? f.postIds.filter((id) => id !== tweetId)
        : [...f.postIds, tweetId]
    };
  });
  persistCustomFeeds(next);
  return { feeds: next, added };
}

export function createCustomFeed(
  name: string,
  initialPostId?: string,
  pinToHeader = true
): CustomFeed[] {
  const feeds = loadCustomFeeds();
  const created: CustomFeed = {
    id: `feed-${Date.now()}`,
    name: name.trim(),
    postIds: initialPostId ? [initialPostId] : [],
    pinToHeader
  };
  const next = [...feeds, created];
  persistCustomFeeds(next);
  return next;
}

export function toggleCustomFeedPin(feedId: string): CustomFeed[] {
  const next = loadCustomFeeds().map((f) =>
    f.id === feedId ? { ...f, pinToHeader: !f.pinToHeader } : f
  );
  persistCustomFeeds(next);
  return next;
}

export function deleteCustomFeed(feedId: string): CustomFeed[] {
  const next = loadCustomFeeds().filter((f) => f.id !== feedId);
  persistCustomFeeds(next);
  return next;
}
