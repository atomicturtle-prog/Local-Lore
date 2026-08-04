export interface Story {
  id: string;
  title: string;
  category: string;
  sourceType: string;
  placeName: string;
  localArea?: string;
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
  distance?: number;
  sourceName?: string | null;
  matchedLocation?: string | null;
  confidenceScore?: number | null;
}

export interface SearchResult {
  results: Story[];
  location: {
    latitude: number;
    longitude: number;
    name: string;
  } | null;
  expandedSearch: boolean;
  searchRadius: number;
  message?: string;
}

export interface SavedStory {
  id: string;
  userId: string;
  storyId: string;
  story: Story;
  createdAt: string;
}

export interface StoryTrail {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  items: StoryTrailItem[];
}

export interface StoryTrailItem {
  id: string;
  storyId: string;
  order: number;
  story: Story;
}

export interface SearchHistory {
  id: string;
  query: string;
  latitude: number;
  longitude: number;
  radius?: number;
  category: string;
  resultCount: number;
  createdAt: string;
}

export type Category =
  | "all"
  | "fiction"
  | "nonfiction"
  | "folklore"
  | "true_crime"
  | "history"
  | "memoir"
  | "local_legends";

export const CATEGORIES: { label: string; value: Category }[] = [
  { label: "All", value: "all" },
  { label: "Fiction", value: "fiction" },
  { label: "Nonfiction", value: "nonfiction" },
  { label: "Folklore", value: "folklore" },
  { label: "True Crime", value: "true_crime" },
  { label: "History", value: "history" },
  { label: "Memoir", value: "memoir" },
  { label: "Local Legends", value: "local_legends" },
];

export const CATEGORY_COLORS: Record<string, string> = {
  fiction: "#4A90D9",
  nonfiction: "#5BA55B",
  folklore: "#9B59B6",
  true_crime: "#E74C3C",
  history: "#F39C12",
  memoir: "#1ABC9C",
  local_legends: "#E67E22",
};

export type SearchMode = "real" | "fictional";

export interface LoreEntry {
  title: string;
  location: string;
  type: "Local Legend" | "Hidden History" | "Urban Myth" | "Fictional World";
  story: {
    hook: string;
    lore: string;
    payoff: string;
  };
}

export interface FictionalPlaceResult {
  id: string;
  placeName: string;
  slug: string;
  category: "Mythology" | "Fictional World" | "Legend" | "Folklore" | "Fan Favorite";
  summary: string;
  origin: string;
  culturalImportance: string;
  notableReferences: string;
  similarPlaces: string[];
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FictionalSearchResult {
  results: FictionalPlaceResult[];
  query: string;
  noMatch: boolean;
}
