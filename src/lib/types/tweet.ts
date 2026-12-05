import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';
import type { ImagesPreview } from './file';
import type { User } from './user';

export type AttachmentFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
};

export type ContentRating = 'general' | 'explicit' | 'mature_18';

export type TweetPoll = {
  options: string[];
  durationHours: number;
};

export type TweetArticle = {
  id: string;
  title: string;
  subtitle?: string;
  tag: string;
  coverImage?: string;
  readTimeMinutes: number;
};

export type Tweet = {
  id: string;
  text: string | null;
  images: ImagesPreview | null;
  attachments?: AttachmentFile[] | null;
  poll?: TweetPoll | null;
  article?: TweetArticle | null;
  location?: string | null;
  quotedTweetId?: string | null;
  contentRating?: ContentRating;
  parent: { id: string; username: string } | null;
  userLikes: string[];
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp | null;
  userReplies: number;
  userRetweets: string[];
};

export type TweetWithUser = Tweet & { user: User };

export const tweetConverter: FirestoreDataConverter<Tweet> = {
  toFirestore(tweet) {
    const { id: _id, ...rest } = tweet as Tweet;
    return rest;
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { ...data, id } as Tweet;
  }
};
