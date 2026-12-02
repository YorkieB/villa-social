import type { User } from '../types/user';
import type { TweetWithUser } from '../types/tweet';
import type { FeedPreferences, RankedTweet } from '../types/algorithm';
import { DEFAULT_FEED_PREFERENCES } from '../types/algorithm';
import { analyzePostSafety } from '../safety/scam-detector';
import { canViewerSeePost, classifyAgeSafety } from '../safety/age-safety';
import type { AgeGroup } from '../safety/age-safety';

export const FEED_PREFS_STORAGE_KEY = 'villa_social_feed_prefs_v1';

export function loadFeedPreferences(): FeedPreferences {
  if (typeof window === 'undefined') return DEFAULT_FEED_PREFERENCES;
  try {
    const raw = localStorage.getItem(FEED_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_FEED_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<FeedPreferences>;
    return {
      mode: parsed.mode ?? DEFAULT_FEED_PREFERENCES.mode,
      newCreatorsBoost:
        typeof parsed.newCreatorsBoost === 'number'
          ? Math.max(0, Math.min(100, parsed.newCreatorsBoost))
          : DEFAULT_FEED_PREFERENCES.newCreatorsBoost,
      audioCraftBoost:
        typeof parsed.audioCraftBoost === 'boolean'
          ? parsed.audioCraftBoost
          : DEFAULT_FEED_PREFERENCES.audioCraftBoost,
      showWhySeeingThis:
        typeof parsed.showWhySeeingThis === 'boolean'
          ? parsed.showWhySeeingThis
          : DEFAULT_FEED_PREFERENCES.showWhySeeingThis,
      muteKeywords: Array.isArray(parsed.muteKeywords)
        ? parsed.muteKeywords.filter((k) => typeof k === 'string')
        : DEFAULT_FEED_PREFERENCES.muteKeywords,
      boostTopics: Array.isArray(parsed.boostTopics)
        ? parsed.boostTopics.filter((k) => typeof k === 'string')
        : DEFAULT_FEED_PREFERENCES.boostTopics,
      lessTopics: Array.isArray(parsed.lessTopics)
        ? parsed.lessTopics.filter((k) => typeof k === 'string')
        : DEFAULT_FEED_PREFERENCES.lessTopics
    };
  } catch {
    return DEFAULT_FEED_PREFERENCES;
  }
}

export function saveFeedPreferences(prefs: FeedPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FEED_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function getMillis(ts: TweetWithUser['createdAt']): number {
  if (!ts) return Date.now();
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function isSmallOrNewCreator(author: User): boolean {
  return (author.followers?.length ?? 0) < 50 || (author.totalTweets ?? 0) < 10;
}

function hasAudioOrFileCraft(post: TweetWithUser): boolean {
  return Boolean(post.attachments && post.attachments.length > 0);
}

/**
 * Villa Social Ethical & Fair-to-Everyone Feed Engine
 * - Zero pay-to-win: verified status and paid tiers confer 0 ranking multiplier.
 * - Anti-snowball: logarithmic engagement cap prevents mega-accounts from drowning others.
 * - Anti-rage-bait: controversy-heavy posts (replies >> likes) receive 0 engagement boost.
 * - Fair discovery floor: at least 1 in 4 slots reserved for new/smaller creators when available.
 * - Author diversity: max 2 posts per author in any 10-post window, never back-to-back if avoidable.
 */
export function rankEthicalFeed(
  posts: TweetWithUser[],
  currentUser: User | null | undefined,
  prefs: FeedPreferences = DEFAULT_FEED_PREFERENCES,
  nowMs: number = Date.now(),
  viewerAgeGroup: AgeGroup = 'unspecified'
): RankedTweet[] {
  const muted = prefs.muteKeywords
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  const filtered = posts.filter((post) => {
    const safety = analyzePostSafety(post, post.user);
    if (safety.level === 'high_risk' && post.createdBy !== currentUser?.id) {
      return false;
    }
    const ageClass = classifyAgeSafety(post, post.user);
    if (
      canViewerSeePost(ageClass.rating, viewerAgeGroup) === 'block' &&
      post.createdBy !== currentUser?.id
    ) {
      return false;
    }
    if (!muted.length) return true;
    const haystack = `${post.text ?? ''} ${post.user?.name ?? ''} ${
      post.user?.username ?? ''
    }`.toLowerCase();
    return !muted.some((kw) => haystack.includes(kw));
  });

  if (prefs.mode === 'chronological') {
    return [...filtered]
      .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt))
      .map((post) => ({
        ...post,
        algorithmReason: prefs.showWhySeeingThis
          ? 'Strict chronological order'
          : undefined,
        algorithmScore: getMillis(post.createdAt)
      }));
  }

  const followingSet = new Set(currentUser?.following ?? []);

  const scored: RankedTweet[] = filtered.map((post) => {
    const createdMs = getMillis(post.createdAt);
    const ageHours = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));

    // 1. Smooth recency decay (12h half-life)
    const recencyScore = 100 / (1 + ageHours / 12);

    // 2. Anti-snowball engagement (logarithmic & capped) + anti-rage-bait guard
    const likes = post.userLikes?.length ?? 0;
    const reposts = post.userRetweets?.length ?? 0;
    const replies = post.userReplies ?? 0;
    const isRageBait = replies > likes * 2 + 5;
    const rawEngagement = likes + reposts * 1.25;
    const engagementScore = isRageBait
      ? 0
      : Math.min(20, Math.log10(1 + rawEngagement) * 8);

    // 3. Fair floor for new & small creators
    const smallCreator = isSmallOrNewCreator(post.user);
    const discoveryFactor = prefs.newCreatorsBoost / 100;
    const smallCreatorBonus = smallCreator
      ? (prefs.mode === 'new_voices' ? 40 : 22) * discoveryFactor
      : 0;

    // 4. Connection relevance (gentle boost for people you connected with)
    const isConnected =
      followingSet.has(post.createdBy) || post.createdBy === currentUser?.id;
    const connectionBonus = isConnected ? 12 : 0;

    // 5. Creative craft signal (original MP3/audio/file uploads)
    const craftBonus =
      prefs.audioCraftBoost && hasAudioOrFileCraft(post) ? 10 : 0;

    // 6. Explicit user intent ("See more of" / "See less of")
    const haystack = `${post.text ?? ''} ${post.user?.name ?? ''} ${
      post.user?.username ?? ''
    } ${post.attachments?.map((a) => a.name).join(' ') ?? ''}`.toLowerCase();
    const matchedBoost = (prefs.boostTopics ?? []).find((t) =>
      haystack.includes(t.trim().toLowerCase())
    );
    const matchedLess = (prefs.lessTopics ?? []).some((t) =>
      haystack.includes(t.trim().toLowerCase())
    );
    const intentBonus = (matchedBoost ? 35 : 0) - (matchedLess ? 30 : 0);

    // NOTE: post.user.verified and paid tiers are intentionally NEVER used (0 multiplier).
    const totalScore =
      recencyScore +
      engagementScore +
      smallCreatorBonus +
      connectionBonus +
      craftBonus +
      intentBonus;

    let reason = 'Fresh post in Villa';
    if (matchedBoost) {
      reason = `Matches your interest: "${matchedBoost}"`;
    } else if (post.createdBy === currentUser?.id) {
      reason = 'Your post';
    } else if (smallCreator && smallCreatorBonus >= connectionBonus) {
      reason = 'New voice · Fair discovery';
    } else if (craftBonus > 0) {
      reason = 'Original audio / file craft';
    } else if (isConnected) {
      reason = 'From someone you connect with';
    } else if (ageHours < 6) {
      reason = 'Fresh post · Chronological';
    }

    return {
      ...post,
      algorithmScore: Number(totalScore.toFixed(2)),
      algorithmReason: prefs.showWhySeeingThis ? reason : undefined
    };
  });

  // Sort by ethical score descending, tie-break by newest
  scored.sort((a, b) => {
    const diff = (b.algorithmScore ?? 0) - (a.algorithmScore ?? 0);
    if (Math.abs(diff) > 0.001) return diff;
    return getMillis(b.createdAt) - getMillis(a.createdAt);
  });

  // Guarantee fair discovery slots (1 in 4) + Author Diversity Cap (max 2 per 10, no back-to-back)
  const smallCreatorPool = scored.filter((p) => isSmallOrNewCreator(p.user));
  const result: RankedTweet[] = [];
  const usedIds = new Set<string>();

  const canPlaceAuthor = (authorId: string): boolean => {
    if (result.length > 0 && result[result.length - 1].createdBy === authorId) {
      return false;
    }
    const window10 = result.slice(-9);
    const countInWindow = window10.filter((p) => p.createdBy === authorId).length;
    return countInWindow < 2;
  };

  for (let i = 0; i < scored.length; i++) {
    const needDiscoverySlot =
      (result.length + 1) % 4 === 0 && prefs.newCreatorsBoost > 0;

    let picked: RankedTweet | undefined;
    if (needDiscoverySlot) {
      picked = smallCreatorPool.find(
        (p) => !usedIds.has(p.id) && canPlaceAuthor(p.createdBy)
      );
    }
    if (!picked) {
      picked = scored.find(
        (p) => !usedIds.has(p.id) && canPlaceAuthor(p.createdBy)
      );
    }
    if (!picked) {
      picked = scored.find((p) => !usedIds.has(p.id));
    }
    if (picked) {
      usedIds.add(picked.id);
      result.push(picked);
    }
  }

  return result;
}
