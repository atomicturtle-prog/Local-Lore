// Shapes of the app's bundled static content. These mirror the response shapes
// the mobile app already expects, so the API contract is unchanged.

export interface StoryRecord {
  id: string;
  title: string;
  category: string;
  sourceType: string;
  sourceName: string;
  matchedLocation: string;
  confidenceScore: number;
  placeName: string;
  localArea: string;
  latitude: number;
  longitude: number;
  summary: string;
  whyMatches: string;
  sourceLink: string | null;
  sourceTitle: string | null;
  author: string | null;
  yearPublished: string | null;
  imageUrl: string | null;
  popularity: number;
  externalId: string;
  createdAt: string;
}

export interface TrailRecord {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  createdAt: string;
}

export interface TrailItemRecord {
  id: string;
  trailId: string;
  storyId: string;
  order: number;
}

/** A trail item with its story inlined — matches the old Prisma `include`. */
export interface TrailItemWithStory extends TrailItemRecord {
  story: StoryRecord;
}

/** A trail with its ordered items inlined — matches the old Prisma `include`. */
export interface TrailWithItems extends TrailRecord {
  items: TrailItemWithStory[];
}

export interface FictionalPlaceRecord {
  id: string;
  placeName: string;
  slug: string;
  category: string;
  summary: string;
  origin: string;
  culturalImportance: string;
  notableReferences: string;
  similarPlaces: string[];
  tags: string[];
  tone: string;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}
