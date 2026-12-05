import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { where } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { usersCollection } from '@lib/firebase/collections';
import { useInfiniteScroll } from '@lib/hooks/useInfiniteScroll';
import {
  PeopleLayout,
  ProtectedLayout
} from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { UserCard } from '@components/user/user-card';
import { Loading } from '@components/ui/loading';
import { variants } from '@components/aside/aside-trends';
import { FALLBACK_SUGGESTIONS } from '@components/aside/suggestions';
import type { ReactElement, ReactNode } from 'react';

export default function People(): JSX.Element {
  const { user } = useAuth();

  const { data, loading, LoadMore } = useInfiniteScroll(
    usersCollection,
    user?.id ? [where('id', '!=', user.id)] : [],
    { allowNull: true, preserve: true },
    { marginBottom: 500 }
  );

  const { back } = useRouter();

  const fallbackUsers = FALLBACK_SUGGESTIONS.filter(
    (f) => f.id !== user?.id && !(data ?? []).some((u) => u.id === f.id)
  );
  const peopleList =
    data && data.length >= 2 ? data : [...(data ?? []), ...fallbackUsers];

  return (
    <MainContainer>
      <SEO title='People / Villa Social' />
      <MainHeader useActionButton title='People' action={back} />
      <section>
        {loading ? (
          <Loading className='mt-5' />
        ) : peopleList.length === 0 ? (
          <p className='px-6 py-12 text-center text-sm text-light-secondary dark:text-dark-secondary'>
            No other creators found yet.
          </p>
        ) : (
          <>
            <motion.div className='mt-0.5' {...variants}>
              {peopleList.map((userData) => (
                <UserCard {...userData} key={userData.id} follow />
              ))}
            </motion.div>
            {data && data.length > 0 && <LoadMore />}
          </>
        )}
      </section>
    </MainContainer>
  );
}

People.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <PeopleLayout>{page}</PeopleLayout>
    </MainLayout>
  </ProtectedLayout>
);
