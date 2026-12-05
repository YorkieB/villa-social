import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  doc,
  limit,
  query,
  where,
  orderBy,
  documentId,
  Timestamp
} from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useDocument } from '@lib/hooks/useDocument';
import { usersCollection } from '@lib/firebase/collections';
import { UserCard } from '@components/user/user-card';
import { Loading } from '@components/ui/loading';
import { variants } from './aside-trends';
import type { User } from '@lib/types/user';

const FALLBACK_TS = Timestamp.fromMillis(1764691200000);
export const FALLBACK_SUGGESTIONS: User[] = [
  {
    id: 'demo-user-kayleigh',
    bio: 'Guitarist & founder of KM Records.',
    name: 'Kayleigh Merez',
    theme: 'light',
    accent: 'orange',
    website: 'https://kmrecords.uk',
    location: 'Penzance, Cornwall',
    username: 'kayleighmerez',
    photoURL: '/villa-avatar.svg',
    verified: true,
    following: [],
    followers: [],
    createdAt: FALLBACK_TS,
    updatedAt: FALLBACK_TS,
    totalTweets: 3,
    totalPhotos: 0,
    pinnedTweet: null,
    coverPhotoURL: null,
    isPrivate: false
  },
  {
    id: 'demo-leah',
    bio: 'Singer-songwriter — Salt and Gold.',
    name: 'Leah Carter',
    theme: 'light',
    accent: 'yellow',
    website: null,
    location: 'Cornwall & London',
    username: 'leahcarter',
    photoURL: '/villa-avatar.svg',
    verified: true,
    following: [],
    followers: [],
    createdAt: FALLBACK_TS,
    updatedAt: FALLBACK_TS,
    totalTweets: 1,
    totalPhotos: 0,
    pinnedTweet: null,
    coverPhotoURL: null,
    isPrivate: false
  }
];

export function Suggestions(): JSX.Element {
  const { user, randomSeed } = useAuth();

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

  const followingSet = new Set(user?.following ?? []);
  const combined = [
    ...(adminData ? [adminData] : []),
    ...(suggestionsData ?? [])
  ]
    .filter(
      (u, idx, arr) =>
        u.id !== user?.id && arr.findIndex((x) => x.id === u.id) === idx
    )
    // Fair rotation: prioritize accounts not yet connected and smaller/newer creators
    .sort((a, b) => {
      const aConn = followingSet.has(a.id) ? 1 : 0;
      const bConn = followingSet.has(b.id) ? 1 : 0;
      if (aConn !== bConn) return aConn - bConn;
      return (a.followers?.length ?? 0) - (b.followers?.length ?? 0);
    });

  const visibleSuggestions = combined.slice(0, 3);

  return (
    <section className='hover-animation rounded-2xl border border-light-border bg-main-sidebar-background shadow-sm dark:border-dark-border'>
      {adminLoading || suggestionsLoading ? (
        <Loading className='flex h-52 items-center justify-center p-4' />
      ) : (
        <motion.div className='inner:px-4 inner:py-3' {...variants}>
          <h2 className='text-xl font-bold'>Who to connect</h2>
          {visibleSuggestions.length > 0 ? (
            visibleSuggestions.map((userData) => (
              <UserCard {...userData} key={userData.id} />
            ))
          ) : (
            <p className='text-sm text-light-secondary dark:text-dark-secondary'>
              No other members yet — invite friends or testers to join!
            </p>
          )}
          <Link href='/people'>
            <a
              className='custom-button accent-tab hover-card block w-full rounded-2xl
                         rounded-t-none text-center text-main-accent'
            >
              Show more
            </a>
          </Link>
        </motion.div>
      )}
    </section>
  );
}
