import type { Theme, Accent } from './theme';
import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';

export type User = {
  id: string;
  bio: string | null;
  name: string;
  theme: Theme | null;
  accent: Accent | null;
  website: string | null;
  location: string | null;
  username: string;
  photoURL: string;
  verified: boolean;
  following: string[];
  followers: string[];
  followerTimestamps?: Record<string, Timestamp>;
  savedReels?: string[];
  followedTopics?: string[];
  topicNotifications?: string[];
  customFeeds?: {
    id: string;
    name: string;
    postIds: string[];
    pinToHeader?: boolean;
  }[];
  blockedUsers?: string[];
  moderationStrikes?: number;
  mutedUntil?: Timestamp | null;
  suspended?: boolean;
  moderationNote?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp | null;
  totalTweets: number;
  totalPhotos: number;
  pinnedTweet: string | null;
  coverPhotoURL: string | null;
  isPrivate: boolean;
  ageGroup?: 'under_18' | 'adult' | 'unspecified';
  ageVerified?: boolean;
  ageCheckMethod?: 'dob_declared' | 'provider_verified';
  trustTier?: 'probation' | 'standard' | 'trusted';
  identityVerified?: boolean;
  identityProvider?: 'yoti' | 'phone' | 'none';
  onboardingCompleted?: boolean;
  underageLocked?: boolean;
};

export type EditableData = Extract<
  keyof User,
  'bio' | 'name' | 'website' | 'photoURL' | 'location' | 'coverPhotoURL'
>;

export type EditableUserData = Pick<User, EditableData>;

export const userConverter: FirestoreDataConverter<User> = {
  toFirestore(user) {
    return { ...user };
  },
  fromFirestore(snapshot, options) {
    const data = snapshot.data(options);
    return { ...data } as User;
  }
};
