import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse
): void {
  const username = String(req.query.username ?? 'member');
  const host = req.headers.host || 'villasocial.uk';
  const proto = host.includes('localhost') ? 'http' : 'https';
  const baseUrl = `${proto}://${host}`;
  const actorUrl = `${baseUrl}/api/ap/actor/${encodeURIComponent(username)}`;

  res.setHeader('Content-Type', 'application/activity+json; charset=utf-8');
  res.status(200).json({
    '@context': [
      'https://www.w3.org/ns/activitystreams',
      'https://w3id.org/security/v1'
    ],
    id: actorUrl,
    type: 'Person',
    preferredUsername: username,
    name: username,
    summary: 'Villa Social member on the open Fediverse (ActivityPub).',
    url: `${baseUrl}/user/${encodeURIComponent(username)}`,
    inbox: `${baseUrl}/api/ap/inbox`,
    outbox: `${baseUrl}/api/ap/outbox`,
    discoverable: true
  });
}
