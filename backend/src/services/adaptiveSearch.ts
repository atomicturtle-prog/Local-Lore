import { prisma } from '../prisma';
import { haversineDistance } from './geocoding';

// Adaptive radius ladder in miles
const RADIUS_LADDER = [5, 15, 30, 75, 150, 300, 600];
const MIN_RESULTS = 5;
const MAX_RESULTS = 10;

export interface AdaptiveSearchParams {
  latitude: number;
  longitude: number;
  category: string;
  sort?: string;
}

export interface StoryWithDistance {
  id: string;
  title: string;
  category: string;
  sourceType: string;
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
  distance: number;
}

export interface AdaptiveSearchResult {
  results: StoryWithDistance[];
  searchRadius: number;
  expandedSearch: boolean;
}

export async function adaptiveSearch(params: AdaptiveSearchParams): Promise<AdaptiveSearchResult> {
  const { latitude, longitude, category, sort = 'relevance' } = params;

  const allStories = await prisma.storyResult.findMany();

  // Filter by category
  const categoryFiltered = category === 'all'
    ? allStories
    : allStories.filter(s => s.category.toLowerCase() === category.toLowerCase());

  // Calculate distances
  const withDistance: StoryWithDistance[] = categoryFiltered.map(story => ({
    id: story.id,
    title: story.title,
    category: story.category,
    sourceType: story.sourceType,
    placeName: story.placeName,
    localArea: story.localArea,
    latitude: story.latitude,
    longitude: story.longitude,
    summary: story.summary,
    whyMatches: story.whyMatches,
    sourceLink: story.sourceLink,
    sourceTitle: story.sourceTitle,
    author: story.author,
    yearPublished: story.yearPublished,
    imageUrl: story.imageUrl,
    popularity: story.popularity,
    externalId: story.externalId,
    distance: haversineDistance(latitude, longitude, story.latitude, story.longitude),
  }));

  // Try each radius until we have enough results
  let finalResults: StoryWithDistance[] = [];
  let usedRadius = RADIUS_LADDER[0] ?? 5;
  let expandedSearch = false;

  for (const radius of RADIUS_LADDER) {
    const inRadius = withDistance.filter(s => s.distance <= radius);
    if (inRadius.length >= MIN_RESULTS) {
      finalResults = inRadius;
      usedRadius = radius;
      expandedSearch = radius > (RADIUS_LADDER[0] ?? 5);
      break;
    }
    finalResults = inRadius;
    usedRadius = radius;
    expandedSearch = radius > (RADIUS_LADDER[0] ?? 5);
  }

  // If we still don't have MIN_RESULTS, take all we have
  if (finalResults.length < MIN_RESULTS) {
    finalResults = withDistance;
    expandedSearch = true;
  }

  // Sort results
  let sorted: StoryWithDistance[];
  if (sort === 'distance') {
    sorted = finalResults.sort((a, b) => a.distance - b.distance);
  } else if (sort === 'popularity') {
    sorted = finalResults.sort((a, b) => b.popularity - a.popularity);
  } else {
    // Relevance: balance proximity and popularity
    sorted = finalResults.sort((a, b) => {
      const scoreA = (1 / (1 + a.distance)) * 60 + a.popularity * 0.4;
      const scoreB = (1 / (1 + b.distance)) * 60 + b.popularity * 0.4;
      return scoreB - scoreA;
    });
  }

  // Deduplicate by externalId (keep first/closest)
  const seen = new Set<string>();
  const deduped = sorted.filter(s => {
    if (s.externalId && s.externalId !== '') {
      if (seen.has(s.externalId)) return false;
      seen.add(s.externalId);
    }
    return true;
  });

  // Return top MAX_RESULTS
  const top = deduped.slice(0, MAX_RESULTS);

  return {
    results: top,
    searchRadius: usedRadius,
    expandedSearch,
  };
}
