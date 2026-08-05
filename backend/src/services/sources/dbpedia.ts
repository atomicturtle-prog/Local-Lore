/**
 * DBpedia source — using the Lookup API (fast) instead of SPARQL
 * Free, no API key required.
 * https://lookup.dbpedia.org/
 */
import type { NormalizedItem } from './googleBooks';
import type { PlaceLabels } from '../geocoding';
import { classifyCategoryFromText } from './categoryUtils';
import { NOMINATIM_USER_AGENT } from '../userAgent';

interface DbpediaLookupResult {
  resource?: Array<{ URI?: string }>;
  label?: string;
  comment?: string;
  categories?: Array<{ label?: string }>;
  classes?: Array<{ label?: string; URI?: string }>;
  redirectlabel?: string;
  typeName?: string;
  score?: number;
  image?: string;
  thumbnail?: string;
  refCount?: number;
}

interface DbpediaLookupResponse {
  docs?: DbpediaLookupResult[];
}

// Narrative-rich language patterns
const NARRATIVE_MARKERS = /\b(murder|haunt|legend|ghost|found|destroy|burn|built|discover|notorious|famous|tragedy|battle|massacre|crime|flee|escape|buried|curse|forbidden|mystery|supernatural|century|historic|pioneer|immigrant|outlaw|execute|imprison|celebration|triumph|revolt|uprising|conspiracy|secret|hidden|lost|vanish|disappear|exile|refuge|ritual|ceremony|sacrifice|worship|prophecy)\b/i;

function buildDbpediaWhyMatches(name: string, comment: string, city: string): string {
  const firstSentence = comment.split(/[.!?]/)[0]?.trim() || '';
  const dist = city ? `tied to ${city}` : 'tied to this area';
  return `${dist}. ${firstSentence ? firstSentence + '.' : ''} Sourced from DBpedia linked open data.`.replace(/\.\.$/, '.');
}

function extractBestNarrative(text: string, maxLength = 400): string {
  if (!text || text.length < 30) return '';
  if (text.length <= maxLength) return text;

  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
  let best = sentences.slice(0, 4).join(' ');
  let bestScore = 0;

  for (let i = 0; i < Math.min(sentences.length - 2, 12); i++) {
    const window = sentences.slice(i, i + 4).join(' ');
    const score = (window.match(NARRATIVE_MARKERS) || []).length;
    if (score > bestScore) {
      bestScore = score;
      best = window;
    }
  }

  return best.length > maxLength ? best.substring(0, maxLength - 3) + '...' : best.trim();
}

const STORY_CATEGORIES = /event|place|building|monument|historic|settlement|district|neighborhood|landmark|disaster|battle|crime|ghost|haunted|massacre|tragedy/i;

function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    fetch(url, {
      headers: {
        'User-Agent': NOMINATIM_USER_AGENT,
        'Accept': 'application/json',
      },
    }).then(res => {
      clearTimeout(timer);
      resolve(res);
    }).catch(err => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

const CATEGORY_SEARCH_TERMS: Record<string, string> = {
  all: 'history legend ghost crime',
  history: 'history historical event',
  folklore: 'ghost haunted legend paranormal',
  true_crime: 'crime murder tragedy',
  fiction: 'fiction literary story',
  nonfiction: 'documentary history',
  memoir: 'pioneer settler history',
  local_legends: 'legend ghost mystery haunted',
};

export async function searchDbpedia(placeLabels: PlaceLabels, category: string): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const state = placeLabels.state || '';

  if (!city) return [];

  const matchedLocation = [city, state].filter(Boolean).join(', ');
  const termSuffix = CATEGORY_SEARCH_TERMS[category] || CATEGORY_SEARCH_TERMS['all'] || 'history';

  // DBpedia Lookup API - much faster than SPARQL
  const searchQuery = encodeURIComponent(`${city} ${termSuffix}`);
  const url = `https://lookup.dbpedia.org/api/search?query=${searchQuery}&format=json&maxResults=12`;

  try {
    const res = await fetchWithTimeout(url, 12000);
    if (!res.ok) {
      console.warn(`[DBpedia] Lookup API returned ${res.status}`);
      return [];
    }

    const data = await res.json() as DbpediaLookupResponse;
    const docs = data.docs || [];

    console.log(`[DBpedia] Got ${docs.length} lookup results for "${city}"`);

    for (const doc of docs) {
      const name = doc.label || '';
      const comment = doc.comment || '';
      const thumbnail = doc.thumbnail || doc.image || null;
      const uri = doc.resource?.[0]?.URI || '';

      if (!name || comment.length < 60) continue;

      // Skip if not story-worthy categories
      const classLabels = (doc.classes || []).map(c => c.label || '').join(' ').toLowerCase();
      const catLabels = (doc.categories || []).map(c => c.label || '').join(' ').toLowerCase();

      // Skip purely abstract/meta entities
      if (!STORY_CATEGORIES.test(classLabels + ' ' + catLabels + ' ' + comment) && !NARRATIVE_MARKERS.test(comment)) continue;

      // Skip if doesn't mention the city at all
      const cityLower = city.toLowerCase();
      if (!comment.toLowerCase().includes(cityLower) && !name.toLowerCase().includes(cityLower)) continue;

      const externalId = `dbp_${uri.split('/').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 60) || name.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 60)}`;
      if (seen.has(externalId)) continue;
      seen.add(externalId);

      const narrative = extractBestNarrative(comment);
      if (narrative.length < 50) continue;

      const yearMatch = comment.match(/\b(1[5-9]\d\d|20[0-2]\d)\b/);
      const year = yearMatch ? yearMatch[0] : null;

      const category_ = classifyCategoryFromText(name, comment, [classLabels, catLabels]);
      const whyMatches = buildDbpediaWhyMatches(name, comment, city);

      let confidence = 0.45;
      if (comment.length > 300) confidence += 0.15;
      if (thumbnail) confidence += 0.1;
      if (year) confidence += 0.05;
      if (comment.toLowerCase().includes(cityLower)) confidence += 0.2;
      if (NARRATIVE_MARKERS.test(comment)) confidence += 0.1;

      const sourceLink = uri ? `https://dbpedia.org/page/${uri.split('/').pop()}` : null;

      results.push({
        externalId,
        title: name,
        author: null,
        category: category_,
        sourceType: 'place',
        sourceName: 'DBpedia',
        placeName: matchedLocation || city,
        matchedLocation,
        localArea: city,
        latitude: placeLabels.latitude,
        longitude: placeLabels.longitude,
        summary: narrative,
        whyMatches,
        sourceLink,
        sourceTitle: 'DBpedia',
        yearPublished: year,
        imageUrl: thumbnail,
        popularity: 50,
        confidenceScore: Math.min(confidence, 0.95),
      });
    }
  } catch (err) {
    console.error('[DBpedia] Error:', err instanceof Error ? err.message : err);
  }

  return results;
}
