import type { PlaceLabels } from '../geocoding';
import { classifyCategoryFromText } from './categoryUtils';
import { NOMINATIM_USER_AGENT } from '../userAgent';

export interface NormalizedItem {
  externalId: string;
  title: string;
  author: string | null;
  category: string;
  sourceType: string;
  sourceName: string;
  placeName: string;
  matchedLocation: string;
  localArea: string;
  latitude: number;
  longitude: number;
  summary: string;
  whyMatches: string;
  sourceLink: string | null;
  sourceTitle: string | null;
  yearPublished: string | null;
  imageUrl: string | null;
  popularity: number;
  confidenceScore: number;
}

function generateWhyMatches(title: string, description: string, placeLabels: PlaceLabels, queryTerm: string): string {
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const desc = description.toLowerCase();
  const cityLower = city.toLowerCase();
  const stateLower = (placeLabels.state || '').toLowerCase();

  if (cityLower && desc.includes(cityLower)) {
    return `"${title}" is set in or strongly associated with ${city}${placeLabels.state ? ', ' + placeLabels.state : ''}.`;
  }
  if (stateLower && desc.includes(stateLower)) {
    return `"${title}" is connected to ${placeLabels.state} and was discovered in a search for local stories.`;
  }
  return `A compelling story discovered in a search for ${queryTerm} near ${city || placeLabels.displayName}.`;
}

export async function searchGoogleBooks(queries: string[], placeLabels: PlaceLabels): Promise<NormalizedItem[]> {
  const results: NormalizedItem[] = [];
  const seen = new Set<string>();

  for (const query of queries) {
    try {
      const encoded = encodeURIComponent(query);
      const url = `https://www.googleapis.com/books/v1/volumes?q=${encoded}&maxResults=10&langRestrict=en&printType=books`;
      const res = await fetch(url, {
        headers: { 'User-Agent': NOMINATIM_USER_AGENT }
      });
      if (!res.ok) continue;

      const data = await res.json() as {
        items?: Array<{
          id: string;
          volumeInfo: {
            title?: string;
            authors?: string[];
            description?: string;
            categories?: string[];
            publishedDate?: string;
            imageLinks?: { thumbnail?: string; smallThumbnail?: string };
            infoLink?: string;
            averageRating?: number;
            ratingsCount?: number;
          };
        }>;
      };

      if (!data.items) continue;

      for (const item of data.items) {
        const vi = item.volumeInfo;
        if (!vi.title) continue;

        const externalId = `gb_${item.id}`;
        if (seen.has(externalId)) continue;
        seen.add(externalId);

        const title = vi.title;
        const author = vi.authors?.[0] || null;
        const description = vi.description || '';
        const categories = vi.categories || [];
        const yearPublished = vi.publishedDate ? vi.publishedDate.substring(0, 4) : null;
        const imageUrl = vi.imageLinks?.thumbnail?.replace('http://', 'https://') ||
          vi.imageLinks?.smallThumbnail?.replace('http://', 'https://') || null;
        const sourceLink = vi.infoLink || null;

        // Skip very short descriptions (likely poor quality)
        if (description.length < 20 && !imageUrl) continue;

        const category = classifyCategoryFromText(title, description, categories);
        const summary = description.length > 300 ? description.substring(0, 297) + '...' : description || `${title} — a story connected to this area.`;
        const whyMatches = generateWhyMatches(title, description, placeLabels, query);

        const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
        const matchedLocation = [city, placeLabels.state].filter(Boolean).join(', ');

        // Confidence score
        let confidence = 0.3;
        if (description.length > 100) confidence += 0.1;
        if (imageUrl) confidence += 0.1;
        if (sourceLink) confidence += 0.1;
        if (author) confidence += 0.05;
        if (yearPublished) confidence += 0.05;
        const descLower = description.toLowerCase();
        const cityLower = city.toLowerCase();
        if (cityLower && descLower.includes(cityLower)) confidence += 0.25;
        else if (placeLabels.state && descLower.includes(placeLabels.state.toLowerCase())) confidence += 0.1;

        const popularity = Math.round((vi.averageRating || 0) * 10 + Math.log1p(vi.ratingsCount || 0) * 5);

        results.push({
          externalId,
          title,
          author,
          category,
          sourceType: 'book',
          sourceName: 'Google Books',
          placeName: matchedLocation || 'United States',
          matchedLocation,
          localArea: placeLabels.neighborhood || city,
          latitude: placeLabels.latitude,
          longitude: placeLabels.longitude,
          summary,
          whyMatches,
          sourceLink,
          sourceTitle: 'Google Books',
          yearPublished,
          imageUrl,
          popularity,
          confidenceScore: Math.min(confidence, 1.0),
        });
      }
    } catch (err) {
      console.error(`[GoogleBooks] Error for query "${query}":`, err);
    }
  }

  return results;
}
