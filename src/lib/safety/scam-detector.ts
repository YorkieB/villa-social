import { auth } from '@lib/firebase/app';
import type { TweetWithUser } from '../types/tweet';
import type { User } from '../types/user';

export type SafetyLevel = 'safe' | 'caution' | 'high_risk';

export type SafetyAnalysis = {
  level: SafetyLevel;
  score: number;
  signals: string[];
};

export type ReportReason =
  | 'Scam / Fake Crowdfunding'
  | 'Mass-Mention Spam'
  | 'Impersonation'
  | 'Harassment or Abuse'
  | 'Hate Speech or Discrimination'
  | 'Misinformation or Harmful Advice'
  | 'Non-Consensual or Explicit Content'
  | 'Self-Harm or Suicide'
  | 'Copyright / IP Infringement'
  | 'Other';

export type SafetyReport = {
  id: string;
  tweetId: string;
  targetUserId: string;
  targetUsername: string;
  tweetText: string;
  reason: ReportReason;
  details?: string;
  reportedBy: string;
  reportedByUsername: string;
  createdAt: string;
  status: 'open' | 'dismissed' | 'actioned';
  autoSignals?: string[];
};

export const MAX_MENTIONS_PER_POST = 5;

const HIGH_RISK_DOMAINS = [
  'chuffed.org',
  'gofundme.com',
  'paypal.me',
  'cash.app',
  'venmo.com',
  'ko-fi.com/s',
  'bit.ly',
  'tinyurl.com',
  't.me',
  'wa.me'
];

const URGENCY_BAIT_PATTERNS = [
  /one click can save/i,
  /help if u can/i,
  /help if you can/i,
  /urgent.*(donate|donation|help|save)/i,
  /seed phrase/i,
  /send.*(crypto|btc|eth|usdt|sol)/i,
  /double your/i,
  /claim.*airdrop/i,
  /whatsapp me/i
];

// Common Cyrillic/Greek/styled homoglyph characters used to evade plain-text filters
const HOMOGLYPH_REGEX =
  /[ØøєαβγδεζηθικλμνξοπρστυφχψωА-Яа-яЁёІіЇїЄєҐґℂℍℕℙℚℝℤ]/u;

export function countMentions(text: string): number {
  const matches = text.match(/@[a-zA-Z0-9_.-]+/g);
  return matches ? matches.length : 0;
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s]+/gi);
  return matches ?? [];
}

export function analyzePostSafety(
  post: Pick<TweetWithUser, 'text' | 'attachments'>,
  author?: Partial<User> | null
): SafetyAnalysis {
  const text = post.text ?? '';
  const displayName = author?.name ?? '';
  const signals: string[] = [];
  let score = 0;

  // 1. Mass-mention tag-bombing
  const mentionCount = countMentions(text);
  if (mentionCount >= MAX_MENTIONS_PER_POST) {
    score += 65;
    signals.push(`Mass-mention tag-bombing (${mentionCount} @mentions)`);
  } else if (mentionCount >= 3) {
    score += 15;
    signals.push(`Multiple mentions (${mentionCount} @mentions)`);
  }

  // 2. Unicode homoglyph / stylized evasion in name or text
  if (HOMOGLYPH_REGEX.test(displayName)) {
    score += 35;
    signals.push('Obfuscated / homoglyph characters in display name');
  }
  if (HOMOGLYPH_REGEX.test(text)) {
    score += 20;
    signals.push('Obfuscated / homoglyph characters in post text');
  }

  // 3. External crowdfunding / payment / shortener links
  const urls = extractUrls(text);
  const hasHighRiskUrl = urls.some((u) =>
    HIGH_RISK_DOMAINS.some((domain) => u.toLowerCase().includes(domain))
  );
  if (hasHighRiskUrl) {
    score += 35;
    signals.push('Unverified external donation, payment, or shortened link');
  } else if (urls.length > 0) {
    score += 5;
  }

  // 4. Urgency / financial scam phrasing
  const hasUrgencyBait = URGENCY_BAIT_PATTERNS.some((re) => re.test(text));
  if (hasUrgencyBait) {
    score += 30;
    signals.push('Urgency or financial solicitation phrasing');
  }

  // 5. Unestablished account pushing external money links
  const isNewOrSmall =
    (author?.followers?.length ?? 0) < 5 && (author?.totalTweets ?? 0) < 3;
  if (isNewOrSmall && (hasHighRiskUrl || hasUrgencyBait)) {
    score += 25;
    signals.push('New/unestablished account sharing external solicitation');
  }

  let level: SafetyLevel = 'safe';
  if (score >= 60) level = 'high_risk';
  else if (score >= 30) level = 'caution';

  return { level, score, signals };
}

const scopedKey = (base: string): string => {
  const uid = auth.currentUser?.uid;
  return uid ? `${base}_${uid}` : base;
};

const BLOCKED_STORAGE_KEY = 'villa_social_blocked_users_v1';
const REPORTS_STORAGE_KEY = 'villa_social_safety_reports_v1';

export function loadBlockedUsers(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(scopedKey(BLOCKED_STORAGE_KEY));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function blockUserId(userId: string): string[] {
  const current = loadBlockedUsers();
  if (current.includes(userId)) return current;
  const next = [...current, userId];
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(BLOCKED_STORAGE_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  return next;
}

export function unblockUserId(userId: string): string[] {
  const next = loadBlockedUsers().filter((id) => id !== userId);
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(BLOCKED_STORAGE_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  return next;
}

export function loadSafetyReports(): SafetyReport[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(scopedKey(REPORTS_STORAGE_KEY));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as SafetyReport[]) : [];
  } catch {
    return [];
  }
}

export function saveSafetyReport(report: SafetyReport): SafetyReport[] {
  const current = loadSafetyReports();
  const next = [report, ...current.filter((r) => r.id !== report.id)];
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(REPORTS_STORAGE_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  return next;
}

export function updateSafetyReportStatus(
  reportId: string,
  status: SafetyReport['status']
): SafetyReport[] {
  const next = loadSafetyReports().map((r) =>
    r.id === reportId ? { ...r, status } : r
  );
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(REPORTS_STORAGE_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  return next;
}
