import { doc, query, where } from 'firebase/firestore';
import { AnimatePresence } from 'framer-motion';
import { useUser } from '@lib/context/user-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useDocument } from '@lib/hooks/useDocument';
import { tweetsCollection } from '@lib/firebase/collections';
import { mergeData } from '@lib/merge';
import { UserLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { UserDataLayout } from '@components/layout/user-data-layout';
import { UserHomeLayout } from '@components/layout/user-home-layout';
import { StatsEmpty } from '@components/tweet/stats-empty';
import { Loading } from '@components/ui/loading';
import { Tweet } from '@components/tweet/tweet';
import type { ReactElement, ReactNode } from 'react';

export default function UserTweets(): JSX.Element {
  const { user } = useUser();

  const { id, username, pinnedTweet } = user ?? {};

  const { data: pinnedData } = useDocument(
    doc(tweetsCollection, pinnedTweet ?? 'null'),
    {
      disabled: !pinnedTweet,
      allowNull: true,
      includeUser: true
    }
  );

  const { data: rawOwnerTweets, loading: ownerLoading } = useCollection(
    query(tweetsCollection, where('createdBy', '==', id)),
    { includeUser: true, allowNull: true }
  );

  const { data: rawPeopleTweets, loading: peopleLoading } = useCollection(
    query(tweetsCollection, where('userRetweets', 'array-contains', id)),
    { includeUser: true, allowNull: true }
  );

  const ownerTweets = rawOwnerTweets?.filter((t) => t.parent === null) ?? null;
  const peopleTweets =
    rawPeopleTweets?.filter((t) => t.createdBy !== id) ?? null;

  const mergedTweets = mergeData(
    true,
    ownerTweets?.length ? ownerTweets : null,
    peopleTweets?.length ? peopleTweets : null
  );

  return (
    <section>
      {ownerLoading || peopleLoading ? (
        <Loading className='mt-5' />
      ) : !mergedTweets ? (
        <StatsEmpty
          title={`Nothing shared by @${username as string} yet`}
          description={`New updates, stories, and conversations from @${
            username as string
          } will appear here.`}
        />
      ) : (
        <AnimatePresence mode='popLayout'>
          {pinnedData && (
            <Tweet pinned {...pinnedData} key={`pinned-${pinnedData.id}`} />
          )}
          {mergedTweets
            .filter((tweet) => tweet.id !== pinnedData?.id)
            .map((tweet) => (
              <Tweet {...tweet} profile={user} key={tweet.id} />
            ))}
        </AnimatePresence>
      )}
    </section>
  );
}

UserTweets.getLayout = (page: ReactElement): ReactNode => (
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
