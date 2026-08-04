import { haversineDistance } from '../geocoding';
import type { PlaceLabels } from '../geocoding';
import type { NormalizedItem } from './googleBooks';
import { classifyCategoryFromText } from './categoryUtils';

interface GeoSearchResult {
  pageid: number;
  ns: number;
  title: string;
  lat: number;
  lon: number;
  dist: number;
}

interface WikiSummary {
  title: string;
  extract: string;
  thumbnail?: { source: string };
  content_urls?: { desktop?: { page?: string } };
  coordinates?: { lat: number; lon: number };
  description?: string;
  type?: string;
}

interface WikiSectionData {
  sections?: Array<{ title: string; content: string }>;
}

// Pages that are likely not story-worthy (redirect stubs, disambiguation)
const SKIP_PATTERNS = /^(list of|lists of|index of|outline of|category:|template:|wikipedia:|portal:|file:)/i;

// High-value narrative keywords — prioritize these pages
const HIGH_VALUE_PATTERNS = /\b(murder|haunted|ghost|legend|massacre|tragedy|crime|notorious|cursed|disappeared|vanished|executed|hanged|burned|destroyed|shipwreck|buried|treasure|cult|scandal|outbreak|disaster|flood|fire|riot|uprising|trial|convicted|lynching|conspiracy|secret|forbidden|mysterious|paranormal|supernatural|curse|prophecy|enchanted)\b/i;

// Minimum signals for a page to be story-worthy
const RELEVANT_TERMS = /historic|history|landmark|founded|established|century|notable|famous|legend|haunted|ghost|murder|crime|story|stories|literary|author|writer|novel|book|museum|theater|theatre|building|house|church|cemetery|graveyard|battle|war|massacre|tragedy|mystery|supernatural|cultural|heritage|folklore|legend|pioneer|immigrant|native|colonial|revolt|uprising|execution|lynching|trial|convicted|notorious|cursed|disaster|shipwreck|burned|destroyed|abandoned/i;

function isRelevant(title: string, extract: string): boolean {
  if (SKIP_PATTERNS.test(title)) return false;
  if (extract.length < 60) return false;

  const text = (title + ' ' + extract).toLowerCase();
  return RELEVANT_TERMS.test(text) || extract.length > 250;
}

/**
 * Extract the most narrative-rich portion of a Wikipedia extract
 */
function extractNarrativePortion(extract: string, maxLength = 420): string {
  if (extract.length <= maxLength) return extract;

  // Try to find the most story-rich sentences
  const sentences = extract.match(/[^.!?]+[.!?]+/g) || [];

  let bestScore = -1;
  let bestStart = 0;

  for (let i = 0; i < sentences.length - 1; i++) {
    const window = sentences.slice(i, i + 5).join(' ');
    // Score based on narrative markers
    const score =
      (window.match(HIGH_VALUE_PATTERNS) || []).length * 3 +
      (window.match(/\b\d{4}\b/g) || []).length * 2 +
      (window.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) || []).length;
    if (score > bestScore) {
      bestScore = score;
      bestStart = i;
    }
  }

  const excerpt = sentences.slice(bestStart, bestStart + 5).join(' ').trim();
  return excerpt.length > maxLength ? excerpt.substring(0, maxLength - 3) + '...' : excerpt;
}

function generateWikiWhyMatches(
  title: string,
  extract: string,
  distanceMiles: number,
  placeLabels: PlaceLabels
): string {
  const dist =
    distanceMiles < 0.3
      ? 'at your location'
      : distanceMiles < 1
      ? 'less than a mile from you'
      : distanceMiles < 5
      ? `${distanceMiles.toFixed(1)} miles away`
      : `${distanceMiles.toFixed(1)} miles from ${placeLabels.city || 'your location'}`;

  // Find the most specific sentence in the extract
  const sentences = extract.match(/[^.!?]+[.!?]+/g) || [];
  const bestSentence = sentences.find(s => HIGH_VALUE_PATTERNS.test(s))
    || sentences.find(s => /\b\d{4}\b/.test(s))
    || sentences[0]
    || extract.substring(0, 120);

  return `Located ${dist}. ${bestSentence?.trim() || ''}`.trim().replace(/\.\.$/, '.');
}

