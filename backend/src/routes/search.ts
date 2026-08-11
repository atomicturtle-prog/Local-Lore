import { Hono } from 'hono';
import { z } from 'zod/v4';
import { MemoryCache } from '../lib/memoryCache';
import { getStories, upsertStories } from '../data/storyStore';
import type { StoryRecord } from '../data/types';
import { geocodeQuery, geocodeZip, haversineDistance, resolveLocation } from '../services/geocoding';
import { adaptiveSearch } from '../services/adaptiveSearch';
import { runAggregator } from '../services/aggregator';
import type { NormalizedItem } from '../services/sources/googleBooks';

const search = new Hono();

// Hard cap on total search time — prevents infinite hangs
const AGGREGATOR_TIMEOUT_MS = 75000; // 75 seconds

// In-memory replacement for the old SearchCache table (24h, as before).
interface CachedSearch {
  resultIds: string[];
  searchRadius: number;
  expandedSearch: boolean;
}
const searchCache = new MemoryCache<CachedSearch>(24 * 60 * 60 * 1000, 500);

type StoryWithDistance = StoryRecord & { distance: number };

const INTERESTING_STORY_PATTERN = /\b(murder|death|disappear|haunt|ghost|curse|legend|folklore|mystery|crime|trial|execution|massacre|riot|scandal|cult|shipwreck|fire|flood|disaster|secret|treasure|notorious|unsolved|paranormal|supernatural|witch|outlaw|kidnap)\b/i;
const GENERIC_RESULT_PATTERN = /\b(historical newspaper coverage|preserved in the .* archive|offering a primary source window|a story connected to this area|discovered in a search for|guide to|directory of|catalog)\b/i;

function editorialInterestScore(story: StoryWithDistance): number {
  const text = `${story.title} ${story.summary} ${story.whyMatches}`;
  let score = 0;
  if (INTERESTING_STORY_PATTERN.test(text)) score += 0.28;
  if (/\b(1[6-9]\d{2}|20\d{2})\b/.test(text)) score += 0.08;
  if (/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/.test(text)) score += 0.05;
  if (story.summary.length > 180) score += 0.08;
  if (story.imageUrl) score += 0.04;
  if (GENERIC_RESULT_PATTERN.test(text)) score -= 0.28;
  return score;
}

const searchSchema = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  zipCode: z.string().optional(),
  query: z.string().optional(),
  category: z.string().default('all'),
  sort: z.string().default('relevance'),
});

