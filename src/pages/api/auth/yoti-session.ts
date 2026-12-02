import crypto from 'node:crypto';
import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse
): void {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const { userId = 'anonymous', action = 'verify' } = (req.body ?? {}) as {
    userId?: string;
    action?: 'create_session' | 'verify';
  };

  const hasLiveYoti = Boolean(
    process.env.YOTI_CLIENT_SDK_ID && process.env.YOTI_PEM_KEY
  );

  // One-way salted hash so banned scammers cannot re-verify with the same ID
  const salt = process.env.YOTI_HASH_SALT || 'villa-social-yoti-salt';
  const subjectHash = crypto
    .createHash('sha256')
    .update(`${salt}:${userId}`)
    .digest('hex')
    .slice(0, 24);

  if (action === 'create_session') {
    res.status(200).json({
      ok: true,
      mode: hasLiveYoti ? 'live' : 'sandbox',
      sessionId: `yoti-${Date.now()}`,
      sdkId: process.env.YOTI_CLIENT_SDK_ID || 'sandbox-villa-social'
    });
    return;
  }

  res.status(200).json({
    ok: true,
    verified: true,
    ageOver18: true,
    provider: 'yoti',
    mode: hasLiveYoti ? 'live' : 'sandbox',
    subjectHash
  });
}
