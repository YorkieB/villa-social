import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  doc,
  limit,
  query,
  where,
  orderBy,
  documentId
} from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useDocument } from '@lib/hooks/useDocument';
import { usersCollection } from '@lib/firebase/collections';
import { UserCard } from '@components/user/user-card';
import { Loading } from '@components/ui/loading';
import { Error } from '@components/ui/error';
import { variants } from './aside-trends';

export function Suggestions(): JSX.Element {
  const { randomSeed } = useAuth();

  // Yorkie Brown — Villa Social admin account
  const { data: adminData, loading: adminLoading } = useDocument(
    doc(usersCollection, 'zRnHS9YzSDZvxF5hNsSqXeEw3hu2'),
    { allowNull: true }
  );

  const { data: suggestionsData, loading: suggestionsLoading } = useCollection(
    query(
      usersCollection,
      where(documentId(), '>=', randomSeed),
      orderBy(documentId()),
      limit(2)
    ),
    { allowNull: true }
  );

  if (process.env.NEXT_PUBLIC_API_KEY === 'demo-api-key') {
    return (
      <section className='hover-animation rounded-2xl bg-main-sidebar-background'>
        <div className='inner:px-4 inner:py-3'>
          <h2 className='text-xl font-bold'>Who to follow</h2>
          <p className='text-sm text-light-secondary dark:text-dark-secondary'>
            Demo mode — friend &amp; community discovery coming next!
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className='hover-animation rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border'>
      {adminLoading || suggestionsLoading ? (
        <Loading className='flex h-52 items-center justify-center p-4' />
      ) : suggestionsData ? (
        <motion.div className='inner:px-4 inner:py-3' {...variants}>
          <h2 className='text-xl font-bold'>Who to follow</h2>
          {adminData && <UserCard {...adminData} />}
          {suggestionsData?.map((userData) => (
            <UserCard {...userData} key={userData.id} />
          ))}
          <Link href='/people'>
            <a
              className='custom-button accent-tab hover-card block w-full rounded-2xl
                         rounded-t-none text-center text-main-accent'
            >
              Show more
            </a>
          </Link>
        </motion.div>
      ) : (
        <div className='inner:px-4 inner:py-3'>
          <h2 className='text-xl font-bold'>Who to follow</h2>
          <p className='text-sm text-light-secondary dark:text-dark-secondary'>
            Invite members to see suggestions here.
          </p>
        </div>
      )}
    </section>
  );
}
