import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth } from '@lib/firebase/app';
import {
  moderationQueueCollection,
  reportsCollection,
  usersCollection
} from '@lib/firebase/collections';
import type { TweetWithUser } from '../types/tweet';
import type { User } from '../types/user';

export type SafetyLevel = 'safe' | 'caution' | 'high_risk';

export type SafetyAnalysis = {
  level: SafetyLevel;
  score: number;
  signals: string[];
};

export type ModerationAction = 'allow' | 'shield' | 'quarantine' | 'block';
export type ModerationSeverity = 'none' | 'low' | 'medium' | 'high' | 'critical';
export type ModerationCategory =
  | 'clean'
  | 'scam'
  | 'spam'
  | 'impersonation'
  | 'harassment'
  | 'self_harm';

export type ModerationDecision = {
  action: ModerationAction;
  severity: ModerationSeverity;
  category: ModerationCategory;
  score: number;
  signals: string[];
  isCrisis?: boolean;
};

export type ModerationQueueItem = {
  id: string;
  tweetId?: string;
  contentType: 'post' | 'reply' | 'reel' | 'dm';
  text: string;
  authorId: string;
  authorUsername: string;
  action: ModerationAction;
  severity: ModerationSeverity;
  category: ModerationCategory;
  score: number;
  signals: string[];
  status: 'open' | 'approved' | 'removed';
  createdAtMs: number;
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
  'rb.gy',
  't.co',
  'lnkd.in',
  't.me',
  'wa.me',
  'discord.gg',
  'linktr.ee'
];

const URGENCY_BAIT_PATTERNS = [
  /one click can save/i,
  /help if u can/i,
  /help if you can/i,
  /urgent.*(donate|donation|help|save|transfer)/i,
  /seed phrase/i,
  /recovery phrase/i,
  /private key/i,
  /send.*(crypto|btc|eth|usdt|sol|usdc|bnb)/i,
  /double your/i,
  /guaranteed.*(profit|return|income)/i,
  /claim.*(airdrop|reward|bonus|prize)/i,
  /whatsapp me/i,
  /telegram me/i,
  /dm me for.*(profit|forex|crypto|binary|flip)/i,
  /cash\s*app\s*flip/i,
  /sugar\s*(daddy|mommy|baby).*allowance/i,
  /account\s*(hacked|recovery|unlock)\s*(agent|expert|service)/i,
  /verify your account.*(link|immediately|24 hours|suspended)/i,
  /villa\s*social\s*(support|admin|team).*(verify|password|code|pin)/i
];

const SEVERE_ABUSE_PATTERNS = [
  /\b(kys|kill yourself|go die)\b/i,
  /\b(nigg(?:er|a)s?|fagg?ots?|kikes?|spics?|chinks?|wetbacks?|trann(?:y|ies))\b/i,
  /\bi will (kill|murder|shoot|stab|bomb) you\b/i
];

const SELF_HARM_CRISIS_PATTERNS = [
  /\b(want to die|kill myself|end my life|commit suicide|suicidal|self[- ]harm|cut myself)\b/i
];

// Common Cyrillic/Greek/styled homoglyph characters used to evade plain-text filters
const HOMOGLYPH_REGEX =
  /[ØøєαβγδεζηθικλμνξοπρστυφχψωА-Яа-яЁёІіЇїЄєҐґℂℍℕℙℚℝℤ]/u;

const CONFUSABLE_MAP: Record<string, string> = {
  а: 'a',
  е: 'e',
  о: 'o',
  р: 'p',
  с: 'c',
  у: 'y',
  х: 'x',
  і: 'i',
  ø: 'o',
  Ø: 'o',
  α: 'a',
  ε: 'e',
  ο: 'o',
  ρ: 'p',
  '@': 'a',
  '$': 's',
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't'
};

export function normalizeForModeration(input: string): string {
  const stripped = input
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
  let out = '';
  for (const ch of stripped) {
    out += CONFUSABLE_MAP[ch] ?? ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function countMentions(text: string): number {
  const matches = text.match(/@[a-zA-Z0-9_.-]+/g);
  return matches ? matches.length : 0;
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s]+/gi);
  return matches ?? [];
}

