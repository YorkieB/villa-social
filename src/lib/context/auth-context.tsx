import { useState, useEffect, useContext, createContext, useMemo } from 'react';
import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut as signOutFirebase
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { auth } from '@lib/firebase/app';
import {
  loadAgeSafetyState,
  saveAgeSafetyState
} from '@lib/safety/age-safety';
import {
  usersCollection,
  userStatsCollection,
  userBookmarksCollection
} from '@lib/firebase/collections';
import { getRandomId, getRandomInt } from '@lib/random';
import { checkUsernameAvailability } from '@lib/firebase/utils';
import type { ReactNode } from 'react';
import type { User as AuthUser } from 'firebase/auth';
import type { WithFieldValue } from 'firebase/firestore';
import type { User } from '@lib/types/user';
import type { Bookmark } from '@lib/types/bookmark';
import type { Stats } from '@lib/types/stats';

type AuthContext = {
  user: User | null;
  error: Error | null;
  loading: boolean;
  isAdmin: boolean;
  randomSeed: string;
  userBookmarks: Bookmark[] | null;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    name?: string
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

export const AuthContext = createContext<AuthContext | null>(null);

type AuthContextProviderProps = {
  children: ReactNode;
};

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_API_KEY === 'demo-api-key';

const DEMO_TS = Timestamp.fromMillis(1764691200000);

const DEMO_USER: User = {
  id: 'demo-user-kayleigh',
  bio: 'Guitarist, songwriter & founder of KM Records. Building Villa Social for real music friendships.',
  name: 'Kayleigh Merez',
  theme: 'dark',
  accent: 'orange',
  website: 'https://kmrecords.uk',
  location: 'Penzance, Cornwall',
  username: 'kayleighmerez',
  photoURL: '/villa-avatar.svg',
  verified: true,
  following: ['demo-leah', 'demo-sarah'],
  followers: ['demo-leah', 'demo-sarah', 'demo-sam'],
  createdAt: DEMO_TS,
  updatedAt: DEMO_TS,
  totalTweets: 3,
  totalPhotos: 0,
  pinnedTweet: null,
  coverPhotoURL: null,
  isPrivate: false
};

export function AuthContextProvider({
  children
}: AuthContextProviderProps): JSX.Element {
  const [user, setUser] = useState<User | null>(IS_DEMO_MODE ? DEMO_USER : null);
  const [userBookmarks, setUserBookmarks] = useState<Bookmark[] | null>(
    IS_DEMO_MODE ? [] : null
  );
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(!IS_DEMO_MODE);

  useEffect(() => {
    if (IS_DEMO_MODE) return;
    const manageUser = async (authUser: AuthUser): Promise<void> => {
      const { uid, displayName, email, photoURL } = authUser;
      const fallbackName =
        displayName?.trim() || email?.split('@')[0] || 'Villa Member';

      const userSnapshot = await getDoc(doc(usersCollection, uid));

      if (!userSnapshot.exists()) {
        let available = false;
        let randomUsername = '';

        while (!available) {
          const rawName = fallbackName
            .replace(/[^a-zA-Z0-9]/g, '')
            .toLowerCase();
          const normalizeName = rawName.length >= 3 ? rawName.slice(0, 14) : 'member';
          const randomInt = getRandomInt(1, 10_000);

          randomUsername = `${normalizeName}${randomInt}`;

          const isUsernameAvailable =
            await checkUsernameAvailability(randomUsername);

          if (isUsernameAvailable) available = true;
        }

        const userData: WithFieldValue<User> = {
          id: uid,
          bio: null,
          name: fallbackName.slice(0, 40),
          theme: 'light',
          accent: 'yellow',
          website: null,
          location: null,
          photoURL: photoURL ?? '/villa-avatar.svg',
          username: randomUsername,
          verified: false,
          trustTier: 'probation',
          identityVerified: false,
          identityProvider: 'none',
          ageGroup: 'unspecified',
          ageVerified: false,
          onboardingCompleted: false,
          following: [],
          followers: [],
          createdAt: serverTimestamp(),
          updatedAt: null,
          totalTweets: 0,
          totalPhotos: 0,
          pinnedTweet: null,
          coverPhotoURL: null,
          isPrivate: false
        };

        const userStatsData: WithFieldValue<Stats> = {
          likes: [],
          tweets: [],
          updatedAt: null
        };

        try {
          await Promise.all([
            setDoc(doc(usersCollection, uid), userData),
            setDoc(doc(userStatsCollection(uid), 'stats'), userStatsData)
          ]);

          const newUser = (await getDoc(doc(usersCollection, uid))).data();
          setUser(newUser as User);
        } catch (error) {
          setError(error as Error);
        }
      } else {
        const userData = userSnapshot.data();
        setUser(userData);
      }

      setLoading(false);
    };

    const handleUserAuth = (authUser: AuthUser | null): void => {
      setLoading(true);

      if (authUser) void manageUser(authUser);
      else {
        setUser(null);
        setLoading(false);
      }
    };

    onAuthStateChanged(auth, handleUserAuth);
  }, []);

  useEffect(() => {
    if (IS_DEMO_MODE || !user) return;

    const { id } = user;

    const unsubscribeUser = onSnapshot(doc(usersCollection, id), (doc) => {
      setUser(doc.data() as User);
    });

    const unsubscribeBookmarks = onSnapshot(
      userBookmarksCollection(id),
      (snapshot) => {
        const bookmarks = snapshot.docs.map((doc) => doc.data());
        setUserBookmarks(bookmarks);
      }
    );

    return () => {
      unsubscribeUser();
      unsubscribeBookmarks();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !user.ageVerified) return;
    const current = loadAgeSafetyState();
    if (
      !current.ageVerified ||
      (user.ageGroup && current.ageGroup !== user.ageGroup)
    ) {
      saveAgeSafetyState({
        ...current,
        ageGroup: user.ageGroup ?? current.ageGroup,
        ageVerified: true,
        ageCheckMethod: user.ageCheckMethod ?? current.ageCheckMethod,
        hideSensitiveForAdults:
          user.ageGroup === 'under_18' ? true : current.hideSensitiveForAdults
      });
    }
  }, [user?.id, user?.ageVerified, user?.ageGroup, user?.ageCheckMethod]);

  const signInWithGoogle = async (): Promise<void> => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      setError(error as Error);
      throw error;
    }
  };

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<void> => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      setError(error as Error);
      throw error;
    }
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
    name?: string
  ): Promise<void> => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const trimmedName = name?.trim().slice(0, 40);
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName });
        await updateDoc(doc(usersCollection, cred.user.uid), {
          name: trimmedName
        }).catch(() => undefined);
      }
    } catch (error) {
      setError(error as Error);
      throw error;
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      setError(error as Error);
      throw error;
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      await signOutFirebase(auth);
    } catch (error) {
      setError(error as Error);
    }
  };

  const isAdmin = user
    ? user.username === 'kayleigh' ||
      user.username === 'kayleighmerez' ||
      user.username === 'yorkiebrown159' ||
      user.id === 'zRnHS9YzSDZvxF5hNsSqXeEw3hu2'
    : false;
  const randomSeed = useMemo(getRandomId, [user?.id]);

  const value: AuthContext = {
    user,
    error,
    loading,
    isAdmin,
    randomSeed,
    userBookmarks,
    signOut,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContext {
  const context = useContext(AuthContext);

  if (!context)
    throw new Error('useAuth must be used within an AuthContextProvider');

  return context;
}
