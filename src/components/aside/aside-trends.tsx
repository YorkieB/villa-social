import Link from 'next/link';
import cn from 'clsx';
import { motion } from 'framer-motion';
import { formatNumber } from '@lib/date';
import { useTrends } from '@lib/api/trends';
import { Error } from '@components/ui/error';
import { Loading } from '@components/ui/loading';
import type { Variants } from 'framer-motion';

export const variants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.8 } }
};

type AsideTrendsProps = {
  inTrendsPage?: boolean;
};

export function AsideTrends({ inTrendsPage }: AsideTrendsProps): JSX.Element {
  const { data, loading } = useTrends(1, inTrendsPage ? 100 : 10, {
    refreshInterval: 30000
  });

  const { trends } = data ?? {};

  return (
    <section
      className={cn(
        !inTrendsPage &&
          'hover-animation overflow-hidden rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border'
      )}
    >
      {loading ? (
        <Loading />
      ) : trends ? (
        <motion.div
          className={cn('inner:px-4 inner:py-3', inTrendsPage && 'mt-0.5')}
          {...variants}
        >
          {!inTrendsPage && (
            <h2 className='text-xl font-extrabold'>Trends for you</h2>
          )}
          {trends
            .slice(0, inTrendsPage ? trends.length : 5)
            .map(({ name, query, tweet_volume, url }, idx) => {
              const targetHref = name.startsWith('#')
                ? `/hashtag/${encodeURIComponent(name.slice(1))}`
                : `/hashtag/${encodeURIComponent(name.replace(/\s+/g, ''))}`;
              return (
              <Link href={targetHref || url} key={query}>
                <a className='hover-animation accent-tab hover-card relative flex items-center justify-between gap-2 border-t border-light-border/60 dark:border-dark-border/60'>
                  <span className='flex items-center gap-2.5 truncate'>
                    <span
                      className={cn(
                        'h-5 w-1 shrink-0 rounded-full',
                        idx % 2 === 0 ? 'bg-main-accent' : 'bg-emerald-600'
                      )}
                    />
                    <span className='truncate font-bold'>{name}</span>
                  </span>
                  {tweet_volume && (
                    <span className='shrink-0 text-xs font-medium text-light-secondary dark:text-dark-secondary'>
                      {formatNumber(tweet_volume)} posts
                    </span>
                  )}
                </a>
              </Link>
              );
            })}
          {!inTrendsPage && (
            <Link
              href='/trends'
              className='custom-button accent-tab hover-card block w-full rounded-2xl rounded-t-none text-center text-main-accent'
            >
              Show more
            </Link>
          )}
        </motion.div>
      ) : (
        <Error />
      )}
    </section>
  );
}
