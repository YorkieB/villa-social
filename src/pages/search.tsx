import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { limit, orderBy, query as fsQuery } from 'firebase/firestore';
import { AnimatePresence } from 'framer-motion';
import { tweetsCollection, usersCollection } from '@lib/firebase/collections';
import { useCollection } from '@lib/hooks/useCollection';
import {
  ProtectedLayout,
  TrendsLayout
} from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { Tweet } from '@components/tweet/tweet';
import { UserCard } from '@components/user/user-card';
import { Loading } from '@components/ui/loading';
import { FALLBACK_SUGGESTIONS } from '@components/aside/suggestions';
import type { ReactElement, ReactNode } from 'react';

export default function SearchPage(): JSX.Element {
  const { query, back } = useRouter();
  const q = (typeof query.q === 'string' ? query.q : '').trim();
  const [tab, setTab] = useState<'posts' | 'people'>('posts');

  const { data: tweetsData, loading: tweetsLoading } = useCollection(
    fsQuery(tweetsCollection, orderBy('createdAt', 'desc'), limit(50)),
    { includeUser: true, allowNull: true }
  );

  const { data: usersData, loading: usersLoading } = useCollection(
    fsQuery(usersCollection, limit(30)),
    { allowNull: true }
  );

  const needle = q.toLowerCase();

  const matchingPosts = useMemo(() => {
    if (!tweetsData) return [];
    if (!needle) return tweetsData;
    return tweetsData.filter(
      (t) =>
        (t.text ?? '').toLowerCase().includes(needle) ||
        t.user.name.toLowerCase().includes(needle) ||
        t.user.username.toLowerCase().includes(needle)
    );
  }, [tweetsData, needle]);

  const matchingPeople = useMemo(() => {
    const combined = [
      ...(usersData ?? []),
      ...FALLBACK_SUGGESTIONS.filter(
        (f) => !(usersData ?? []).some((u) => u.id === f.id)
      )
    ];
    if (!needle) return combined;
    return combined.filter(
      (u) =>
        u.name.toLowerCase().includes(needle) ||
        u.username.toLowerCase().includes(needle) ||
        (u.bio ?? '').toLowerCase().includes(needle)
    );
  }, [usersData, needle]);

  return (
    <MainContainer>
      <SEO title={`${q ? `${q} - Search` : 'Search'} / Villa Social`} />
      <MainHeader
        useActionButton
        title={q ? `Search: "${q}"` : 'Search'}
        action={back}
      />

      <div className='flex border-b border-light-border dark:border-dark-border'>
        <button
          type='button'
          onClick={() => setTab('posts')}
          className={`flex-1 py-3 text-xs font-extrabold transition ${
            tab === 'posts'
              ? 'border-b-2 border-main-accent text-main-accent'
              : 'text-light-secondary hover:bg-main-sidebar-background dark:text-dark-secondary'
          }`}
        >
          Posts ({matchingPosts.length})
        </button>
        <button
          type='button'
          onClick={() => setTab('people')}
          className={`flex-1 py-3 text-xs font-extrabold transition ${
            tab === 'people'
              ? 'border-b-2 border-main-accent text-main-accent'
              : 'text-light-secondary hover:bg-main-sidebar-background dark:text-dark-secondary'
          }`}
        >
          People ({matchingPeople.length})
        </button>
      </div>

      <section>
        {tab === 'posts' ? (
          tweetsLoading ? (
            <Loading className='mt-5' />
          ) : matchingPosts.length === 0 ? (
            <p className='px-6 py-12 text-center text-sm text-light-secondary dark:text-dark-secondary'>
              No posts found{q ? ` for "${q}"` : ''}.
            </p>
          ) : (
            <AnimatePresence>
              {matchingPosts.map((tweet) => (
                <Tweet {...tweet} key={tweet.id} />
              ))}
            </AnimatePresence>
          )
        ) : usersLoading ? (
          <Loading className='mt-5' />
        ) : matchingPeople.length === 0 ? (
          <p className='px-6 py-12 text-center text-sm text-light-secondary dark:text-dark-secondary'>
            No people found{q ? ` for "${q}"` : ''}.
          </p>
        ) : (
          <div>
            {matchingPeople.map((person) => (
              <UserCard {...person} key={person.id} follow />
            ))}
          </div>
        )}
      </section>
    </MainContainer>
  );
}

SearchPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <TrendsLayout>{page}</TrendsLayout>
    </MainLayout>
  </ProtectedLayout>
);
