/**
 * Library of Congress API source
 * Free, no API key required.
 * Docs: https://www.loc.gov/apis/json-and-yaml/
 */
import type { NormalizedItem } from './googleBooks';
import type { PlaceLabels } from '../geocoding';
import { classifyCategoryFromText } from './categoryUtils';
import { NOMINATIM_USER_AGENT } from '../userAgent';

interface LocResult {
  id?: string;
  url?: string;
  title?: string;
  description?: string | string[];
  date?: string;
  subject?: string | string[];
  location?: string | string[];
  image_url?: string | string[];
  type?: string | string[];
  contributor?: string | string[];
  language?: string | string[];
}

interface LocResponse {
  results?: LocResult[];
  pagination?: { total?: number };
}

function extractText(val: string | string[] | undefined): string {
  if (!val) return '';
  if (Array.isArray(val)) return val.join('; ');
  return val;
}

function extractFirst(val: string | string[] | undefined): string {
  if (!val) return '';
  if (Array.isArray(val)) return val[0] || '';
  return val;
}

function buildNarrative(item: LocResult, placeLabels: PlaceLabels): string {
  const title = item.title || '';
  const desc = extractText(item.description);
  const location = extractText(item.location);
  const date = item.date || '';
  const city = placeLabels.city || '';

  // Build a narrative from available data
  const parts: string[] = [];

  if (desc && desc.length > 30) {
    // Use the description as the primary narrative
    const cleaned = desc.replace(/\s+/g, ' ').trim();
    parts.push(cleaned.length > 400 ? cleaned.substring(0, 397) + '...' : cleaned);
  } else {
    // Fallback: construct from metadata
    const who = extractText(item.contributor);
    const where = location || city;
    let narrative = title;
    if (who) narrative += ` — documented by ${who}`;
    if (where) narrative += ` in ${where}`;
    if (date) narrative += ` (${date.substring(0, 4)})`;
    narrative += '. A primary historical document preserved in the Library of Congress.';
    parts.push(narrative);
  }

  return parts.join(' ');
}

function buildWhyMatches(item: LocResult, placeLabels: PlaceLabels): string {
  const location = extractText(item.location);
  const date = item.date ? item.date.substring(0, 4) : '';
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const type = extractFirst(item.type);

  const parts: string[] = [];
  if (location && location.toLowerCase().includes(city.toLowerCase())) {
    parts.push(`Directly references ${city}`);
  } else if (city) {
    parts.push(`Discovered in a Library of Congress search for ${city}`);
  }
  if (date) parts.push(`from ${date}`);
  if (type) parts.push(`(${type})`);

  return parts.join(' ') + '. A primary historical source from the Library of Congress.';
}

function isStoryWorthy(item: LocResult): boolean {
  const title = (item.title || '').toLowerCase();
  const desc = extractText(item.description).toLowerCase();
  const type = extractText(item.type).toLowerCase();

  // Skip if no meaningful content
  if (!title || title.length < 5) return false;

  // Skip pure geographic/map items with no narrative
  const skipTypes = /^(map|atlas|finding aid|index|catalog)$/;
  if (skipTypes.test(type) && !desc) return false;

  // Must have some narrative or descriptive content
  if (desc.length < 20 && title.length < 20) return false;

  // Prefer items with narrative-rich types
  const goodTypes = /newspaper|photograph|manuscript|letter|document|book|report|article|pamphlet|diary|memoir/;
  const goodTerms = /history|historic|story|legend|haunted|murder|crime|founded|century|notable|famous|tragedy|mystery|folklore|cultural|heritage|immigrant|labor|war|civil|pioneer|colonial|native|indigenous/;

  return goodTypes.test(type) || goodTerms.test(title + ' ' + desc) || desc.length > 100;
}

export async function searchLibraryOfCongress(placeLabels: PlaceLabels, category: string): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const state = placeLabels.state || '';
  const matchedLocation = [city, state].filter(Boolean).join(', ');

  // Category-specific search terms
  const categoryTermMap: Record<string, string> = {
    all: 'history folklore legend',
    history: 'historical history heritage',
    folklore: 'folklore legend supernatural',
    true_crime: 'crime murder trial',
    fiction: 'fiction novel stories',
    nonfiction: 'documentary narrative',
    memoir: 'memoir personal narrative',
    local_legends: 'legend mystery folklore ghost',
  };

  const categoryTerm = categoryTermMap[category] || categoryTermMap['all'] || 'history';

  // Build search queries: city-specific and state-level
  const queries: string[] = [];
  if (city) queries.push(`${city} ${state} ${categoryTerm}`);
  if (state && city) queries.push(`${state} ${categoryTerm}`);

  for (const rawQuery of queries.slice(0, 2)) {
    try {
      const q = encodeURIComponent(rawQuery);
      // Use canonical URL format that avoids 301 redirect
      const url = `https://www.loc.gov/search/?at=results&c=12&fo=json&q=${q}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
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
      if (!res.ok) continue;

      const data = await res.json() as LocResponse;
      if (!data.results) continue;

      for (const item of data.results) {
        if (!item.title || !item.id) continue;

        const externalId = `loc_${item.id.replace(/[^a-z0-9]/gi, '_')}`;
        if (seen.has(externalId)) continue;
        seen.add(externalId);

        if (!isStoryWorthy(item)) continue;

        const title = item.title;
        const desc = extractText(item.description);
        const subjects = Array.isArray(item.subject) ? item.subject : item.subject ? [item.subject] : [];
        const subjectText = subjects.join(', ');
const locationText = extractText(item.location);
const cityLower = city.toLowerCase();

const locationEvidence = [
  title || '',
  desc,
  subjectText,
  locationText,
].join(' ').toLowerCase();

if (cityLower && !locationEvidence.includes(cityLower)) continue;
        const imageArr = Array.isArray(item.image_url) ? item.image_url : item.image_url ? [item.image_url] : [];
        const imageUrl = imageArr.find(u => u && !u.includes('icon')) || imageArr[0] || null;
        const contributor = extractFirst(item.contributor);
        const yearPublished = item.date ? item.date.substring(0, 4) : null;
        const sourceLink = item.url || null;

        const category_ = classifyCategoryFromText(title, desc + ' ' + subjectText, subjects);
        const summary = buildNarrative(item, placeLabels);
        const whyMatches = buildWhyMatches(item, placeLabels);

        // Confidence: higher if description is substantial or image exists
        let confidence = 0.35;
        if (desc.length > 100) confidence += 0.15;
        if (imageUrl) confidence += 0.1;
        if (contributor) confidence += 0.05;
        if (yearPublished) confidence += 0.05;
       
        const descLower = (desc + ' ' + subjectText + ' ' + title).toLowerCase();
        if (cityLower && descLower.includes(cityLower)) confidence += 0.2;
        else if (state && descLower.includes(state.toLowerCase())) confidence += 0.1;

        results.push({
          externalId,
          title,
          author: contributor || null,
          category: category_,
          sourceType: 'archive',
          sourceName: 'Library of Congress',
          placeName: matchedLocation || 'United States',
          matchedLocation,
          localArea: city,
          latitude: placeLabels.latitude,
          longitude: placeLabels.longitude,
          summary,
          whyMatches,
          sourceLink,
          sourceTitle: 'Library of Congress',
          yearPublished,
          imageUrl: imageUrl ? (imageUrl.startsWith('http') ? imageUrl : `https:${imageUrl}`) : null,
          popularity: 40,
          confidenceScore: Math.min(confidence, 0.9),
        });
      }
    } catch (err) {
      console.error(`[LibraryOfCongress] Error for query "${rawQuery}":`, err);
    }
  }

  return results;
}
