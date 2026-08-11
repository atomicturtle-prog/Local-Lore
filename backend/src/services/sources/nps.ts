/**
 * National Park Service API
 */
import type { NormalizedItem } from './googleBooks';
import type { PlaceLabels } from '../geocoding';
import { classifyCategoryFromText } from './categoryUtils';
import { env } from '../../env';
import { NOMINATIM_USER_AGENT } from '../userAgent';

type NpsImage = { url?: string; altText?: string; caption?: string };
type NpsItem = {
  id?: string;
  title?: string;
  url?: string;
  listingDescription?: string;
  description?: string;
  bodyText?: string;
  images?: NpsImage[];
  relatedParks?: Array<{ fullName?: string; name?: string; states?: string; designation?: string }>;
};

const STORY_TERMS: Record<string, string[]> = {
  all: ['history', 'murder crime', 'ghost legend', 'disaster fire', 'scandal abandoned'],
  history: ['history', 'disaster', 'historic place'],
  folklore: ['ghost legend folklore', 'supernatural'],
  true_crime: ['murder crime unsolved', 'disappearance robbery'],
  fiction: ['author literary'],
  nonfiction: ['history investigation'],
  memoir: ['people oral history'],
  local_legends: ['legend ghost haunted'],
};

function clean(text: string, max = 520): string {
  const normalized = (text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return normalized.length > max ? normalized.slice(0, max - 3) + '...' : normalized;
}

function storySignal(text: string): number {
  const t = text.toLowerCase();
  const groups = [
    /murder|homicide|crime|unsolved|disappear|kidnap|robbery|notorious/,
    /ghost|haunt|legend|folklore|supernatural|witch|curse|paranormal/,
    /disaster|fire|earthquake|flood|shipwreck|explosion|riot|scandal|battle/,
    /abandoned|demolished|forgotten|mysterious|strange|secret|escape|tragedy/,
  ];
  return groups.reduce((score, rx) => score + (rx.test(t) ? 1 : 0), 0);
}

async function queryEndpoint(endpoint: 'articles' | 'people' | 'places', query: string): Promise<NpsItem[]> {
  if (!env.NPS_API_KEY) return [];

  const params = new URLSearchParams({
    q: query,
    limit: '25',
    api_key: env.NPS_API_KEY,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(`https://developer.nps.gov/api/v1/${endpoint}?${params.toString()}`, {
      headers: {
        'User-Agent': NOMINATIM_USER_AGENT,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      console.warn(`[NPS] ${endpoint} returned ${response.status}`);
      return [];
    }
    const data = await response.json() as { data?: NpsItem[] };
    return data.data || [];
  } catch (err) {
    console.error(`[NPS] ${endpoint} error:`, err);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchNPS(placeLabels: PlaceLabels, category: string): Promise<NormalizedItem[]> {
  if (!env.NPS_API_KEY) {
    console.warn('[NPS] NPS_API_KEY not configured; skipping source');
    return [];
  }

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const state = placeLabels.state || '';
  if (!city) return [];

  const terms = STORY_TERMS[category] || STORY_TERMS.all;
  const queries = [
    [city, state].filter(Boolean).join(' '),
   [city, state, (terms ?? [])[0] || 'history'].filter(Boolean).join(' '),
  [city, state, (terms ?? [])[1] || 'legend'].filter(Boolean).join(' '),
  ];

  const settled = await Promise.allSettled(
    (['articles', 'people', 'places'] as const).flatMap(endpoint =>
      queries.map(query => queryEndpoint(endpoint, query))
    )
  );

  const raw: NpsItem[] = [];
  for (const result of settled) {
    if (result.status === 'fulfilled') raw.push(...result.value);
  }

  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    const id = item.id || item.url || item.title;
    if (!id || seen.has(id)) continue;
    const title = clean(item.title || '', 160);
    if (!title) continue;

    const description = clean(item.listingDescription || item.description || item.bodyText || '', 520);
    const parks = (item.relatedParks || []).map(p => p.fullName || p.name || '').filter(Boolean);

    const combined = [title, description, parks.join(' ')].join(' ');
    const lower = combined.toLowerCase();
    const cityMatch = lower.includes(city.toLowerCase());
    const stateMatch = state
  ? new RegExp(`\\b${state.toLowerCase()}\\b`, 'i').test(lower)
  : false;
    const signal = storySignal(combined);

    if (!cityMatch && !(stateMatch && signal > 0)) continue;
    if (!description && signal === 0) continue;

    seen.add(id);

    const imageUrl = item.images?.find(image => image.url)?.url || null;
    const sourceLink = item.url || null;
    const matchedLocation = [city, state].filter(Boolean).join(', ');

    let confidence = 0.54;
    if (cityMatch) confidence += 0.22;
    else if (stateMatch) confidence += 0.08;
    confidence += Math.min(signal * 0.06, 0.18);
    if (description.length > 120) confidence += 0.05;
    if (imageUrl) confidence += 0.03;

    results.push({
      externalId: `nps_${String(id).replace(/[^a-z0-9]/gi, '_').slice(0, 90)}`,
      title,
      author: null,
      category: classifyCategoryFromText(title, description, parks),
      sourceType: 'historic_site',
      sourceName: 'National Park Service',
      placeName: parks[0] || matchedLocation,
      matchedLocation,
      localArea: placeLabels.neighborhood || city,
      latitude: placeLabels.latitude,
      longitude: placeLabels.longitude,
      summary: description || `${title}, documented by the National Park Service.`,
      whyMatches: `An authoritative National Park Service story connected to ${matchedLocation}.`,
      sourceLink,
      sourceTitle: 'National Park Service',
      yearPublished: null,
      imageUrl,
      popularity: 70 + signal * 10,
      confidenceScore: Math.min(confidence, 0.98),
    });
  }

  return results;
}
