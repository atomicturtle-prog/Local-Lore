import { searchGoogleBooks } from './sources/googleBooks';
import type { NormalizedItem } from './sources/googleBooks';
import { searchOpenLibrary } from './sources/openLibrary';
import { searchWikipedia } from './sources/wikipedia';
import { searchLibraryOfCongress } from './sources/locSource';
import { searchChroniclingAmerica } from './sources/chroniclingAmerica';
import { searchDbpedia } from './sources/dbpedia';
import { searchDPLA } from './sources/dpla';
import { searchNPS } from './sources/nps';
import { generateStories, MAX_ITEMS_TO_PROCESS } from './storyGenerator';
import type { PlaceLabels } from './geocoding';
import { haversineDistance } from './geocoding';

const MIN_RESULTS = 5;
const MAX_RESULTS = 15; // Return more; search route will limit to 10
const SOURCE_FETCH_TIMEOUT_MS = 10000; // 10s per external source

export interface AggregatorParams {
  latitude: number;
  longitude: number;
  placeLabels: PlaceLabels;
  category: string;
}

export interface AggregatorResult {
  items: NormalizedItem[];
  expandedSearch: boolean;
  searchRadiusMiles: number;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  all: ['history legend', 'ghost stories haunted', 'true crime mystery', 'fiction novel', 'folklore tales', 'memoir stories'],
  history: ['history historical', 'historical events', 'heritage', 'colonial pioneer'],
  folklore: ['folklore ghost haunted', 'legend supernatural', 'haunted mystery', 'paranormal ghost'],
  true_crime: ['true crime murder', 'crime mystery thriller', 'unsolved murder'],
  fiction: ['fiction novel story', 'literary fiction', 'novel tales'],
  nonfiction: ['nonfiction narrative', 'documentary journalism', 'investigative'],
  memoir: ['memoir autobiography', 'personal narrative memoir', 'oral history'],
  local_legends: ['local legend urban myth', 'legend mystery folklore', 'ghost story haunted place'],
};

function generateBookQueries(placeLabels: PlaceLabels, category: string): string[] {
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const state = placeLabels.state || '';
  const county = placeLabels.county || '';
  const keywords = CATEGORY_KEYWORDS[category] || CATEGORY_KEYWORDS['all'] || [];

  const queries: string[] = [];

  for (const kw of keywords.slice(0, 4)) {
    if (city) queries.push(`${city} ${kw}`);
  }

  if (county && queries.length < 5) {
    queries.push(`${county} ${keywords[0] || 'history legend'}`);
  }

  if (state && queries.length < 6) {
    queries.push(`${state} ${keywords[0] || 'history folklore'}`);
  }

  return queries.filter(q => q.trim().length > 3).slice(0, 6);
}

function normalizeTitle(title: string): string {
  return title.toLowerCase()
    .replace(/^(the |a |an )/i, '')
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 40);
}

function deduplicateItems(items: NormalizedItem[]): NormalizedItem[] {
  const seen = new Map<string, NormalizedItem>();

  for (const item of items) {
    if (seen.has(item.externalId)) continue;

    const titleKey = normalizeTitle(item.title);
    const authorKey = item.author ? item.author.toLowerCase().split(' ')[0]?.substring(0, 5) || '' : '';
    const dedupKey = `${titleKey}::${authorKey}`;

    if (!seen.has(dedupKey)) {
      seen.set(item.externalId, item);
      seen.set(dedupKey, item);
    }
  }

  const unique = new Map<string, NormalizedItem>();
  for (const item of items) {
    if (!unique.has(item.externalId) && seen.has(item.externalId)) {
      unique.set(item.externalId, item);
    }
  }

  return Array.from(unique.values());
}

function filterByCategory(items: NormalizedItem[], category: string): NormalizedItem[] {
  if (category === 'all') return items;
  return items.filter(item => item.category === category);
}