export async function searchWikipedia(
  lat: number,
  lon: number,
  radiusKm: number,
  placeLabels: PlaceLabels
): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];

  try {
    const radiusMeters = Math.min(radiusKm * 1000, 10000); // Wikipedia max is 10000m
    const geoUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}&gsradius=${radiusMeters}&gslimit=25&format=json&origin=*`;
    const geoRes = await fetch(geoUrl, {
      headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' },
      signal: AbortSignal.timeout(12000),
    });
    if (!geoRes.ok) return [];

    const geoData = (await geoRes.json()) as {
      query?: { geosearch?: GeoSearchResult[] };
    };
    const pages = geoData.query?.geosearch || [];

    if (pages.length === 0) return [];

    // Fetch summaries for top 20 pages in parallel
    const topPages = pages.slice(0, 20);
    const summaryPromises = topPages.map(async (page) => {
      try {
        const encodedTitle = encodeURIComponent(page.title.replace(/ /g, '_'));
        const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;
        const sRes = await fetch(summaryUrl, {
          headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' },
          signal: AbortSignal.timeout(8000),
        });
        if (!sRes.ok) return null;
        const summary = (await sRes.json()) as WikiSummary;
        return { page, summary };
      } catch {
        return null;
      }
    });

    const summaryResults = await Promise.all(summaryPromises);

    const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
    const matchedLocation = [city, placeLabels.state].filter(Boolean).join(', ');

    for (const item of summaryResults) {
      if (!item) continue;
      const { page, summary } = item;

      if (!isRelevant(summary.title, summary.extract)) continue;

      const pageLat = summary.coordinates?.lat ?? page.lat;
      const pageLon = summary.coordinates?.lon ?? page.lon;
      const distanceMiles = haversineDistance(lat, lon, pageLat, pageLon);

      const category = classifyCategoryFromText(summary.title, summary.extract, []);
      const narrativeSummary = extractNarrativePortion(summary.extract, 420);
      const whyMatches = generateWikiWhyMatches(
        summary.title,
        summary.extract,
        distanceMiles,
        placeLabels
      );
      const imageUrl = summary.thumbnail?.source || null;
      const sourceLink =
        summary.content_urls?.desktop?.page ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(summary.title)}`;

      // Confidence based on extract quality, distance, and narrative richness
      let confidence = 0.4;
      if (summary.extract.length > 300) confidence += 0.1;
      if (summary.extract.length > 600) confidence += 0.05;
      if (imageUrl) confidence += 0.1;
      if (distanceMiles < 1) confidence += 0.25;
      else if (distanceMiles < 5) confidence += 0.2;
      else if (distanceMiles < 20) confidence += 0.1;
      // Bonus for high-value narrative content
      if (HIGH_VALUE_PATTERNS.test(summary.title + ' ' + summary.extract)) confidence += 0.15;

      const popularityScore = Math.min(
        Math.round((1 / (1 + distanceMiles * 0.1)) * 60),
        70
      );

      results.push({
        externalId: `wiki_${page.pageid}`,
        title: summary.title,
        author: null,
        category,
        sourceType: 'place',
        sourceName: 'Wikipedia',
        placeName: matchedLocation || summary.description || page.title,
        matchedLocation,
        localArea: city,
        latitude: pageLat,
        longitude: pageLon,
        summary: narrativeSummary,
        whyMatches,
        sourceLink,
        sourceTitle: 'Wikipedia',
        yearPublished: null,
        imageUrl,
        popularity: popularityScore,
        confidenceScore: Math.min(confidence, 1.0),
      });
    }

    // Also search Wikipedia for category-specific stories by city name
    // This catches folklore/crime stories not tied to specific geotagged locations
    if (city && results.length < 8) {
      const extraResults = await searchWikipediaByText(city, placeLabels, matchedLocation);
      // Only add new ones
      const existingIds = new Set(results.map(r => r.externalId));
      for (const r of extraResults) {
        if (!existingIds.has(r.externalId)) {
          results.push(r);
        }
      }
    }
  } catch (err) {
    console.error('[Wikipedia] GeoSearch error:', err);
  }

  return results;
}

