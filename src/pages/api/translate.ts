import type { NextApiRequest, NextApiResponse } from 'next';

type TranslateResponse = {
  translatedText: string;
};

type ErrorResponse = {
  error: string;
};

const SUPPORTED_LANGS = new Set([
  'en',
  'es',
  'fr',
  'de',
  'it',
  'pt',
  'ja',
  'ko',
  'ar',
  'zh-CN'
]);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TranslateResponse | ErrorResponse>
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { text, targetLang } = (req.body ?? {}) as {
    text?: unknown;
    targetLang?: unknown;
  };

  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Text is required' });
    return;
  }

  const lang =
    typeof targetLang === 'string' && SUPPORTED_LANGS.has(targetLang)
      ? targetLang
      : 'es';

  // Preserve #hashtags and @mentions intact across translation
  const tokens: string[] = [];
  const masked = text.replace(/([#@][A-Za-z0-9_]+)/g, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `XHT${idx}X`;
  });

  try {
    let translated = '';

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      lang
    )}&dt=t&q=${encodeURIComponent(masked)}`;
    const upstream = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (upstream.ok) {
      const data = (await upstream.json()) as unknown;
      const segments =
        Array.isArray(data) && Array.isArray(data[0]) ? data[0] : [];
      translated = segments
        .map((seg) =>
          Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''
        )
        .join('')
        .trim();
    }

    // Fallback to MyMemory free translation API if Google Translate rate-limits Worker IPs
    if (!translated && lang !== 'en') {
      const mmRes = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          masked
        )}&langpair=en|${encodeURIComponent(lang)}`
      );
      if (mmRes.ok) {
        const mmData = (await mmRes.json()) as {
          responseData?: { translatedText?: string };
        };
        translated = mmData.responseData?.translatedText?.trim() ?? '';
      }
    }

    if (!translated) {
      res.status(200).json({ translatedText: text });
      return;
    }

    tokens.forEach((orig, idx) => {
      translated = translated.replace(new RegExp(`XHT\\s*${idx}\\s*X`, 'gi'), orig);
    });

    res.status(200).json({ translatedText: translated });
  } catch {
    res.status(502).json({ error: 'Translation request failed' });
  }
}
