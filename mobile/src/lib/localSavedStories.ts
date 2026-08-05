/**
 * Saved stories, stored on this device only.
 *
 * Local Lore has no accounts and no server-side database, so a saved story is
 * kept in full (not just its id) — that way the Saved screen can render without
 * asking the backend for the story again.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { type Story } from "@/types";

export const SAVED_STORIES_KEY = "localLore.savedStories.v1";

export interface LocalSavedStory {
  /** The story id, also used as this entry's key. */
  id: string;
  /** Kept for compatibility with the previous saved-story shape. */
  storyId: string;
  /** Full story snapshot so the Saved screen works offline. */
  story: Story;
  /** ISO timestamp of when it was saved. */
  createdAt: string;
}

function normalizeStory(story: Story): Story {
  // Store a complete, self-contained snapshot with no undefined holes.
  return {
    id: story.id,
    title: story.title,
    category: story.category,
    sourceType: story.sourceType,
    placeName: story.placeName,
    localArea: story.localArea ?? "",
    latitude: story.latitude,
    longitude: story.longitude,
    summary: story.summary,
    whyMatches: story.whyMatches,
    sourceLink: story.sourceLink ?? null,
    sourceTitle: story.sourceTitle ?? null,
    author: story.author ?? null,
    yearPublished: story.yearPublished ?? null,
    imageUrl: story.imageUrl ?? null,
    popularity: story.popularity ?? 0,
    distance: story.distance,
    sourceName: story.sourceName ?? null,
    matchedLocation: story.matchedLocation ?? null,
    confidenceScore: story.confidenceScore ?? null,
  };
}

export async function getSavedStories(): Promise<LocalSavedStory[]> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_STORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalSavedStory[];
    if (!Array.isArray(parsed)) return [];
    // Newest first, and drop anything malformed.
    return parsed.filter((entry) => !!entry?.story?.id);
  } catch {
    return [];
  }
}

async function writeSavedStories(entries: LocalSavedStory[]): Promise<void> {
  await AsyncStorage.setItem(SAVED_STORIES_KEY, JSON.stringify(entries));
}

export async function isStorySaved(storyId: string): Promise<boolean> {
  const saved = await getSavedStories();
  return saved.some((entry) => entry.storyId === storyId);
}

export async function saveStory(story: Story): Promise<LocalSavedStory[]> {
  const saved = await getSavedStories();
  const withoutStory = saved.filter((entry) => entry.storyId !== story.id);
  const entry: LocalSavedStory = {
    id: story.id,
    storyId: story.id,
    story: normalizeStory(story),
    createdAt: new Date().toISOString(),
  };
  const next = [entry, ...withoutStory];
  await writeSavedStories(next);
  return next;
}

export async function removeSavedStory(
  storyId: string
): Promise<LocalSavedStory[]> {
  const saved = await getSavedStories();
  const next = saved.filter((entry) => entry.storyId !== storyId);
  await writeSavedStories(next);
  return next;
}

/** Saves if missing, removes if present. Returns the new saved state. */
export async function toggleSavedStory(story: Story): Promise<boolean> {
  const saved = await getSavedStories();
  const exists = saved.some((entry) => entry.storyId === story.id);
  if (exists) {
    await removeSavedStory(story.id);
    return false;
  }
  await saveStory(story);
  return true;
}

export async function clearSavedStories(): Promise<void> {
  await AsyncStorage.removeItem(SAVED_STORIES_KEY);
}