function storyworthiness(item: NormalizedItem): number {
  const text = `${item.title} ${item.summary} ${item.whyMatches}`.toLowerCase();
  let score = 0;

  const strongHooks = [
    /murder|homicide|serial killer|crime scene|unsolved|disappear|kidnap|robbery|heist|notorious/,
    /ghost|haunt|legend|folklore|witch|supernatural|paranormal|apparition|curse|cryptid/,
    /disaster|fire|earthquake|flood|shipwreck|explosion|riot|scandal|battle|massacre/,
    /abandoned|demolished|forgotten|mysterious|strange|secret|escape|tragedy|buried|hidden/,
  ];
  for (const rx of strongHooks) if (rx.test(text)) score += 0.20;

  if (/\b(17|18|19|20)\d{2}\b/.test(text)) score += 0.08;
  if (/oral history|eyewitness|newspaper|archive|manuscript|photograph/.test(text)) score += 0.08;
  if (
    item.category === 'true_crime' ||
    item.category === 'folklore' ||
    item.category === 'local_legends'
  ) score += 0.14;

  if (item.sourceType === 'book') score -= 0.12;
  if (/city in |county in |population|census|municipality|incorporated city/.test(text)) score -= 0.22;

  return Math.max(-0.3, Math.min(score, 1.0));
}

function rankItems(items: NormalizedItem[], lat: number, lon: number): NormalizedItem[] {
  const sourceWeights: Record<string, number> = {
    'National Park Service': 1.04,
    'DPLA': 1.01,
    'Wikipedia': 1.00,
    'Chronicling America': 0.96,
    'Library of Congress': 0.94,
    'DBpedia': 0.86,
    'Google Books': 0.52,
    'Open Library': 0.48,
  };

  return [...items].sort((a, b) => {
    const distA = haversineDistance(lat, lon, a.latitude, a.longitude);
    const distB = haversineDistance(lat, lon, b.latitude, b.longitude);

    const proxScoreA = 1 / (1 + distA / 10);
    const proxScoreB = 1 / (1 + distB / 10);

    const richA =
      (a.imageUrl ? 0.3 : 0) +
      (a.summary.length > 150 ? 0.4 : a.summary.length > 80 ? 0.2 : 0) +
      (a.sourceLink ? 0.15 : 0) +
      (a.yearPublished ? 0.1 : 0) +
      (a.author ? 0.05 : 0);
    const richB =
      (b.imageUrl ? 0.3 : 0) +
      (b.summary.length > 150 ? 0.4 : b.summary.length > 80 ? 0.2 : 0) +
      (b.sourceLink ? 0.15 : 0) +
      (b.yearPublished ? 0.1 : 0) +
      (b.author ? 0.05 : 0);

    const sourceWeightA = sourceWeights[a.sourceName] || 0.7;
    const sourceWeightB = sourceWeights[b.sourceName] || 0.7;

    const storyA = storyworthiness(a);
    const storyB = storyworthiness(b);

    const scoreA = a.confidenceScore * 0.27 + proxScoreA * 0.22 + richA * 0.15 + sourceWeightA * 0.13 + storyA * 0.23;
    const scoreB = b.confidenceScore * 0.27 + proxScoreB * 0.22 + richB * 0.15 + sourceWeightB * 0.13 + storyB * 0.23;

    return scoreB - scoreA;
  });
}

/** Wrap any promise with a hard timeout — resolves to [] on timeout */
function withTimeout<T extends NormalizedItem[]>(
  promise: Promise<T>,
  ms: number,
  label: string
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) =>
      setTimeout(() => {
        console.warn(`[Aggregator] ${label} timed out after ${ms}ms`);
        resolve([] as unknown as T);
      }, ms)
    ),
  ]);
}

