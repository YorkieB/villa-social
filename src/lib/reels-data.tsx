import Link from 'next/link';
import { CUSTOM_EMOJI_MAP } from '@lib/custom-emojis';
import type { ReactNode } from 'react';

export type SubtitleCue = {
  start: number;
  end: number;
  text: string;
};

export type ReelComment = {
  id: string;
  author: string;
  text: string;
  gifUrl?: string;
  createdAt: string;
};

export type ReelItem = {
  id: string;
  authorId?: string;
  authorName: string;
  authorHandle: string;
  avatar: string;
  caption: string;
  soundTitle: string;
  videoUrl: string;
  filterCss?: string;
  subtitles?: SubtitleCue[];
  likes: number;
  likedBy?: string[];
  liked?: boolean;
  saved?: boolean;
  createdAtMs?: number;
  comments: ReelComment[];
};

export const REELS_STORAGE_KEY = 'villa_social_published_reels_v1';

export const INITIAL_REELS: ReelItem[] = [];

function parseTimestampToSeconds(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] ?? 0;
}

/**
 * Converts SRT/VTT blocks, LRC ([mm:ss] line), or plain lyric lines
 * into timed SubtitleCue[] synced across the video duration.
 */
export function parseLyricsToSubtitles(
  raw: string,
  durationSeconds = 0
): SubtitleCue[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // 1. Check for SRT / VTT cue blocks ("00:00:01,000 --> 00:00:03,000")
  if (trimmed.includes('-->')) {
    const blocks = trimmed.split(/\r?\n\r?\n/);
    const cues: SubtitleCue[] = [];
    for (const block of blocks) {
      const lines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
      if (timeLineIdx === -1) continue;
      const [startStr, endStr] = lines[timeLineIdx].split('-->');
      const start = parseTimestampToSeconds(startStr);
      const end = parseTimestampToSeconds(endStr.split(/\s+/)[0] ?? endStr);
      const text = lines.slice(timeLineIdx + 1).join(' ').trim();
      if (text && end > start) cues.push({ start, end, text });
    }
    if (cues.length > 0) return cues;
  }

  // 2. Check for LRC format ("[00:12.50] Lyric line")
  const lrcLines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const lrcMatches = lrcLines
    .map((line) => {
      const m = line.match(/^\[(\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]\s*(.+)$/);
      if (!m) return null;
      return { start: parseTimestampToSeconds(m[1]), text: m[2].trim() };
    })
    .filter((x): x is { start: number; text: string } => x !== null);

  if (lrcMatches.length > 0) {
    return lrcMatches.map((item, idx) => {
      const nextStart = lrcMatches[idx + 1]?.start;
      const fallbackEnd =
        durationSeconds > item.start ? durationSeconds : item.start + 3;
      return {
        start: item.start,
        end: nextStart && nextStart > item.start ? nextStart : fallbackEnd,
        text: item.text
      };
    });
  }

  // 3. Plain multi-line lyrics distributed evenly over video duration (or 3s/line)
  const totalDuration =
    durationSeconds > 1 ? durationSeconds : lrcLines.length * 3;
  const slice = totalDuration / lrcLines.length;
  return lrcLines.map((text, idx) => ({
    start: Number((idx * slice).toFixed(2)),
    end: Number(((idx + 1) * slice).toFixed(2)),
    text
  }));
}

export function loadAllReels(): ReelItem[] {
  if (typeof window === 'undefined') return INITIAL_REELS;
  try {
    const raw = localStorage.getItem(REELS_STORAGE_KEY);
    if (!raw) return INITIAL_REELS;
    const published = (JSON.parse(raw) as ReelItem[]).filter(
      (r) => typeof r.videoUrl === 'string' && !r.videoUrl.startsWith('blob:')
    );
    return published.length > 0 ? [...published, ...INITIAL_REELS] : INITIAL_REELS;
  } catch {
    return INITIAL_REELS;
  }
}

type RichReelTextProps = {
  text: string;
  linkClassName?: string;
};

/**
 * Renders Reel captions and comments with clickable #hashtags (/hashtag/[tag])
 * and @mentions (/reels?user=[handle]).
 */
export function RichReelText({
  text,
  linkClassName = 'font-bold text-main-accent hover:underline'
}: RichReelTextProps): JSX.Element {
  const parts = text.split(/([#@][A-Za-z0-9_]+|:[a-zA-Z0-9_]+:)/g);
  return (
    <>
      {parts.map((part, idx): ReactNode => {
        if (part.startsWith(':') && part.endsWith(':') && part.length > 2) {
          const custom = CUSTOM_EMOJI_MAP[part.slice(1, -1)];
          if (custom) {
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={idx}
                src={custom.imgUrl}
                alt={custom.names[0]}
                title={part}
                className='mx-0.5 inline-block h-5 w-5 align-text-bottom object-contain'
              />
            );
          }
        }
        if (part.startsWith('#') && part.length > 1) {
          const tag = part.slice(1);
          return (
            <Link key={`${idx}-${part}`} href={`/hashtag/${encodeURIComponent(tag)}`}>
              <a
                onClick={(e) => e.stopPropagation()}
                className={linkClassName}
              >
                {part}
              </a>
            </Link>
          );
        }
        if (part.startsWith('@') && part.length > 1) {
          const handle = part.slice(1);
          return (
            <Link
              key={`${idx}-${part}`}
              href={`/reels?user=${encodeURIComponent(handle)}`}
            >
              <a
                onClick={(e) => e.stopPropagation()}
                className={linkClassName}
              >
                {part}
              </a>
            </Link>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}