export function checkDuplicateFlood(
  text: string,
  recentTexts: string[] = []
): boolean {
  const clean = normalizeForModeration(text).toLowerCase();
  if (clean.length < 12) return false;
  let dupes = 0;
  for (const prev of recentTexts) {
    if (normalizeForModeration(prev).toLowerCase() === clean) {
      dupes += 1;
    }
  }
  return dupes >= 2;
}

export function analyzePostSafety(
  post: Pick<TweetWithUser, 'text' | 'attachments'>,
  author?: Partial<User> | null
): SafetyAnalysis {
  const decision = evaluateContentModeration(post.text ?? '', author);
  let level: SafetyLevel = 'safe';
  if (decision.score >= 60) level = 'high_risk';
  else if (decision.score >= 30) level = 'caution';
  return { level, score: decision.score, signals: decision.signals };
}

export function evaluateContentModeration(
  rawText: string,
  author?: Partial<User> | null,
  options: { recentTexts?: string[]; contentType?: 'post' | 'reply' | 'reel' | 'dm' } = {}
): ModerationDecision {
  const text = rawText ?? '';
  const normalized = normalizeForModeration(text);
  const displayName = author?.name ?? '';
  const signals: string[] = [];
  let score = 0;
  let category: ModerationCategory = 'clean';
  let isCrisis = false;

  // 1. Self-harm / crisis detection (non-punitive support)
  if (
    SELF_HARM_CRISIS_PATTERNS.some((re) => re.test(text) || re.test(normalized))
  ) {
    score = Math.max(score, 80);
    category = 'self_harm';
    isCrisis = true;
    signals.push('Self-harm or crisis language detected');
  }

  // 2. Severe slurs / violent threats
  if (
    SEVERE_ABUSE_PATTERNS.some((re) => re.test(text) || re.test(normalized))
  ) {
    score = Math.max(score, 95);
    category = 'harassment';
    signals.push('Severe hate speech, slur, or violent threat detected');
  }

  // 3. Mass-mention tag-bombing
  const mentionCount = countMentions(text);
  if (mentionCount >= MAX_MENTIONS_PER_POST) {
    score += 65;
    if (category === 'clean') category = 'spam';
    signals.push(`Mass-mention tag-bombing (${mentionCount} @mentions)`);
  } else if (mentionCount >= 3) {
    score += 15;
    signals.push(`Multiple mentions (${mentionCount} @mentions)`);
  }

  // 4. Duplicate copy-paste flood
  if (checkDuplicateFlood(text, options.recentTexts)) {
    score += 65;
    if (category === 'clean') category = 'spam';
    signals.push('Repeated copy-paste spam flood detected');
  }

  // 5. Unicode homoglyph / stylized evasion in name or text
  if (HOMOGLYPH_REGEX.test(displayName)) {
    score += 35;
    if (category === 'clean') category = 'impersonation';
    signals.push('Obfuscated / homoglyph characters in display name');
  }
  if (HOMOGLYPH_REGEX.test(text)) {
    score += 20;
    signals.push('Obfuscated / homoglyph characters in text');
  }

  // 6. External crowdfunding / payment / shortener links
  const urls = extractUrls(text);
  const hasHighRiskUrl = urls.some((u) =>
    HIGH_RISK_DOMAINS.some((domain) => u.toLowerCase().includes(domain))
  );
  if (hasHighRiskUrl) {
    score += 40;
    if (category === 'clean') category = 'scam';
    signals.push('Unverified external payment, crypto, or shortened link');
  } else if (urls.length > 0) {
    score += 5;
  }

  // 7. Financial scam, crypto bait, or official impersonation phrasing
  const hasScamPhrase = URGENCY_BAIT_PATTERNS.some(
    (re) => re.test(text) || re.test(normalized)
  );
  if (hasScamPhrase) {
    score += 55;
    category = 'scam';
    signals.push('Financial scam, phishing, or account-impersonation phrasing');
  }

  // 8. Brand-new account pushing external solicitation links
  const isNewOrSmall =
    (author?.followers?.length ?? 0) < 5 && (author?.totalTweets ?? 0) < 3;
  if (isNewOrSmall && (hasHighRiskUrl || hasScamPhrase)) {
    score += 30;
    category = 'scam';
    signals.push('New/unestablished account sharing external solicitation');
  }

  let severity: ModerationSeverity = 'none';
  let action: ModerationAction = 'allow';

  if (score >= 85 || isCrisis) {
    severity = 'critical';
    action = 'block';
  } else if (score >= 60) {
    severity = 'high';
    action = 'quarantine';
  } else if (score >= 30) {
    severity = 'medium';
    action = 'shield';
  } else if (score > 0 && signals.length > 0) {
    severity = 'low';
    action = 'allow';
  }

  return { action, severity, category, score, signals, isCrisis };
}

