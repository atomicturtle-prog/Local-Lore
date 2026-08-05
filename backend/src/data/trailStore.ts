// Trails assembled from static data, with each item's story inlined so the
// response shape matches what the mobile app already expects.

import { getStory } from "./storyStore";
import { STATIC_TRAILS, STATIC_TRAIL_ITEMS } from "./trails";
import type { TrailItemWithStory, TrailWithItems } from "./types";

function itemsForTrail(trailId: string): TrailItemWithStory[] {
  return STATIC_TRAIL_ITEMS.filter((item) => item.trailId === trailId)
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((item) => {
      const story = getStory(item.storyId);
      return story ? { ...item, story } : null;
    })
    .filter((item): item is TrailItemWithStory => item !== null);
}

export function getTrails(): TrailWithItems[] {
  return STATIC_TRAILS.map((trail) => ({
    ...trail,
    items: itemsForTrail(trail.id),
  }));
}

export function getTrail(id: string): TrailWithItems | undefined {
  const trail = STATIC_TRAILS.find((t) => t.id === id);
  if (!trail) return undefined;
  return { ...trail, items: itemsForTrail(trail.id) };
}
