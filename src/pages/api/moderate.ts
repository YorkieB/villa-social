import { evaluateContentModeration } from '@lib/safety/scam-detector';
import type { NextApiRequest, NextApiResponse } from 'next';

type ModerateBody = {
  text?: string;
  contentType?: 'post' | 'reply' | 'reel' | 'dm';
  authorName?: string;
  followersCount?: number;
  totalTweets?: number;
  recentTexts?: string[];
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = (req.body ?? {}) as ModerateBody;
  const text = typeof body.text === 'string' ? body.text : '';
  const contentType = body.contentType ?? 'post';
  const recentTexts = Array.isArray(body.recentTexts)
    ? body.recentTexts.filter((t): t is string => typeof t === 'string')
    : [];

  const decision = evaluateContentModeration(
    text,
    {
      name: body.authorName ?? '',
      followers: new Array(Math.max(0, body.followersCount ?? 0)).fill('x'),
      totalTweets: body.totalTweets ?? 0
    },
    { recentTexts, contentType }
  );

  res.status(200).json(decision);
}
