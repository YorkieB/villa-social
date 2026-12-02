import type { TweetWithUser } from './tweet';

export type FeedMode = 'fair_balanced' | 'chronological' | 'new_voices';

export type FeedPreferences = {
  mode: FeedMode;
  newCreatorsBoost: number; // 0 to 100
  audioCraftBoost: boolean;
  showWhySeeingThis: boolean;
  muteKeywords: string[];
};

export type RankedTweet = TweetWithUser & {
  algorithmReason?: string;
  algorithmScore?: number;
};

export const DEFAULT_FEED_PREFERENCES: FeedPreferences = {
  mode: 'fair_balanced',
  newCreatorsBoost: 60,
  audioCraftBoost: true,
  showWhySeeingThis: true,
  muteKeywords: []
};
