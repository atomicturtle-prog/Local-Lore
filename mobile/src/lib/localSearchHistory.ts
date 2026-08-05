/**
 * Search history, stored on this device only.
 *
 * Nothing is sent to the server — the backend never records what was searched.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { type SearchHistory } from "@/types";

export const SEARCH_HISTORY_KEY = "localLore.searchHistory.v1";

/** Only the most recent searches are kept. */
export const MAX_SEARCH_HISTORY = 25;

export interface NewSearchHistoryItem {
  query: string;
  latitude: number;
  longitude: number;
  radius?: number;
  category: string;
  resultCount: number;
}

export async function getSearchHistory(): Promise<SearchHistory[]> {
  try {
    const raw = await AsyncStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SearchHistory[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => !!item?.id && !!item?.createdAt);
  } catch {
    return [];
  }
}

async function writeSearchHistory(items: SearchHistory[]): Promise<void> {
  await AsyncStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(items));
}

function makeId(): string {
  return `search-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function addSearchHistoryItem(
  search: NewSearchHistoryItem
): Promise<SearchHistory[]> {
  const history = await getSearchHistory();

  const item: SearchHistory = {
    id: makeId(),
    query: search.query,
    latitude: search.latitude,
    longitude: search.longitude,
    radius: search.radius,
    category: search.category,
    resultCount: search.resultCount,
    createdAt: new Date().toISOString(),
  };

  // Collapse an immediately-repeated search on the same place + category.
  const deduped = history.filter(
    (existing) =>
      !(
        existing.query === item.query &&
        existing.category === item.category &&
        Math.abs(existing.latitude - item.latitude) < 0.0001 &&
        Math.abs(existing.longitude - item.longitude) < 0.0001
      )
  );

  const next = [item, ...deduped].slice(0, MAX_SEARCH_HISTORY);
  await writeSearchHistory(next);
  return next;
}

export async function removeSearchHistoryItem(
  id: string
): Promise<SearchHistory[]> {
  const history = await getSearchHistory();
  const next = history.filter((item) => item.id !== id);
  await writeSearchHistory(next);
  return next;
}

export async function clearSearchHistory(): Promise<void> {
  await AsyncStorage.removeItem(SEARCH_HISTORY_KEY);
}
