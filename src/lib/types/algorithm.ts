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

export const INTEREST_TOPIC_CATEGORIES: {
  category: string;
  topics: string[];
}[] = [
  {
    category: 'Music & Audio',
    topics: [
      'Music',
      'Guitar',
      'Songwriting',
      'Production',
      'Vinyl',
      'Live Gigs',
      'Indie & Rock',
      'Hip-Hop & R&B',
      'Electronic',
      'Podcasts'
    ]
  },
  {
    category: 'Tech & Gaming',
    topics: ['Technology', 'AI & Software', 'Gaming', 'Esports', 'Gadgets']
  },
  {
    category: 'Film, Art & Books',
    topics: [
      'Movies & TV',
      'Books & Writing',
      'Photography',
      'Art & Design',
      'Anime'
    ]
  },
  {
    category: 'Lifestyle & Hobbies',
    topics: [
      'Cooking & Food',
      'Travel',
      'Fitness & Health',
      'Fashion & Style',
      'DIY & Crafts',
      'Pets & Nature'
    ]
  },
  {
    category: 'Sports, Culture & News',
    topics: [
      'Football',
      'Motorsport',
      'Comedy & Memes',
      'Science & Space',
      'Business & Finance',
      'World News'
    ]
  }
];

export const SUGGESTED_INTEREST_TOPICS = INTEREST_TOPIC_CATEGORIES.flatMap(
  (c) => c.topics
);

export const DEFAULT_FEED_PREFERENCES: FeedPreferences = {
  mode: 'fair_balanced',
  newCreatorsBoost: 60,
  audioCraftBoost: true,
  showWhySeeingThis: true,
  muteKeywords: [],
  boostTopics: [],
  lessTopics: []
};
