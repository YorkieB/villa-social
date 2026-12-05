import { AnimatePresence } from 'framer-motion';
import { query, where } from 'firebase/firestore';
import { useCollection } from '@lib/hooks/useCollection';
import { tweetsCollection } from '@lib/firebase/collections';
import { useUser } from '@lib/context/user-context';
import { mergeData } from '@lib/merge';
import { UserLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { UserDataLayout } from '@components/layout/user-data-layout';
import { UserHomeLayout } from '@components/layout/user-home-layout';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { StatsEmpty } from '@components/tweet/stats-empty';
import type { ReactElement, ReactNode } from 'react';

export default function UserMedia(): JSX.Element {
  const { user } = useUser();

  const { id, name, username } = user ?? {};

  const { data: rawData, loading } = useCollection(
    query(tweetsCollection, where('createdBy', '==', id)),
    { includeUser: true, allowNull: true }
  );

  const mediaOnly = rawData?.filter((t) => Boolean(t.images)) ?? null;
  const sortedTweets = mergeData(true, mediaOnly?.length ? mediaOnly : null);

  return (
    <section>
      <SEO
        title={`Media by ${name as string} (@${username as string}) / Villa`}
      />
      {loading ? (
        <Loading className='mt-5' />
      ) : !sortedTweets ? (
        <StatsEmpty
          title={`No photos or videos from @${username as string} yet`}
          description={`Shared photos, GIFs, and clips from @${
            username as string
          } will be collected right here.`}
          imageData={{ src: '/assets/villa-media.svg', alt: 'No media yet' }}
        />
      ) : (
        <AnimatePresence mode='popLayout'>
          {sortedTweets.map((tweet) => (
            <Tweet {...tweet} key={tweet.id} />
          ))}
        </AnimatePresence>
      )}
    </section>
  );
}

UserMedia.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <UserLayout>
        <UserDataLayout>
          <UserHomeLayout>{page}</UserHomeLayout>
        </UserDataLayout>
      </UserLayout>
    </MainLayout>
  </ProtectedLayout>
);
