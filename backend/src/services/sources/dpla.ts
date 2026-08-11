/**
 * Digital Public Library of America
 */
import type { NormalizedItem } from './googleBooks';
import type { PlaceLabels } from '../geocoding';
import { classifyCategoryFromText } from './categoryUtils';
import { env } from '../../env';
import { NOMINATIM_USER_AGENT } from '../userAgent';

type AnyRecord = Record<string, any>;

function firstText(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    for (const entry of value) {
      const text = firstText(entry);
      if (text) return text;
    }
    return '';
  }
  if (typeof value === 'object') {
    const obj = value as AnyRecord;
    return firstText(obj.name || obj.title || obj.displayDate || obj.value);
  }
  return String(value);
}

function allText(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(firstText).filter(Boolean);
  const text = firstText(value);
  return text ? [text] : [];
}

function clean(text: string, max = 440): string {
  const normalized = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return normalized.length > max ? normalized.slice(0, max - 3) + '...' : normalized;
}

const STORY_TERMS: Record<string, string[]> = {
  all: ['murder disappearance crime', 'ghost haunted legend folklore', 'disaster fire scandal abandoned', 'oral history unusual history'],
  history: ['historic history disaster', 'fire earthquake flood scandal', 'abandoned demolished forgotten'],
  folklore: ['ghost haunted legend folklore', 'witch supernatural apparition'],
  true_crime: ['murder homicide crime unsolved', 'disappearance kidnapping robbery'],
  fiction: ['literary author novel'],
  nonfiction: ['oral history documentary investigation'],
  memoir: ['oral history memoir autobiography'],
  local_legends: ['local legend urban legend ghost haunted'],
};

function storySignal(text: string): number {
  const t = text.toLowerCase();
  const groups = [
    /murder|homicide|unsolved|disappear|kidnap|crime|robbery|heist/,
    /ghost|haunt|legend|folklore|witch|supernatural|paranormal|apparition|curse/,
    /disaster|fire|earthquake|flood|shipwreck|explosion|riot|scandal/,
    /abandoned|demolished|forgotten|notorious|mysterious|strange|oral history/,
  ];
  return groups.reduce((score, rx) => score + (rx.test(t) ? 1 : 0), 0);
}

export async function searchDPLA(placeLabels: PlaceLabels, category: string): Promise<NormalizedItem[]> {
  if (!env.DPLA_API_KEY) {
    console.warn('[DPLA] DPLA_API_KEY not configured; skipping source');
    return [];
  }

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const state = placeLabels.state || '';
  if (!city) return [];

  const terms = STORY_TERMS[category] || STORY_TERMS.all;
  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  for (const storyTerm of (terms ?? []).slice(0, 3)) {
    try {
      const params = new URLSearchParams({
        q: [city, state, storyTerm].filter(Boolean).join(' '),
        page_size: '15',
        api_key: env.DPLA_API_KEY,
      });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      let response: Response;
      try {
        response = await fetch(`https://api.dp.la/v2/items?${params.toString()}`, {
          headers: { 'User-Agent': NOMINATIM_USER_AGENT, Accept: 'application/json' },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        console.warn(`[DPLA] API returned ${response.status}`);
        continue;
      }

      const data = await response.json() as { docs?: AnyRecord[] };
      for (const doc of data.docs || []) {
        if (!doc.id || seen.has(doc.id)) continue;

        const resource = doc.sourceResource || {};
        const title = clean(firstText(resource.title), 160);
        const descriptions = allText(resource.description);
        const subjects = allText(resource.subject);
        const spatial = allText(resource.spatial);
        const creator = firstText(resource.creator);
        const date = firstText(resource.date);
        if (!title) continue;

        const description = clean(descriptions.join(' '), 520);
        const combined = [title, description, subjects.join(' '), spatial.join(' ')].join(' ');
        const lower = combined.toLowerCase();
        const cityMatch = lower.includes(city.toLowerCase());
        const stateMatch = state ? lower.includes(state.toLowerCase()) : false;
        const signal = storySignal(combined);

        if (!cityMatch && !stateMatch && signal === 0) continue;
        if (!description && signal === 0) continue;

        seen.add(doc.id);
        const provider =
          firstText(doc.dataProvider) ||
          firstText(doc.provider) ||
          'Digital Public Library of America';
        const sourceLink = firstText(doc.isShownAt) || null;
        const objectUrl = firstText(doc.object) || '';
        const imageUrl = /^https?:\/\//i.test(objectUrl) ? objectUrl : null;
        const matchedLocation = spatial[0] || [city, state].filter(Boolean).join(', ');

        let confidence = 0.48;
        if (cityMatch) confidence += 0.22;
        else if (stateMatch) confidence += 0.08;
        confidence += Math.min(signal * 0.06, 0.18);
        if (description.length > 100) confidence += 0.06;
        if (sourceLink) confidence += 0.03;

        results.push({
          externalId: `dpla_${doc.id}`,
          title,
          author: creator || null,
          category: classifyCategoryFromText(title, description, subjects),
          sourceType: 'archive',
          sourceName: 'DPLA',
          placeName: matchedLocation,
          matchedLocation,
          localArea: placeLabels.neighborhood || city,
          latitude: placeLabels.latitude,
          longitude: placeLabels.longitude,
          summary: description || `${title}. Archival material connected to ${matchedLocation}.`,
          whyMatches: `Archival material from ${provider} tied to ${matchedLocation}.`,
          sourceLink,
          sourceTitle: provider,
          yearPublished: date ? (date.match(/\b(1[5-9]\d{2}|20\d{2})\b/)?.[0] || null) : null,
          imageUrl,
          popularity: 55 + signal * 8,
          confidenceScore: Math.min(confidence, 0.96),
        });
      }
    } catch (err) {
      console.error(`[DPLA] Error for ${city}:`, err);
    }
  }

  return results;
}
