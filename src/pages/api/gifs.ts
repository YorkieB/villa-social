import type { NextApiRequest, NextApiResponse } from 'next';

type GifItem = {
  id: string;
  title: string;
  media_formats: {
    tinygif: { url: string };
    gif: { url: string };
  };
};

const ORIGINAL_REACTION_GIFS: GifItem[] = [
  {
    id: 'villa-kayleigh',
    title: 'Kayleigh Laughing Happy Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_kayleigh.gif' },
      gif: { url: '/gifs/reactions/full/villa_kayleigh.gif' }
    }
  },
  {
    id: 'villa-lola',
    title: 'Lola Blowing Kiss Love Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_lola.gif' },
      gif: { url: '/gifs/reactions/full/villa_lola.gif' }
    }
  },
  {
    id: 'villa-leah',
    title: 'Leah Thumbs Up Yes Chill Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_leah.gif' },
      gif: { url: '/gifs/reactions/full/villa_leah.gif' }
    }
  },
  {
    id: 'villa-tia',
    title: 'Tia Shocked OMG Excited Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_tia.gif' },
      gif: { url: '/gifs/reactions/full/villa_tia.gif' }
    }
  },
  {
    id: 'villa-megan',
    title: 'Megan Cozy Coffee Smile Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_megan.gif' },
      gif: { url: '/gifs/reactions/full/villa_megan.gif' }
    }
  },
  {
    id: 'villa-amelia',
    title: 'Amelia Clapping Applause Yay Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_amelia.gif' },
      gif: { url: '/gifs/reactions/full/villa_amelia.gif' }
    }
  },
  {
    id: 'villa-chloe',
    title: 'Chloe Wink Cheeky Smile Villa Girl',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/villa_chloe.gif' },
      gif: { url: '/gifs/reactions/full/villa_chloe.gif' }
    }
  },
  {
    id: 'orig-frustrated',
    title: 'Frustrated Annoyed Ugh Exasperated',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/frustrated.gif' },
      gif: { url: '/gifs/reactions/full/frustrated.gif' }
    }
  },
  {
    id: 'orig-laughing',
    title: 'Laughing LOL Haha Funny',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/laughing.gif' },
      gif: { url: '/gifs/reactions/full/laughing.gif' }
    }
  },
  {
    id: 'orig-celebrating',
    title: 'Celebrating Hyped Yay Party Win',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/celebrating.gif' },
      gif: { url: '/gifs/reactions/full/celebrating.gif' }
    }
  },
  {
    id: 'orig-shocked',
    title: 'Shocked Mind Blown OMG Surprised',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/shocked.gif' },
      gif: { url: '/gifs/reactions/full/shocked.gif' }
    }
  },
  {
    id: 'orig-eyeroll',
    title: 'Eye Roll Sarcastic Unimpressed',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/eyeroll.gif' },
      gif: { url: '/gifs/reactions/full/eyeroll.gif' }
    }
  },
  {
    id: 'orig-facepalm',
    title: 'Facepalm Awkward Cringe Embarrassed',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/facepalm.gif' },
      gif: { url: '/gifs/reactions/full/facepalm.gif' }
    }
  },
  {
    id: 'orig-sad',
    title: 'Sad Crying Tears Heartbroken',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/sad.gif' },
      gif: { url: '/gifs/reactions/full/sad.gif' }
    }
  },
  {
    id: 'orig-angry',
    title: 'Angry Mad Furious Rage',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/angry.gif' },
      gif: { url: '/gifs/reactions/full/angry.gif' }
    }
  },
  {
    id: 'orig-nervous',
    title: 'Nervous Sweating Anxious Tense',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/nervous.gif' },
      gif: { url: '/gifs/reactions/full/nervous.gif' }
    }
  },
  {
    id: 'orig-shy',
    title: 'Shy Blushing Bashful Cute',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/shy.gif' },
      gif: { url: '/gifs/reactions/full/shy.gif' }
    }
  },
  {
    id: 'orig-yes',
    title: 'Yes Nodding Thumbs Up Agree',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/yes.gif' },
      gif: { url: '/gifs/reactions/full/yes.gif' }
    }
  },
  {
    id: 'orig-no',
    title: 'No Nope Shaking Head Disagree',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/no.gif' },
      gif: { url: '/gifs/reactions/full/no.gif' }
    }
  },
  {
    id: 'orig-clapping',
    title: 'Clapping Applause Bravo',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/clapping.gif' },
      gif: { url: '/gifs/reactions/full/clapping.gif' }
    }
  },
  {
    id: 'orig-love',
    title: 'Love Heart Kiss Affection',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/love.gif' },
      gif: { url: '/gifs/reactions/full/love.gif' }
    }
  },
  {
    id: 'orig-dancing',
    title: 'Dancing Vibing Groove Music',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/dancing.gif' },
      gif: { url: '/gifs/reactions/full/dancing.gif' }
    }
  },
  {
    id: 'orig-cool',
    title: 'Cool Wink Finger Guns Smooth',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/cool.gif' },
      gif: { url: '/gifs/reactions/full/cool.gif' }
    }
  },
  {
    id: 'orig-confused',
    title: 'Confused Huh What Question',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/confused.gif' },
      gif: { url: '/gifs/reactions/full/confused.gif' }
    }
  },
  {
    id: 'orig-thinking',
    title: 'Thinking Hmm Ponder',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/thinking.gif' },
      gif: { url: '/gifs/reactions/full/thinking.gif' }
    }
  },
  {
    id: 'orig-side-eye',
    title: 'Side Eye Suspicious Judging',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/side_eye.gif' },
      gif: { url: '/gifs/reactions/full/side_eye.gif' }
    }
  },
  {
    id: 'orig-popcorn',
    title: 'Eating Popcorn Drama Watching',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/popcorn.gif' },
      gif: { url: '/gifs/reactions/full/popcorn.gif' }
    }
  },
  {
    id: 'orig-shrugging',
    title: 'Shrugging Idk Dunno',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/shrugging.gif' },
      gif: { url: '/gifs/reactions/full/shrugging.gif' }
    }
  },
  {
    id: 'orig-waiting',
    title: 'Waiting Bored Impatient Watch',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/waiting.gif' },
      gif: { url: '/gifs/reactions/full/waiting.gif' }
    }
  },
  {
    id: 'orig-hi',
    title: 'Hi Hello Waving Friendly',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/hi.gif' },
      gif: { url: '/gifs/reactions/full/hi.gif' }
    }
  },
  {
    id: 'orig-bye',
    title: 'Bye Goodbye Peace Out Leaving',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/bye.gif' },
      gif: { url: '/gifs/reactions/full/bye.gif' }
    }
  },
  {
    id: 'orig-thank-you',
    title: 'Thank You Grateful Thanks',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/thank_you.gif' },
      gif: { url: '/gifs/reactions/full/thank_you.gif' }
    }
  },
  {
    id: 'orig-hug',
    title: 'Hug Comforting Warm Love',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/hug.gif' },
      gif: { url: '/gifs/reactions/full/hug.gif' }
    }
  },
  {
    id: 'orig-tired',
    title: 'Tired Sleepy Coffee Exhausted',
    media_formats: {
      tinygif: { url: '/gifs/reactions/thumb/tired.gif' },
      gif: { url: '/gifs/reactions/full/tired.gif' }
    }
  }
];

const CURATED_GIFS: GifItem[] = [
  ...ORIGINAL_REACTION_GIFS,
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
          const low = q.toLowerCase();
          const matchingOriginals =
            low && low !== 'music'
              ? ORIGINAL_REACTION_GIFS.filter((g) =>
                  g.title.toLowerCase().includes(low)
                )
              : ORIGINAL_REACTION_GIFS;
          res.status(200).json({ results: [...matchingOriginals, ...mapped] });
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
          const low = q.toLowerCase();
          const matchingOriginals =
            low && low !== 'music'
              ? ORIGINAL_REACTION_GIFS.filter((g) =>
                  g.title.toLowerCase().includes(low)
                )
              : ORIGINAL_REACTION_GIFS;
          res
            .status(200)
            .json({ results: [...matchingOriginals, ...json.results] });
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
