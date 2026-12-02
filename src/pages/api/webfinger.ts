import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse
): void {
  const resource = String(req.query.resource ?? '');
  if (!resource.startsWith('acct:')) {
    res.status(400).json({ error: 'Expected acct:username@domain resource' });
    return;
  }

  const withoutPrefix = resource.slice(5);
  const [username, domain] = withoutPrefix.split('@');
  const host = domain || req.headers.host || 'villasocial.uk';
  const proto = host.includes('localhost') ? 'http' : 'https';
  const baseUrl = `${proto}://${host}`;

  res.setHeader('Content-Type', 'application/jrd+json; charset=utf-8');
  res.status(200).json({
    subject: `acct:${username}@${host}`,
    aliases: [`${baseUrl}/user/${username}`],
    links: [
      {
        rel: 'self',
        type: 'application/activity+json',
        href: `${baseUrl}/api/ap/actor/${encodeURIComponent(username)}`
      },
      {
        rel: 'http://webfinger.net/rel/profile-page',
        type: 'text/html',
        href: `${baseUrl}/user/${encodeURIComponent(username)}`
      }
    ]
  });
}
