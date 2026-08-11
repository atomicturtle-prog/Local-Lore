/**
 * Chronicling America (via Library of Congress API)
 * Historical US newspaper archive 1770-1963
 * Free, no API key required.
 */
import type { NormalizedItem } from './googleBooks';
import type { PlaceLabels } from '../geocoding';
import { classifyCategoryFromText } from './categoryUtils';
import { NOMINATIM_USER_AGENT } from '../userAgent';

interface LocNewspaperResult {
  id?: string;
  url?: string;
  title?: string;
  description?: string | string[];
  date?: string;
  location?: string | string[];
  subject?: string | string[];
  partof?: string[];
  original_format?: string[];
}

interface LocSearchResponse {
  results?: LocNewspaperResult[];
}

function extractText(val: string | string[] | undefined): string {
  if (!val) return '';
  if (Array.isArray(val)) return val.join('; ');
  return val;
}

function buildNewspaperNarrative(item: LocNewspaperResult, city: string): string {
  const title = item.title || '';
  const desc = extractText(item.description);
  const date = item.date ? new Date(item.date).getFullYear() : '';
  const location = extractText(item.location);

  // Title often contains newspaper name + date: "New Orleans Tribune, July 2, 1865"
  // Description often has location or brief content
  const parts: string[] = [];

  // Opening: newspaper name + date context
  if (date) {
    parts.push(`From ${date}:`);
  }

  if (desc && desc.length > 20) {
    // Clean up description
    const cleaned = desc.replace(/\s+/g, ' ').trim();
    parts.push(cleaned.length > 350 ? cleaned.substring(0, 347) + '...' : cleaned);
  } else {
    // Fallback: construct from metadata
    const where = location || city;
    parts.push(`Historical newspaper coverage${where ? ` from ${where}` : ''}. This edition is preserved in the Library of Congress Chronicling America archive, offering a primary source window into the history of the region.`);
  }

  return parts.join(' ');
}

function isNewspaperStoryWorthy(item: LocNewspaperResult): boolean {
  // Only include actual newspaper items from Chronicling America
  const partof = (item.partof || []).join(' ').toLowerCase();
  const format = (item.original_format || []).join(' ').toLowerCase();

  if (!format.includes('newspaper') && !partof.includes('chronicling america')) {
    return false;
  }

  const title = (item.title || '').toLowerCase();
  const desc = extractText(item.description).toLowerCase();

  // Must have some meaningful content
  return (title.length > 10 || desc.length > 20);
}

export async function searchChroniclingAmerica(placeLabels: PlaceLabels, category: string): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const state = placeLabels.state || '';
  const matchedLocation = [city, state].filter(Boolean).join(', ');

  if (!city && !state) return [];

  // Category-specific search terms
  const categoryTermMap: Record<string, string> = {
    all: 'history crime ghost legend',
    history: 'history historic event',
    folklore: 'ghost haunted legend mystery',
    true_crime: 'murder crime arrested',
    fiction: 'story novel author',
    nonfiction: 'history investigation',
    memoir: 'pioneer settler life',
    local_legends: 'legend ghost mystery haunted',
  };

  const searchTerm = categoryTermMap[category] || 'history legend';
  const locationTerm = city || state;

  try {
    const query = encodeURIComponent(`${locationTerm} ${searchTerm}`);
    // Use LOC API with newspaper format filter (correct hyphen format)
    const url = `https://www.loc.gov/search/?at=results&c=12&fa=original-format:newspaper&fo=json&q=${query}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    let res: Response;
    try {
      res = await fetch(url, {
        headers: {
          'User-Agent': NOMINATIM_USER_AGENT,
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!res.ok) {
      console.warn(`[ChroniclingAmerica] LOC API returned ${res.status}`);
      return [];
    }

    const data = await res.json() as LocSearchResponse;
    if (!data.results) return [];

    console.log(`[ChroniclingAmerica] Got ${data.results.length} newspaper results for "${locationTerm}"`);

    for (const item of data.results) {
      if (!item.id || !item.title) continue;

      const externalId = `ca_${item.id.replace(/[^a-z0-9]/gi, '_').substring(0, 80)}`;
      if (seen.has(externalId)) continue;
      seen.add(externalId);

      if (!isNewspaperStoryWorthy(item)) continue;

      const date = item.date ? new Date(item.date).getFullYear() : null;
      const desc = extractText(item.description);
      const subjects = Array.isArray(item.subject) ? item.subject : item.subject ? [item.subject] : [];
      const locationStr = extractText(item.location);
const cityLower = city.toLowerCase();
const locationEvidence = [
  item.title || '',
  desc,
  subjects.join(' '),
  locationStr,
].join(' ').toLowerCase();

if (!locationEvidence.includes(cityLower)) continue;

      const title = `${item.title.replace(/\s*\(.*?\)\s*,?\s*\d+.*$/, '')} — Historical Newspaper (${date || 'date unknown'})`;
      const summary = buildNewspaperNarrative(item, city);
      const whyMatches = `Historical newspaper coverage from ${locationStr || city}${date ? `, ${date}` : ''}. Primary source from the Library of Congress Chronicling America archive.`;

      const allText = [item.title, desc, subjects.join(', ')].join(' ');
      const category_ = classifyCategoryFromText(item.title, allText, subjects);

      // Confidence
      let confidence = 0.50; // Strong primary source
      if (desc.length > 50) confidence += 0.1;
     
      const descLower = (desc + ' ' + locationStr).toLowerCase();
      if (cityLower && descLower.includes(cityLower)) confidence += 0.2;
      else if (state && descLower.includes(state.toLowerCase())) confidence += 0.1;

      const sourceLink = item.url || null;

      results.push({
        externalId,
        title,
        author: null,
        category: category_,
        sourceType: 'newspaper',
        sourceName: 'Chronicling America',
        placeName: locationStr || matchedLocation,
        matchedLocation,
        localArea: city,
        latitude: placeLabels.latitude,
        longitude: placeLabels.longitude,
        summary,
        whyMatches,
        sourceLink,
        sourceTitle: 'Chronicling America',
        yearPublished: date ? String(date) : null,
        imageUrl: null,
        popularity: 50,
        confidenceScore: Math.min(confidence, 0.92),
      });
    }
  } catch (err) {
    console.error('[ChroniclingAmerica] Error:', err);
  }

  return results;
}
