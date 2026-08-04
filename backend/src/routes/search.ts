import { Hono } from 'hono';
import { z } from 'zod/v4';
import { prisma } from '../prisma';
import { geocodeQuery, geocodeZip, haversineDistance, resolveLocation } from '../services/geocoding';
import { adaptiveSearch } from '../services/adaptiveSearch';
import { runAggregator } from '../services/aggregator';
import type { NormalizedItem } from '../services/sources/googleBooks';

const search = new Hono<{
  Variables: { user: { id: string; email: string } | null; session: unknown | null };
}>();

// Hard cap on total search time — prevents infinite hangs
const AGGREGATOR_TIMEOUT_MS = 75000; // 75 seconds

const searchSchema = z.object({
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  zipCode: z.string().optional(),
  query: z.string().optional(),
  category: z.string().default('all'),
  sort: z.string().default('relevance'),
});

async function upsertStoryResults(items: NormalizedItem[]): Promise<string[]> {
  const ids: string[] = [];
  for (const item of items) {
    try {
      // Try to find existing by externalId
      const existing = await prisma.storyResult.findFirst({
        where: { externalId: item.externalId },
        select: { id: true },
      });

      if (existing) {
        await prisma.storyResult.update({
          where: { id: existing.id },
          data: {
            title: item.title,
            category: item.category,
            sourceType: item.sourceType,
            sourceName: item.sourceName,
            placeName: item.placeName,
            matchedLocation: item.matchedLocation,
            localArea: item.localArea,
            latitude: item.latitude,
            longitude: item.longitude,
            summary: item.summary,
            whyMatches: item.whyMatches,
            sourceLink: item.sourceLink,
            sourceTitle: item.sourceTitle,
            author: item.author,
            yearPublished: item.yearPublished,
            imageUrl: item.imageUrl,
            popularity: item.popularity,
            confidenceScore: item.confidenceScore,
          },
        });
        ids.push(existing.id);
      } else {
        const created = await prisma.storyResult.create({
          data: {
            title: item.title,
            category: item.category,
            sourceType: item.sourceType,
            sourceName: item.sourceName,
            placeName: item.placeName,
            matchedLocation: item.matchedLocation,
            localArea: item.localArea,
            latitude: item.latitude,
            longitude: item.longitude,
            summary: item.summary,
            whyMatches: item.whyMatches,
            sourceLink: item.sourceLink,
            sourceTitle: item.sourceTitle,
            author: item.author,
            yearPublished: item.yearPublished,
            imageUrl: item.imageUrl,
            popularity: item.popularity,
            externalId: item.externalId,
            confidenceScore: item.confidenceScore,
          },
        });
        ids.push(created.id);
      }
    } catch (err) {
      console.error('[upsertStoryResults] Error upserting:', item.externalId, err);
    }
  }
  return ids;
}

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
  const cached = await prisma.searchCache.findUnique({ where: { cacheKey } });

  let results: Array<{
    id: string;
    title: string;
    category: string;
    sourceType: string;
    sourceName: string;
    matchedLocation: string;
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
    confidenceScore: number;
    distance: number;
  }>;
  let searchRadius: number;
  let expandedSearch: boolean;

  if (cached && new Date() < cached.expiresAt) {
    // Use cache
    const ids = JSON.parse(cached.resultIds) as string[];
    const stories = await prisma.storyResult.findMany({ where: { id: { in: ids } } });
    results = ids
      .map(id => stories.find(s => s.id === id))
      .filter((s): s is NonNullable<typeof s> => s !== undefined)
      .map(s => ({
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
    } catch (err) {
      console.error('[Search] Aggregator failed or timed out, falling back to DB only:', err);
    }

    // Upsert aggregator items into DB
    const apiIds = aggregatorItems.length > 0 ? await upsertStoryResults(aggregatorItems) : [];

    // Also run adaptive DB search to include existing seed data + previously cached results
    const dbResult = await adaptiveSearch({ latitude: resolvedLat, longitude: resolvedLng, category, sort });
    const dbIds = dbResult.results.map(r => r.id);

    // Merge: API results first (they're newer/richer), then DB seed results
    const allIdsSeen = new Set<string>();
    const mergedIds: string[] = [];
    for (const id of [...apiIds, ...dbIds]) {
      if (!allIdsSeen.has(id)) {
        allIdsSeen.add(id);
        mergedIds.push(id);
      }
    }

    // Fetch merged stories
    const allStories = await prisma.storyResult.findMany({ where: { id: { in: mergedIds } } });

    // Apply distance and sort
    const withDistance = allStories.map(s => ({
      ...s,
      distance: haversineDistance(resolvedLat, resolvedLng, s.latitude, s.longitude),
    }));

    // Sort by relevance (confidence + proximity + popularity)
    const sorted = withDistance.sort((a, b) => {
      const confA = a.confidenceScore;
      const confB = b.confidenceScore;
      const proxA = 1 / (1 + a.distance / 10);
      const proxB = 1 / (1 + b.distance / 10);
      const scoreA = confA * 0.4 + proxA * 0.4 + (a.popularity / 100) * 0.2;
      const scoreB = confB * 0.4 + proxB * 0.4 + (b.popularity / 100) * 0.2;
      return scoreB - scoreA;
    });

    results = sorted.slice(0, 10);
    searchRadius = Math.max(aggSearchRadius, dbResult.searchRadius);
    expandedSearch = aggExpandedSearch || dbResult.expandedSearch;

    // Cache results for 24 hours
    await prisma.searchCache.upsert({
      where: { cacheKey },
      create: {
        cacheKey,
        latitude: resolvedLat,
        longitude: resolvedLng,
        category,
        resultIds: JSON.stringify(results.map(r => r.id)),
        searchRadius,
        expandedSearch,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      update: {
        resultIds: JSON.stringify(results.map(r => r.id)),
        searchRadius,
        expandedSearch,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
  }

  // Save to search history if user is logged in
  const user = c.get('user');
  if (user) {
    await prisma.search.create({
      data: {
        userId: user.id,
        query: locationName,
        latitude: resolvedLat,
        longitude: resolvedLng,
        radius: searchRadius,
        category,
        resultCount: results.length,
      },
    });
  }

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