search.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = searchSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: 'Invalid request', code: 'INVALID_REQUEST' } }, 400);
  }

  const { latitude, longitude, zipCode, query, category, sort } = parsed.data;

  // Resolve coordinates
  let lat = latitude;
  let lng = longitude;
  let locationName = 'Your Location';
  let placeLabels = null as Awaited<ReturnType<typeof resolveLocation>> | null;

  const hasCoords = lat !== undefined && lng !== undefined && (lat !== 0 || lng !== 0);

  if (!hasCoords) {
    if (zipCode && /^\d{5}$/.test(zipCode)) {
      const geo = await geocodeZip(zipCode).catch(() => null);
      if (!geo) {
        return c.json({ error: { message: `Could not find zip code ${zipCode}. Try a city name instead.`, code: 'NOT_FOUND' } }, 404);
      }
      lat = geo.latitude;
      lng = geo.longitude;
      locationName = geo.name;
      placeLabels = geo.labels || null;
    } else if (query) {
      const geo = await geocodeQuery(query).catch(() => null);
      if (!geo) {
        return c.json({ error: { message: `Could not find "${query}". Try a different city or zip code.`, code: 'NOT_FOUND' } }, 404);
      }
      lat = geo.latitude;
      lng = geo.longitude;
      locationName = geo.name;
    } else {
      return c.json({ error: { message: 'Provide location coordinates, zip code, or location name', code: 'MISSING_LOCATION' } }, 400);
    }
  }

  if (lat === undefined || lng === undefined) {
    return c.json({ error: { message: 'Invalid coordinates', code: 'INVALID_COORDS' } }, 400);
  }

  const resolvedLat = lat;
  const resolvedLng = lng;

  // Resolve place labels if not already resolved
  if (!placeLabels) {
    placeLabels = await resolveLocation(resolvedLat, resolvedLng);
    if (!locationName || locationName === 'Your Location') {
      const city = placeLabels.city;
      const state = placeLabels.state;
      if (city || state) {
        locationName = [city, state].filter(Boolean).join(', ');
      }
    }
  }

  // Check search cache
  const cacheKey = `${resolvedLat.toFixed(2)}:${resolvedLng.toFixed(2)}:${category}`;
  const cached = searchCache.get(cacheKey);

  let results: StoryWithDistance[];
  let searchRadius: number;
  let expandedSearch: boolean;

  const cachedStories = cached ? getStories(cached.resultIds) : [];

  if (cached && cachedStories.length > 0) {
    // Use cache
    results = cachedStories.map(s => ({
      ...s,
      distance: haversineDistance(resolvedLat, resolvedLng, s.latitude, s.longitude),
    }));
    searchRadius = cached.searchRadius;
    expandedSearch = cached.expandedSearch;
  } else {
    // Run the multi-source aggregator pipeline
    let aggregatorItems: NormalizedItem[] = [];
    let aggExpandedSearch = false;
    let aggSearchRadius = 30;

    try {
      const aggResult = await Promise.race([
        runAggregator({
          latitude: resolvedLat,
          longitude: resolvedLng,
          placeLabels,
          category,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Aggregator timed out')), AGGREGATOR_TIMEOUT_MS)
        ),
      ]);
      aggregatorItems = aggResult.items;
      aggExpandedSearch = aggResult.expandedSearch;
      aggSearchRadius = aggResult.searchRadiusMiles;
      console.log(`[Search] Aggregator returned ${aggregatorItems.length} items`);
console.log(
  '[Search] Returned titles:',
  aggregatorItems.map((item, index) => `${index + 1}. ${item.title} [${item.sourceName}]`)
);
    } catch (err) {
      console.error('[Search] Aggregator failed or timed out, falling back to bundled content only:', err);
    }

    // Keep aggregator items in the in-memory store so story detail pages can load them
    const apiIds = aggregatorItems.length > 0 ? upsertStories(aggregatorItems) : [];

    // Also run adaptive search over everything in memory (bundled content + earlier results)
    const memoryResult = await adaptiveSearch({ latitude: resolvedLat, longitude: resolvedLng, category, sort });
    const memoryIds = memoryResult.results.map(r => r.id);

    // Merge: API results first (they're newer/richer), then bundled content
    const allIdsSeen = new Set<string>();
    const mergedIds: string[] = [];
    for (const id of [...apiIds, ...memoryIds]) {
      if (!allIdsSeen.has(id)) {
        allIdsSeen.add(id);
        mergedIds.push(id);
      }
    }

    // Fetch merged stories
    const allStories = getStories(mergedIds);

    // Apply distance and sort
    const withDistance: StoryWithDistance[] = allStories.map(s => ({
      ...s,
      distance: haversineDistance(resolvedLat, resolvedLng, s.latitude, s.longitude),
    }));

    // Sort by relevance (confidence + proximity + popularity)
    const sorted = withDistance.sort((a, b) => {
      const confA = a.confidenceScore;
      const confB = b.confidenceScore;
      const proxA = 1 / (1 + a.distance / 10);
      const proxB = 1 / (1 + b.distance / 10);
      const scoreA = confA * 0.32 + proxA * 0.28 + (a.popularity / 100) * 0.12 + editorialInterestScore(a);
      const scoreB = confB * 0.32 + proxB * 0.28 + (b.popularity / 100) * 0.12 + editorialInterestScore(b);
      return scoreB - scoreA;
    });

    results = sorted.slice(0, 10);
    searchRadius = Math.max(aggSearchRadius, memoryResult.searchRadius);
    expandedSearch = aggExpandedSearch || memoryResult.expandedSearch;

    // Cache results for 24 hours
    searchCache.set(cacheKey, {
      resultIds: results.map(r => r.id),
      searchRadius,
      expandedSearch,
    });
  }

  // Search history is stored on the device, not on the server.

  return c.json({
    data: {
      results,
      location: { latitude: resolvedLat, longitude: resolvedLng, name: locationName },
      searchRadius,
      expandedSearch,
    }
  });
});

export default search;