/**
 * Text-based Wikipedia search for city-specific stories
 * Catches articles not geotagged but clearly about this location
 */
async function searchWikipediaByText(
  city: string,
  placeLabels: PlaceLabels,
  matchedLocation: string
): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];

  // Search terms targeting story-rich categories
  const searchQueries = [
    `${city} haunting ghost legend`,
    `${city} murder crime history`,
    `${city} folklore local legend`,
    `${city} historical tragedy disaster`,
  ];

  for (const searchQuery of searchQueries.slice(0, 2)) {
    try {
      const encoded = encodeURIComponent(searchQuery);
      const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&srlimit=5&srnamespace=0&format=json&origin=*`;

      const res = await fetch(url, {
        headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;

      const data = (await res.json()) as {
        query?: { search?: Array<{ pageid: number; title: string; snippet: string }> };
      };
      const hits = data.query?.search || [];

      for (const hit of hits) {
        if (SKIP_PATTERNS.test(hit.title)) continue;

        // Fetch summary
        try {
          const encodedTitle = encodeURIComponent(hit.title.replace(/ /g, '_'));
          const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;
          const sRes = await fetch(summaryUrl, {
            headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' },
            signal: AbortSignal.timeout(6000),
          });
          if (!sRes.ok) continue;
          const summary = (await sRes.json()) as WikiSummary;

          if (!isRelevant(summary.title, summary.extract)) continue;

          const pageLat = summary.coordinates?.lat ?? placeLabels.latitude;
          const pageLon = summary.coordinates?.lon ?? placeLabels.longitude;
          const category = classifyCategoryFromText(summary.title, summary.extract, []);
          const narrativeSummary = extractNarrativePortion(summary.extract, 420);

          // Lower confidence for text-search results (less location-specific)
          let confidence = 0.35;
          if (summary.extract.length > 300) confidence += 0.1;
          if (summary.thumbnail) confidence += 0.1;
          if (HIGH_VALUE_PATTERNS.test(summary.title + ' ' + summary.extract)) confidence += 0.1;
          const cityLower = city.toLowerCase();
          if (summary.extract.toLowerCase().includes(cityLower) || summary.title.toLowerCase().includes(cityLower)) {
            confidence += 0.2;
          }

          const sourceLink =
            summary.content_urls?.desktop?.page ||
            `https://en.wikipedia.org/wiki/${encodeURIComponent(summary.title)}`;

          results.push({
            externalId: `wiki_${hit.pageid}`,
            title: summary.title,
            author: null,
            category,
            sourceType: 'place',
            sourceName: 'Wikipedia',
            placeName: matchedLocation,
            matchedLocation,
            localArea: city,
            latitude: pageLat,
            longitude: pageLon,
            summary: narrativeSummary,
            whyMatches: `Found in a search for stories connected to ${city}. ${summary.extract.split('.')[0]?.trim() || ''}.`,
            sourceLink,
            sourceTitle: 'Wikipedia',
            yearPublished: null,
            imageUrl: summary.thumbnail?.source || null,
            popularity: 35,
            confidenceScore: Math.min(confidence, 0.85),
          });
        } catch {
          // Skip
        }
      }
    } catch (err) {
      console.error(`[Wikipedia] Text search error for "${searchQuery}":`, err);
    }
  }

  return results;
}