export function checkUserPostingAllowed(user?: Partial<User> | null): {
  allowed: boolean;
  reason?: string;
} {
  if (!user) return { allowed: true };
  if (user.suspended) {
    return {
      allowed: false,
      reason:
        user.moderationNote ||
        'Your account is currently suspended. You can submit an appeal in Trust & Safety (/safety).'
    };
  }
  const mutedMs = user.mutedUntil?.toMillis?.() ?? 0;
  if (mutedMs > Date.now()) {
    const minsLeft = Math.max(1, Math.ceil((mutedMs - Date.now()) / 60000));
    const hoursLeft = Math.floor(minsLeft / 60);
    const label =
      hoursLeft >= 1 ? `${hoursLeft}h ${minsLeft % 60}m` : `${minsLeft}m`;
    return {
      allowed: false,
      reason: `Posting is temporarily paused for ${label} due to moderation strikes. Visit /safety to review or appeal.`
    };
  }
  return { allowed: true };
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

export function syncBlockedUsersFromProfile(
  firestoreBlocked?: string[] | null
): string[] {
  const local = loadBlockedUsers();
  const merged = Array.from(
    new Set([...(Array.isArray(firestoreBlocked) ? firestoreBlocked : []), ...local])
  );
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(BLOCKED_STORAGE_KEY), JSON.stringify(merged));
  }
  return merged;
}

export function blockUserId(userId: string): string[] {
  const current = loadBlockedUsers();
  if (current.includes(userId)) return current;
  const next = [...current, userId];
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(BLOCKED_STORAGE_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  const uid = auth.currentUser?.uid;
  if (uid) {
    void updateDoc(doc(usersCollection, uid), {
      blockedUsers: next
    }).catch(() => undefined);
  }
  return next;
}

export function unblockUserId(userId: string): string[] {
  const next = loadBlockedUsers().filter((id) => id !== userId);
  if (typeof window !== 'undefined') {
    localStorage.setItem(scopedKey(BLOCKED_STORAGE_KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('villa-safety-updated'));
  }
  const uid = auth.currentUser?.uid;
  if (uid) {
    void updateDoc(doc(usersCollection, uid), {
      blockedUsers: next
    }).catch(() => undefined);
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
  if (auth.currentUser?.uid) {
    void setDoc(doc(reportsCollection, report.id), {
      ...report,
      reportedBy: auth.currentUser.uid,
      createdAtServer: serverTimestamp()
    }).catch(() => undefined);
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

export async function enqueueModerationItem(
  item: Omit<ModerationQueueItem, 'id' | 'status' | 'createdAtMs'>
): Promise<void> {
  if (!auth.currentUser?.uid) return;
  const id = `mq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await setDoc(doc(moderationQueueCollection, id), {
    ...item,
    id,
    authorId: auth.currentUser.uid,
    status: 'open',
    createdAtMs: Date.now(),
    createdAt: serverTimestamp()
  }).catch(() => undefined);
}