export async function runAggregator(params: AggregatorParams): Promise<AggregatorResult> {
  const { latitude, longitude, placeLabels, category } = params;

  const bookQueries = generateBookQueries(placeLabels, category);
  const wikiRadiusKm = 20;

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  console.log(`[Aggregator] Searching for: ${city}, category: ${category}, queries: ${bookQueries.slice(0, 3).join(' | ')}`);

  // Fan out to ALL sources in parallel, each with a 10s timeout
  const [
    googleResults,
    openLibraryResults,
    wikiResults,
    locResults,
    chroniclingResults,
    dbpediaResults,
    dplaResults,
    npsResults,
  ] = await Promise.allSettled([
    withTimeout(searchGoogleBooks(bookQueries.slice(0, 4), placeLabels), SOURCE_FETCH_TIMEOUT_MS, 'Google Books'),
    withTimeout(searchOpenLibrary(bookQueries.slice(0, 4), placeLabels), SOURCE_FETCH_TIMEOUT_MS, 'Open Library'),
    withTimeout(searchWikipedia(latitude, longitude, wikiRadiusKm, placeLabels), SOURCE_FETCH_TIMEOUT_MS, 'Wikipedia'),
    withTimeout(searchLibraryOfCongress(placeLabels, category), SOURCE_FETCH_TIMEOUT_MS, 'Library of Congress'),
    withTimeout(searchChroniclingAmerica(placeLabels, category), SOURCE_FETCH_TIMEOUT_MS, 'Chronicling America'),
    withTimeout(searchDbpedia(placeLabels, category), SOURCE_FETCH_TIMEOUT_MS, 'DBpedia'),
    withTimeout(searchDPLA(placeLabels, category), SOURCE_FETCH_TIMEOUT_MS, 'DPLA'),
    withTimeout(searchNPS(placeLabels, category), SOURCE_FETCH_TIMEOUT_MS, 'National Park Service'),
  ]);

  const allItems: NormalizedItem[] = [];

  const logSource = (name: string, result: PromiseSettledResult<NormalizedItem[]>) => {
    if (result.status === 'fulfilled') {
      console.log(`[Aggregator] ${name}: ${result.value.length} results`);
      allItems.push(...result.value);
    } else {
      console.error(`[Aggregator] ${name} failed:`, result.reason);
    }
  };

  logSource('Google Books', googleResults);
  logSource('Open Library', openLibraryResults);
  logSource('Wikipedia', wikiResults);
  logSource('Library of Congress', locResults);
  logSource('Chronicling America', chroniclingResults);
  logSource('DBpedia', dbpediaResults);
  logSource('DPLA', dplaResults);
  logSource('National Park Service', npsResults);

  console.log(`[Aggregator] Total raw items: ${allItems.length}`);

  // Filter by category
  let filtered = filterByCategory(allItems, category);

  // Deduplicate
  let deduped = deduplicateItems(filtered);

  // If not enough results with category filter, include all
  if (deduped.length < MIN_RESULTS && category !== 'all') {
    deduped = deduplicateItems(allItems);
  }

  // PRE-RANK before AI to pick the most promising candidates first
  // Then cap at MAX_ITEMS_TO_PROCESS to avoid sending 100+ items to AI
  const preRanked = rankItems(deduped, latitude, longitude);
  const itemsForAI = preRanked.slice(0, MAX_ITEMS_TO_PROCESS);
  console.log(`[Aggregator] Pre-ranked ${deduped.length} items, curating top ${itemsForAI.length}`);

  // Apply AI enrichment when configured; otherwise use deterministic editorial curation
  const synthesized = await generateStories(itemsForAI, placeLabels);
  console.log(`[Aggregator] After story curation: ${synthesized.length} story-worthy items (from ${itemsForAI.length} reviewed)`);

  // Final rank of curated results
  const ranked = rankItems(synthesized, latitude, longitude);

  // Adaptive expansion: if still fewer than MIN_RESULTS, expand Wikipedia radius
  let expandedSearch = false;

  if (ranked.length < MIN_RESULTS) {
    expandedSearch = true;
    try {
      console.log('[Aggregator] Expanding Wikipedia to 75km radius...');
      const expandedWiki = await withTimeout(
        searchWikipedia(latitude, longitude, 75, placeLabels),
        SOURCE_FETCH_TIMEOUT_MS,
        'Wikipedia expanded'
      );
      // Only add new items not already processed
      const combined = deduplicateItems([...preRanked, ...expandedWiki]);
      const newItemsForAI = combined.slice(0, MAX_ITEMS_TO_PROCESS);
      const synthesizedExpanded = await generateStories(newItemsForAI, placeLabels);
      const reranked = rankItems(synthesizedExpanded, latitude, longitude);
      return {
        items: reranked.slice(0, MAX_RESULTS),
        expandedSearch: true,
        searchRadiusMiles: 50,
      };
    } catch {
      // Fall through with what we have
    }
  }

  return {
    items: ranked.slice(0, MAX_RESULTS),
    expandedSearch,
    searchRadiusMiles: wikiRadiusKm * 0.621,
  };
}
