import type { User } from '../types/user';

export type TrustTier = 'probation' | 'standard' | 'trusted';

export type TrustPermissions = {
  tier: TrustTier;
  maxMentions: number;
  allowExternalLinks: boolean;
  allowColdDMs: boolean;
  maxPostsPerHour: number;
};

export type ValidationResult = {
  ok: boolean;
  reason?: string;
};

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
  'fakeinbox.com'
]);

const RESERVED_HANDLES = new Set([
  'admin',
  'administrator',
  'support',
  'helpdesk',
  'villasocial',
  'villa',
  'kmrecords',
  'kmradio',
  'kmradiouk',
  'kayleighmerez',
  'samreid',
  'moderator',
  'safety'
]);

const IMPERSONATION_PATTERNS = [
  /(^|_|-)(support|helpdesk|official|verify|admin|mod)(_|-|$)/i
];

const HOMOGLYPH_REGEX =
  /[ØøєαβγδεζηθικλμνξοπρστυφχψωА-Яа-яЁёІіЇїЄєҐґℂℍℕℙℚℝℤ]/u;

export function isOfficialRosterEmail(email?: string | null): boolean {
  const cleanEmail = (email ?? '').trim().toLowerCase();
  if (!cleanEmail) return false;
  return (
    /@(hollymail\.co\.uk|kmrecords\.uk|villasocial\.app)$/i.test(cleanEmail) ||
    cleanEmail === 'yorkiebrown96@gmail.com' ||
    cleanEmail === 'yorkie@yorkiebrown.uk'
  );
}

export function validateSignupEmail(email: string): ValidationResult {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf('@');
  if (!trimmed || atIndex <= 0) {
    return { ok: false, reason: 'Please provide a valid email address.' };
  }
  const domain = trimmed.slice(atIndex + 1);
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      ok: false,
      reason:
        'Disposable or temporary email addresses are not permitted on Villa Social.'
    };
  }
  return { ok: true };
}

export function validateSignupIdentity(
  name: string,
  username: string,
  allowExistingOfficial = false
): ValidationResult {
  const cleanName = name.trim();
  const cleanHandle = username.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, reason: 'Display name must be at least 2 characters.' };
  }

  if (HOMOGLYPH_REGEX.test(cleanName) || HOMOGLYPH_REGEX.test(cleanHandle)) {
    return {
      ok: false,
      reason:
        'Display name and username cannot contain lookalike / obfuscated Unicode characters.'
    };
  }

  if (!/^[a-z0-9_]{3,20}$/.test(cleanHandle)) {
    return {
      ok: false,
      reason:
        'Username must be 3-20 characters using only letters, numbers, or underscores.'
    };
  }

  if (!allowExistingOfficial) {
    if (RESERVED_HANDLES.has(cleanHandle)) {
      return {
        ok: false,
        reason: `The handle @${cleanHandle} is reserved.`
      };
    }
    if (IMPERSONATION_PATTERNS.some((re) => re.test(cleanHandle))) {
      return {
        ok: false,
        reason:
          'Handles containing support, helpdesk, official, verify, or admin are restricted to prevent impersonation.'
      };
    }
  }

  return { ok: true };
}

const PROBATION_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const GRANDFATHER_BEFORE_MS = Date.parse('2026-12-08T18:00:00Z');
const OWNER_EXEMPT_USERNAMES = new Set([
  'kayleigh',
  'kayleighmerez',
  'yorkiebrown159'
]);
const OWNER_EXEMPT_IDS = new Set(['zRnHS9YzSDZvxF5hNsSqXeEw3hu2']);

export function resolveTrustTier(
  user?: Partial<User> | null,
  nowMs: number = Date.now()
): TrustTier {
  const uname = user?.username?.toLowerCase() ?? '';
  if (
    user?.verified ||
    user?.identityVerified ||
    user?.trustTier === 'trusted' ||
    OWNER_EXEMPT_USERNAMES.has(uname) ||
    (user?.id && OWNER_EXEMPT_IDS.has(user.id))
  ) {
    return 'trusted';
  }
  if (process.env.NEXT_PUBLIC_PROBATION_ENABLED === 'false') {
    return 'standard';
  }
  if (!user) return 'probation';
  if (user.trustTier === 'standard') return 'standard';

  const createdMs =
    typeof (user.createdAt as { toMillis?: () => number } | undefined)?.toMillis ===
    'function'
      ? (user.createdAt as { toMillis: () => number }).toMillis()
      : null;

  if (createdMs !== null) {
    if (createdMs < GRANDFATHER_BEFORE_MS) {
      return 'standard';
    }
    return nowMs - createdMs < PROBATION_DAYS_MS ? 'probation' : 'standard';
  }

  return user.trustTier === 'probation' ? 'probation' : 'standard';
}

export function getTrustPermissions(
  user?: Partial<User> | null,
  nowMs: number = Date.now()
): TrustPermissions {
  const tier = resolveTrustTier(user, nowMs);
  if (tier === 'probation') {
    return {
      tier,
      maxMentions: 2,
      allowExternalLinks: false,
      allowColdDMs: false,
      maxPostsPerHour: 3
    };
  }
  return {
    tier,
    maxMentions: 5,
    allowExternalLinks: true,
    allowColdDMs: true,
    maxPostsPerHour: tier === 'trusted' ? 60 : 30
  };
}
