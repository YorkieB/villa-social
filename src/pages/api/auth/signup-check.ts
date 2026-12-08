import type { NextApiRequest, NextApiResponse } from 'next';
import {
  isOfficialRosterEmail,
  validateSignupEmail,
  validateSignupIdentity
} from '@lib/safety/signup-guard';
import { validateInviteCode } from '@lib/firebase/invites';

const ipAttempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Method not allowed' });
    return;
  }

  const cfIp = req.headers['cf-connecting-ip'];
  const xff = req.headers['x-forwarded-for'];
  const ip =
    (typeof cfIp === 'string'
      ? cfIp.trim()
      : typeof xff === 'string'
        ? xff.split(',')[0].trim()
        : req.socket?.remoteAddress) || 'unknown';

  const now = Date.now();
  const entry = ipAttempts.get(ip);
  if (entry && now < entry.resetAt) {
    if (entry.count >= MAX_ATTEMPTS) {
      res.status(429).json({
        ok: false,
        reason: 'Too many sign-up attempts. Please wait a few minutes.'
      });
      return;
    }
    entry.count += 1;
  } else {
    ipAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  }

  const { email = '', name = '', username = '', inviteCode = '' } = (req.body ??
    {}) as {
    email?: string;
    name?: string;
    username?: string;
    inviteCode?: string;
  };

  const normalizedCode = inviteCode.trim().toUpperCase();
  const envCodes = (process.env.VILLA_INVITE_CODES ?? '')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);

  if (process.env.VILLA_INVITE_ONLY === 'true' || normalizedCode.length > 0) {
    if (!normalizedCode) {
      res.status(403).json({
        ok: false,
        reason: 'A valid Villa Social invite code is required.'
      });
      return;
    }

    if (!envCodes.includes(normalizedCode)) {
      const firestoreCheck = await validateInviteCode(normalizedCode);
      if (!firestoreCheck.ok) {
        res.status(403).json({
          ok: false,
          reason:
            firestoreCheck.reason ??
            'A valid Villa Social invite code is required.'
        });
        return;
      }
    }
  }

  if (email) {
    const emailCheck = validateSignupEmail(email);
    if (!emailCheck.ok) {
      res.status(400).json(emailCheck);
      return;
    }
  }

  if (name || username) {
    const handleToCheck =
      username.trim() ||
      name
        .trim()
        .replace(/[^a-zA-Z0-9_]/g, '')
        .slice(0, 14)
        .padEnd(3, '0') ||
      'member123';
    const idCheck = validateSignupIdentity(
      name || handleToCheck,
      handleToCheck,
      isOfficialRosterEmail(email)
    );
    if (!idCheck.ok) {
      res.status(400).json(idCheck);
      return;
    }
  }

  res.status(200).json({
    ok: true,
    assignedTier: 'probation',
    yotiAvailable: process.env.NEXT_PUBLIC_YOTI_ENABLED !== 'false'
  });
}
