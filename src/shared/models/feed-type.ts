export type FeedType = 'poll' | 'story' | 'job';

export type FeedRouteType = 'news' | 'newest' | 'show' | 'ask' | 'jobs';

export const VALID_FEED_TYPES: readonly FeedRouteType[] = [
  'news',
  'newest',
  'show',
  'ask',
  'jobs',
] as const;

export function isValidFeedRouteType(value: string): value is FeedRouteType {
  return (VALID_FEED_TYPES as readonly string[]).includes(value);
}
