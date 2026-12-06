import { useMemo } from 'react';
import Link from 'next/link';
import cn from 'clsx';
import { motion } from 'framer-motion';
import { limit, orderBy, query } from 'firebase/firestore';
import { formatNumber } from '@lib/date';
import { useCollection } from '@lib/hooks/useCollection';
import { tweetsCollection } from '@lib/firebase/collections';
import { loadAllReels } from '@lib/reels-data';
import { Loading } from '@components/ui/loading';
import type { Variants } from 'framer-motion';

export const variants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.8 } }
};

type AsideTrendsProps = {
  inTrendsPage?: boolean;
};

type LiveTrend = {
  name: string;
  tag: string;
  count: number;
};

export function AsideTrends({ inTrendsPage }: AsideTrendsProps): JSX.Element {
  const { data: recentTweets, loading } = useCollection(
    query(tweetsCollection, orderBy('createdAt', 'desc'), limit(150)),
    { allowNull: true }
  );

  const trends = useMemo<LiveTrend[]>(() => {
    if (!recentTweets?.length) return [];

    const counts = new Map<string, { display: string; count: number }>();
    const hashtagRegex = /#([A-Za-z0-9_]{2,40})/g;

    for (const tweet of recentTweets) {
      if (!tweet.text) continue;
      const seenInPost = new Set<string>();
      let match: RegExpExecArray | null;
      hashtagRegex.lastIndex = 0;
      while ((match = hashtagRegex.exec(tweet.text)) !== null) {
        const rawTag = match[1];
        const key = rawTag.toLowerCase();
        if (seenInPost.has(key)) continue;
        seenInPost.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { display: rawTag, count: 1 });
        }
      }
    }

    for (const reel of loadAllReels()) {
      const text = `${reel.caption ?? ''} ${reel.soundTitle ?? ''}`;
      if (!text.trim()) continue;
      const seenInReel = new Set<string>();
      let match: RegExpExecArray | null;
      hashtagRegex.lastIndex = 0;
      while ((match = hashtagRegex.exec(text)) !== null) {
        const rawTag = match[1];
        const key = rawTag.toLowerCase();
        if (seenInReel.has(key)) continue;
        seenInReel.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { display: rawTag, count: 1 });
        }
      }
    }

    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, inTrendsPage ? 20 : 5)
      .map((entry) => ({
        name: `#${entry.display}`,
        tag: entry.display,
        count: entry.count
      }));
  }, [recentTweets, inTrendsPage]);

  return (
    <section
      className={cn(
        !inTrendsPage &&
          'hover-animation overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border'
      )}
    >
      {loading ? (
        <Loading />
      ) : (
        <motion.div className={cn(inTrendsPage && 'mt-0.5')} {...variants}>
          {!inTrendsPage && (
            <h2 className='px-4 py-3 text-xl font-extrabold'>Trends for you</h2>
          )}
          {trends.length > 0 ? (
            trends.map(({ name, tag, count }, idx) => (
              <Link href={`/hashtag/${encodeURIComponent(tag)}`} key={tag}>
                <div className='hover-animation accent-tab hover-card flex w-full cursor-pointer items-center justify-between gap-3 border-t border-light-border/60 px-4 py-3 dark:border-dark-border/60'>
                  <span className='flex min-w-0 flex-1 items-center gap-2.5 truncate'>
                    <span
                      className={cn(
                        'h-5 w-1 shrink-0 rounded-full',
                        idx % 2 === 0 ? 'bg-main-accent' : 'bg-emerald-600'
                      )}
                    />
                    <span className='truncate font-bold'>{name}</span>
                  </span>
                  <span className='shrink-0 text-xs font-medium text-light-secondary dark:text-dark-secondary'>
                    {formatNumber(count)} {count === 1 ? 'post' : 'posts'}
                  </span>
                </div>
              </Link>
            ))
          ) : (
            <p className='border-t border-light-border/60 px-4 py-3 text-sm text-light-secondary dark:border-dark-border/60 dark:text-dark-secondary'>
              No trending hashtags yet — add a #hashtag to a post to start one.
            </p>
          )}
          {!inTrendsPage && trends.length > 0 && (
            <Link
              href='/trends'
              className='custom-button accent-tab hover-card block w-full rounded-2xl rounded-t-none px-4 py-3 text-center text-main-accent'
            >
              Show more
            </Link>
          )}
        </motion.div>
      )}
    </section>
  );
}
