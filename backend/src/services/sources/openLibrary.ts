import type { PlaceLabels } from '../geocoding';
import type { NormalizedItem } from './googleBooks';
import { classifyCategoryFromText } from './categoryUtils';
import { NOMINATIM_USER_AGENT } from '../userAgent';

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  subject?: string[];
  cover_i?: number;
  edition_count?: number;
  place?: string[];
  time?: string[];
  person?: string[];
  first_sentence?: string[];
}

const STORY_SUBJECTS = /murder|crime|haunted|ghost|legend|folklore|mystery|tragedy|disaster|war|battle|history|pioneer|immigrant|native|colonial|civil rights|underground|revolution|uprising|outlaw|bandit|heist|scandal|conspiracy|execution|lynching|cursed|paranormal|supernatural|forbidden|lost|vanished|disappeared/i;

function buildOpenLibraryNarrative(
  doc: OpenLibraryDoc,
  placeLabels: PlaceLabels,
  query: string
): string {
  const title = doc.title || '';
  const author = doc.author_name?.[0] || null;
  const subjects = doc.subject || [];
  const places = doc.place || [];
  const times = doc.time || [];
  const people = doc.person || [];
  const firstSentence = doc.first_sentence?.[0] || null;

  // If we have a first sentence, use it as the hook
  if (firstSentence && firstSentence.length > 30) {
    const meta = [
      author ? `by ${author}` : null,
      doc.first_publish_year ? `(${doc.first_publish_year})` : null,
    ].filter(Boolean).join(' ');
    return `${title}${meta ? ' ' + meta : ''}: "${firstSentence}"${subjects.length > 0 ? ` Subjects: ${subjects.slice(0, 4).join(', ')}.` : ''}`;
  }

  // Build from structured metadata
  const parts: string[] = [];

  // Opening hook
  let hook = `${title}`;
  if (author) hook += ` by ${author}`;
  if (doc.first_publish_year) hook += ` (${doc.first_publish_year})`;
  parts.push(hook + '.');

  // Place and time context
  if (places.length > 0) {
    parts.push(`Set in ${places.slice(0, 3).join(', ')}.`);
  }
  if (times.length > 0) {
    parts.push(`Time period: ${times.slice(0, 2).join(', ')}.`);
  }
  if (people.length > 0) {
    parts.push(`Features: ${people.slice(0, 3).join(', ')}.`);
  }

  // Subject context — filter for story-rich subjects
  const richSubjects = subjects.filter(s => STORY_SUBJECTS.test(s)).slice(0, 5);
  if (richSubjects.length > 0) {
    parts.push(`Themes: ${richSubjects.join(', ')}.`);
  } else if (subjects.length > 0) {
    parts.push(`Subjects: ${subjects.slice(0, 4).join(', ')}.`);
  }

  const result = parts.join(' ');
  return result.length > 10 ? result : `${title} — a documented story connected to this region.`;
}

function buildOpenLibraryWhyMatches(
  doc: OpenLibraryDoc,
  placeLabels: PlaceLabels,
  query: string
): string {
  const title = doc.title || '';
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const subjects = (doc.subject || []).join(' ').toLowerCase();
  const places = (doc.place || []).join(' ').toLowerCase();
  const titleLower = title.toLowerCase();
  const cityLower = city.toLowerCase();

  if (cityLower && (titleLower.includes(cityLower) || subjects.includes(cityLower) || places.includes(cityLower))) {
    return `"${title}" is directly set in or tied to ${city}${placeLabels.state ? ', ' + placeLabels.state : ''}.`;
  }
  if (placeLabels.state && (subjects.includes(placeLabels.state.toLowerCase()) || places.includes(placeLabels.state.toLowerCase()))) {
    return `"${title}" is connected to ${placeLabels.state} and surfaced in a search for local stories.`;
  }
  return `Discovered in a search for "${query}" — a documented story from this region.`;
}

export async function searchOpenLibrary(queries: string[], placeLabels: PlaceLabels): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const matchedLocation = [city, placeLabels.state].filter(Boolean).join(', ');

  for (const query of queries) {
    try {
      const encoded = encodeURIComponent(query);
      // Request more fields including place, time, person, first_sentence
      const url = `https://openlibrary.org/search.json?q=${encoded}&limit=12&language=eng&fields=key,title,author_name,first_publish_year,subject,cover_i,ia,edition_count,place,time,person,first_sentence`;
      const res = await fetch(url, {
        headers: { 'User-Agent': NOMINATIM_USER_AGENT },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;

      const data = await res.json() as {
        docs?: OpenLibraryDoc[];
      };

      if (!data.docs) continue;

      for (const doc of data.docs) {
        if (!doc.title || !doc.key) continue;

        const externalId = `ol_${doc.key.replace('/works/', '')}`;
        if (seen.has(externalId)) continue;
        seen.add(externalId);

        const title = doc.title;
        const author = doc.author_name?.[0] || null;
        const subjects = doc.subject || [];
        const yearPublished = doc.first_publish_year ? String(doc.first_publish_year) : null;
        const imageUrl = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null;
        const sourceLink = `https://openlibrary.org${doc.key}`;

        const subjectText = subjects.slice(0, 10).join(', ');
        const allText = [title, subjectText, (doc.place || []).join(', '), (doc.time || []).join(', ')].join(' ');
        const category = classifyCategoryFromText(title, allText, subjects);

        const summary = buildOpenLibraryNarrative(doc, placeLabels, query);
        const whyMatches = buildOpenLibraryWhyMatches(doc, placeLabels, query);

        const subjectLower = subjects.join(' ').toLowerCase();
        const placeLower = (doc.place || []).join(' ').toLowerCase();
        const titleLower = title.toLowerCase();
        const cityLower = city.toLowerCase();

        let confidence = 0.28;
        if (imageUrl) confidence += 0.1;
        if (subjects.length > 3) confidence += 0.08;
        if (author) confidence += 0.05;
        if (yearPublished) confidence += 0.05;
        if (doc.place && doc.place.length > 0) confidence += 0.08; // Has place data
        if (doc.first_sentence && doc.first_sentence.length > 0) confidence += 0.08; // Has narrative
        if (cityLower && (titleLower.includes(cityLower) || subjectLower.includes(cityLower) || placeLower.includes(cityLower))) confidence += 0.25;
        else if (placeLabels.state && (subjectLower.includes(placeLabels.state.toLowerCase()) || placeLower.includes(placeLabels.state.toLowerCase()))) confidence += 0.12;
        if ((doc.edition_count || 0) > 5) confidence += 0.08;
        // Bonus for story-rich subjects
        if (STORY_SUBJECTS.test(subjectLower)) confidence += 0.08;

        const popularity = Math.min(Math.round(Math.log1p(doc.edition_count || 1) * 12), 55);

        results.push({
          externalId,
          title,
          author,
          category,
          sourceType: 'book',
          sourceName: 'Open Library',
          placeName: matchedLocation || 'United States',
          matchedLocation,
          localArea: placeLabels.neighborhood || city,
          latitude: placeLabels.latitude,
          longitude: placeLabels.longitude,
          summary,
          whyMatches,
          sourceLink,
          sourceTitle: 'Open Library',
          yearPublished,
          imageUrl,
          popularity,
          confidenceScore: Math.min(confidence, 1.0),
        });
      }
    } catch (err) {
      console.error(`[OpenLibrary] Error for query "${query}":`, err);
    }
  }

  return results;
}
