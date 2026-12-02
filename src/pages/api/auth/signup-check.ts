import type { NextApiRequest, NextApiResponse } from 'next';
import {
  validateSignupEmail,
  validateSignupIdentity
} from '@lib/safety/signup-guard';

const ipAttempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse
): void {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Method not allowed' });
    return;
  }

  const ip =
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : req.socket.remoteAddress) || 'unknown';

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

  if (process.env.VILLA_INVITE_ONLY === 'true') {
    const validCodes = (process.env.VILLA_INVITE_CODES ?? 'VILLA-MUSIC-2026')
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);
    if (!validCodes.includes(inviteCode.trim().toUpperCase())) {
      res.status(403).json({
        ok: false,
        reason: 'A valid Villa Social invite code is required.'
      });
      return;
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
    const idCheck = validateSignupIdentity(name, username);
    if (!idCheck.ok) {
      res.status(400).json(idCheck);
      return;
    }
  }

  res.status(200).json({
    ok: true,
    assignedTier: 'probation',
    yotiAvailable: true
  });
}
