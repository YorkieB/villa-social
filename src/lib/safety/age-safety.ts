import { auth } from '@lib/firebase/app';
import type { ContentRating, TweetWithUser } from '../types/tweet';
import type { User } from '../types/user';

export type AgeGroup = 'under_18' | 'adult' | 'unspecified';

export type AgeSafetyState = {
  ageGroup: AgeGroup;
  ageVerified: boolean;
  ageCheckMethod?: 'dob_declared' | 'provider_verified';
  hideSensitiveForAdults: boolean;
};

export type AgeClassification = {
  rating: ContentRating;
  reasons: string[];
};

export type ViewerDecision = 'allow' | 'shield' | 'block';

export const DEFAULT_AGE_SAFETY_STATE: AgeSafetyState = {
  ageGroup: 'unspecified',
  ageVerified: false,
  hideSensitiveForAdults: true
};

const AGE_SAFETY_STORAGE_KEY = 'villa_social_age_safety_v1';
const getAgeKey = (): string => {
  const uid = auth.currentUser?.uid;
  return uid ? `${AGE_SAFETY_STORAGE_KEY}_${uid}` : AGE_SAFETY_STORAGE_KEY;
};

const MATURE_18_PATTERNS = [
  /\b(nsfw|18\+|onlyfans|porn|xxx|nude|nudes|escort)\b/i,
  /\b(bet365|draftkings|fanduel|sportsbook|online casino|slots|gambling)\b/i,
  /\b(gore|beheading|self-harm|suicide)\b/i
];

const EXPLICIT_LYRIC_PATTERNS = [
  /\b(explicit|parental advisory|uncensored)\b/i
];

export function classifyAgeSafety(
  post: Pick<TweetWithUser, 'text' | 'attachments' | 'contentRating'>,
  _author?: Partial<User> | null
): AgeClassification {
  const reasons: string[] = [];
  let rating: ContentRating = post.contentRating ?? 'general';

  if (post.contentRating === 'mature_18') {
    reasons.push('Marked 18+ / Mature by creator');
  } else if (post.contentRating === 'explicit') {
    reasons.push('Marked Explicit by creator');
  }

  const combinedText = `${post.text ?? ''} ${
    post.attachments?.map((a) => a.name).join(' ') ?? ''
  }`;

  if (MATURE_18_PATTERNS.some((re) => re.test(combinedText))) {
    rating = 'mature_18';
    reasons.push('Adult, gambling, or graphic 18+ content detected');
  } else if (
    rating === 'general' &&
    EXPLICIT_LYRIC_PATTERNS.some((re) => re.test(combinedText))
  ) {
    rating = 'explicit';
    reasons.push('Explicit lyrics / mature language tag detected');
  }

  return { rating, reasons };
}

export function canViewerSeePost(
  rating: ContentRating,
  viewerAgeGroup: AgeGroup = 'unspecified',
  hideSensitiveForAdults = true
): ViewerDecision {
  if (rating === 'general') return 'allow';

  // Safe-by-default: under_18 and unspecified accounts cannot view mature_18
  if (viewerAgeGroup === 'under_18' || viewerAgeGroup === 'unspecified') {
    if (rating === 'mature_18') return 'block';
    // Mild explicit music tags are shielded/blocked for youth
    return 'block';
  }

  // Verified 18+ adults
  if (hideSensitiveForAdults) return 'shield';
  return 'allow';
}

export function canPostExplicitContent(state: AgeSafetyState): boolean {
  return state.ageGroup === 'adult' && state.ageVerified;
}

export function calculateAgeFromDob(
  dobIso: string,
  now: Date = new Date()
): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return null;
  const [y, m, d] = dobIso.split('-').map(Number);
  const birth = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(birth.getTime())) return null;
  let age = now.getUTCFullYear() - y;
  const monthDiff = now.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d)) {
    age -= 1;
  }
  return age;
}

export function loadAgeSafetyState(): AgeSafetyState {
  if (typeof window === 'undefined') return DEFAULT_AGE_SAFETY_STATE;
  try {
    const raw = localStorage.getItem(getAgeKey());
    if (!raw) return DEFAULT_AGE_SAFETY_STATE;
    const parsed = JSON.parse(raw) as Partial<AgeSafetyState>;
    return {
      ageGroup:
        parsed.ageGroup === 'adult' ||
        parsed.ageGroup === 'under_18' ||
        parsed.ageGroup === 'unspecified'
          ? parsed.ageGroup
          : 'unspecified',
      ageVerified: Boolean(parsed.ageVerified),
      ageCheckMethod: parsed.ageCheckMethod,
      hideSensitiveForAdults:
        typeof parsed.hideSensitiveForAdults === 'boolean'
          ? parsed.hideSensitiveForAdults
          : true
    };
  } catch {
    return DEFAULT_AGE_SAFETY_STATE;
  }
}

export function saveAgeSafetyState(state: AgeSafetyState): AgeSafetyState {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(getAgeKey(), JSON.stringify(state));
      window.dispatchEvent(new Event('villa-age-safety-updated'));
    } catch {
      // ignore storage errors
    }
  }
  return state;
}
