import type { NextApiRequest, NextApiResponse } from 'next';

type GifItem = {
  id: string;
  title: string;
  media_formats: {
    tinygif: { url: string };
    gif: { url: string };
  };
};

const CURATED_GIFS: GifItem[] = [
  {
    id: 'music-guitar-1',
    title: 'Acoustic Guitar Jam',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/l0HlBO7eyXzSZkJri/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif' }
    }
  },
  {
    id: 'music-vinyl-2',
    title: 'Spinning Vinyl Record',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/tqfS3mgQU28ko/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/tqfS3mgQU28ko/giphy.gif' }
    }
  },
  {
    id: 'music-dance-3',
    title: 'Vibing to the Track',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/blSTtZehjAZ8I/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/blSTtZehjAZ8I/giphy.gif' }
    }
  },
  {
    id: 'react-clap-5',
    title: 'Standing Ovation Applause',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/l3q2XhfQ8oCkm1Ts4/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/l3q2XhfQ8oCkm1Ts4/giphy.gif' }
    }
  },
  {
    id: 'react-coffee-6',
    title: 'Morning Coffee Brew',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/3oriO04qxVReM5rJEA/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/3oriO04qxVReM5rJEA/giphy.gif' }
    }
  },
  {
    id: 'react-cheers-7',
    title: 'Cheers Celebrate',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/g9582DNuQppxC/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif' }
    }
  },
  {
    id: 'react-rock-8',
    title: 'Rock On Concert Crowd',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/3o6ZtjUZAD5Lf0QFLW/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/3o6ZtjUZAD5Lf0QFLW/giphy.gif' }
    }
  },
  {
    id: 'react-wave-9',
    title: 'Hello Wave Friendly',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/3o7abB06u9bNzA8lu8/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/3o7abB06u9bNzA8lu8/giphy.gif' }
    }
  },
  {
    id: 'react-headphones-10',
    title: 'Headphones Listening',
    media_formats: {
      tinygif: { url: 'https://media.giphy.com/media/l41lFw057lAJQMwg0/200w.gif' },
      gif: { url: 'https://media.giphy.com/media/l41lFw057lAJQMwg0/giphy.gif' }
    }
  }
];

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ results: GifItem[]; liveSearch?: boolean }>
): Promise<void> {
  const q = String(req.query.q ?? '').trim();
  const giphyKey = process.env.GIPHY_API_KEY;
  const tenorKey = process.env.TENOR_API_KEY;

  if (giphyKey) {
    try {
      const endpoint = q
        ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(
            giphyKey
          )}&q=${encodeURIComponent(q)}&limit=20&rating=pg`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(
            giphyKey
          )}&limit=20&rating=pg`;
      const r = await fetch(endpoint);
      if (r.ok) {
        const json = (await r.json()) as {
          data?: Array<{
            id: string;
            title?: string;
            images?: {
              fixed_width?: { url: string };
              original?: { url: string };
            };
          }>;
        };
        const mapped: GifItem[] = (json.data ?? [])
          .filter((g) => g.images?.fixed_width?.url && g.images?.original?.url)
          .map((g) => ({
            id: g.id,
            title: g.title || 'GIF',
            media_formats: {
              tinygif: { url: g.images?.fixed_width?.url as string },
              gif: { url: g.images?.original?.url as string }
            }
          }));
        if (mapped.length) {
          res.status(200).json({ results: mapped });
          return;
        }
      }
    } catch {
      /* fallback below */
    }
  }

  if (tenorKey) {
    try {
      const endpoint = q
        ? `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(
            q
          )}&key=${encodeURIComponent(tenorKey)}&limit=20&media_filter=tinygif,gif`
        : `https://tenor.googleapis.com/v2/featured?key=${encodeURIComponent(
            tenorKey
          )}&limit=20&media_filter=tinygif,gif`;
      const r = await fetch(endpoint);
      if (r.ok) {
        const json = (await r.json()) as { results?: GifItem[] };
        if (json.results?.length) {
          res.status(200).json({ results: json.results });
          return;
        }
      }
    } catch {
      /* fallback below */
    }
  }

  const low = q.toLowerCase();
  const filtered =
    low && low !== 'music'
      ? CURATED_GIFS.filter((g) => g.title.toLowerCase().includes(low))
      : CURATED_GIFS;

  res.status(200).json({ results: filtered, liveSearch: false });
}
