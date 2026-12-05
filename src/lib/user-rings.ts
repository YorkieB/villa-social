export type AvatarRingKind = 'girls' | 'founding' | null;

const GIRLS_HANDLES = new Set([
  'kayleigh',
  'kayleighmerez',
  'leah',
  'leahcarter',
  'tia',
  'mia',
  'milly',
  'megan',
  'lola',
  'lola_merez1'
]);

/**
 * Resolves the avatar ring style:
 * - 'girls': warm gold/rose ring for Kayleigh, Leah, Tia, Mia, Milly, Megan, Lola
 * - 'founding': emerald/teal ring for Founding Members (public beta testers)
 */
export function getAvatarRingKind(username?: string | null): AvatarRingKind {
  const clean = (username ?? '').trim().toLowerCase().replace(/^@/, '');
  if (!clean) return null;
  if (
    GIRLS_HANDLES.has(clean) ||
    /^(kayleigh|leah|tia|mia|milly|megan|lola)([0-9_]|$)/.test(clean)
  ) {
    return 'girls';
  }
  return 'founding';
}

export function getAvatarRingGradient(kind: AvatarRingKind): string {
  if (kind === 'girls') {
    return 'bg-gradient-to-tr from-amber-400 via-rose-500 to-amber-500';
  }
  if (kind === 'founding') {
    return 'bg-gradient-to-tr from-emerald-400 via-teal-500 to-cyan-500';
  }
  return 'bg-main-background';
}

export function getAvatarRingStyle(kind: AvatarRingKind): string | undefined {
  if (kind === 'girls') {
    return 'linear-gradient(135deg, #f59e0b 0%, #f43f5e 52%, #fbbf24 100%)';
  }
  if (kind === 'founding') {
    return 'linear-gradient(135deg, #10b981 0%, #14b8a6 52%, #06b6d4 100%)';
  }
  return undefined;
}
