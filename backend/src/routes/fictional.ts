import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { STATIC_FICTIONAL_PLACES } from "../data/fictionalPlaces";
import type { FictionalPlaceRecord } from "../data/types";

const fictionalRouter = new Hono();

// Same ordering the database query used (`orderBy: { placeName: "asc" }`).
const placesByName: FictionalPlaceRecord[] = [...STATIC_FICTIONAL_PLACES].sort(
  (a, b) => a.placeName.localeCompare(b.placeName)
);

fictionalRouter.post(
  "/search",
  zValidator("json", z.object({ query: z.string().min(1) })),
  (c) => {
    const { query } = c.req.valid("json");
    const normalized = query.toLowerCase().trim();

    type ScoredPlace = { place: FictionalPlaceRecord; score: number };

    const scored: FictionalPlaceRecord[] = placesByName
      .map((place): ScoredPlace => {
        const name = place.placeName.toLowerCase();
        let score = 0;
        if (name === normalized) score = 100;
        else if (name.startsWith(normalized)) score = 70;
        else if (normalized.startsWith(name)) score = 60;
        else if (name.includes(normalized) || normalized.includes(name))
          score = 40;
        else {
          const queryWords = normalized.split(/\s+/);
          const nameWords = name.split(/\s+/);
          const matchCount = queryWords.filter((w: string) =>
            nameWords.some((n: string) => n.includes(w) || w.includes(n))
          ).length;
          if (matchCount > 0) score = matchCount * 20;
        }
        return { place, score };
      })
      .filter((r: ScoredPlace) => r.score > 0)
      .sort((a: ScoredPlace, b: ScoredPlace) => b.score - a.score)
      .slice(0, 8)
      .map((r: ScoredPlace) => r.place);

    if (scored.length === 0) {
      return c.json({
        data: {
          results: placesByName.slice(0, 5),
          query,
          noMatch: true,
        },
      });
    }

    return c.json({ data: { results: scored, query, noMatch: false } });
  }
);

fictionalRouter.get("/random", (c) => {
  if (placesByName.length === 0) return c.json({ data: null });
  const index = Math.floor(Math.random() * placesByName.length);
  return c.json({ data: placesByName[index] ?? null });
});

fictionalRouter.get("/", (c) => {
  return c.json({ data: placesByName });
});

export { fictionalRouter };
