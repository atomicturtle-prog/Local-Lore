// In-memory story store.
//
// Seeded with the app's bundled static editorial content, then topped up at
// runtime with stories discovered by the live-source aggregator. There is no
// database: everything the aggregator finds lives in this process only and is
// lost on restart, which is fine — the static content is always present and a
// fresh search simply re-fetches from the live public sources.

import { STATIC_STORIES } from "./stories";
import type { StoryRecord } from "./types";

/** Aggregator-derived stories are capped so a long-lived process can't grow without bound. */
const MAX_RUNTIME_STORIES = 5000;

const staticById = new Map<string, StoryRecord>(
  STATIC_STORIES.map((s) => [s.id, s])
);

/** Stories discovered at runtime, keyed by id, in insertion order. */
const runtimeById = new Map<string, StoryRecord>();

/** externalId -> story id, so repeat searches reuse the same story id. */
const idByExternalId = new Map<string, string>();
for (const story of STATIC_STORIES) {
  if (story.externalId) idByExternalId.set(story.externalId, story.id);
}

function slugifyExternalId(externalId: string): string {
  const slug = externalId
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "story";
}

function evictIfNeeded(): void {
  while (runtimeById.size > MAX_RUNTIME_STORIES) {
    const oldest = runtimeById.keys().next();
    if (oldest.done) return;
    const evicted = runtimeById.get(oldest.value);
    runtimeById.delete(oldest.value);
    if (evicted?.externalId && idByExternalId.get(evicted.externalId) === oldest.value) {
      idByExternalId.delete(evicted.externalId);
    }
  }
}

export interface StoryInput {
  externalId: string;
  title: string;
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
  author: string | null;
  yearPublished: string | null;
  imageUrl: string | null;
  popularity: number;
  confidenceScore: number;
}

export function getStory(id: string): StoryRecord | undefined {
  return staticById.get(id) ?? runtimeById.get(id);
}

export function getStories(ids: string[]): StoryRecord[] {
  return ids
    .map((id) => getStory(id))
    .filter((s): s is StoryRecord => s !== undefined);
}

/** Every story currently known: bundled content plus anything found at runtime. */
export function getAllStories(): StoryRecord[] {
  return [...staticById.values(), ...runtimeById.values()];
}

/**
 * Insert or refresh aggregator results and return their story ids, in order.
 * Static (bundled) stories are never overwritten — their editorial copy wins.
 */
export function upsertStories(items: StoryInput[]): string[] {
  const ids: string[] = [];

  for (const item of items) {
    const existingId = item.externalId
      ? idByExternalId.get(item.externalId)
      : undefined;

    if (existingId && staticById.has(existingId)) {
      // Bundled editorial content — keep as-is.
      ids.push(existingId);
      continue;
    }

    const id = existingId ?? `live-${slugifyExternalId(item.externalId)}`;
    const record: StoryRecord = {
      id,
      title: item.title,
      category: item.category,
      sourceType: item.sourceType,
      sourceName: item.sourceName,
      matchedLocation: item.matchedLocation,
      confidenceScore: item.confidenceScore,
      placeName: item.placeName,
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
      createdAt:
        runtimeById.get(id)?.createdAt ?? new Date().toISOString(),
    };

    // Re-insert so the most recently seen story is treated as newest for eviction.
    runtimeById.delete(id);
    runtimeById.set(id, record);
    if (item.externalId) idByExternalId.set(item.externalId, id);
    ids.push(id);
  }

  evictIfNeeded();
  return ids;
}
