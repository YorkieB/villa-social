import type { TweetWithUser } from './tweet';

export type FeedMode = 'fair_balanced' | 'chronological' | 'new_voices';

export type FeedPreferences = {
  mode: FeedMode;
  newCreatorsBoost: number; // 0 to 100
  audioCraftBoost: boolean;
  showWhySeeingThis: boolean;
  muteKeywords: string[];
  boostTopics: string[];
  lessTopics: string[];
};

export type RankedTweet = TweetWithUser & {
  algorithmReason?: string;
  algorithmScore?: number;
};

export const SUGGESTED_INTEREST_TOPICS = [
  'Guitar',
  'Acoustic',
  'Songwriting',
  'Production',
  'KM Radio',
  'Vinyl',
  'Live Gigs'
] as const;

export const DEFAULT_FEED_PREFERENCES: FeedPreferences = {
  mode: 'fair_balanced',
  newCreatorsBoost: 60,
  audioCraftBoost: true,
  showWhySeeingThis: true,
  muteKeywords: [],
  boostTopics: [],
  lessTopics: []
};
