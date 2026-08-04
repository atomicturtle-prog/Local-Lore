import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { prisma } from "../prisma";
import type { FictionalPlaceResult } from "@prisma/client";

const fictionalRouter = new Hono();

type FictionalPlaceResultParsed = Omit<FictionalPlaceResult, "similarPlaces" | "tags"> & {
  similarPlaces: string[];
  tags: string[];
};

function parseSimilarPlaces(place: FictionalPlaceResult): FictionalPlaceResultParsed {
  return {
    ...place,
    similarPlaces: JSON.parse(place.similarPlaces) as string[],
    tags: JSON.parse(place.tags) as string[],
  };
}

fictionalRouter.post(
  "/search",
  zValidator("json", z.object({ query: z.string().min(1) })),
  async (c) => {
    const { query } = c.req.valid("json");
    const normalized = query.toLowerCase().trim();

    const all = await prisma.fictionalPlaceResult.findMany({
      orderBy: { placeName: "asc" },
    });

    type ScoredPlace = { place: FictionalPlaceResult; score: number };

    const scored: FictionalPlaceResultParsed[] = (
      all
        .map((place: FictionalPlaceResult): ScoredPlace => {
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
        .map((r: ScoredPlace) => parseSimilarPlaces(r.place))
    );

    if (scored.length === 0) {
      const suggestions = await prisma.fictionalPlaceResult.findMany({
        take: 5,
        orderBy: { placeName: "asc" },
      });
      return c.json({
        data: {
          results: suggestions.map((p: FictionalPlaceResult) => parseSimilarPlaces(p)),
          query,
          noMatch: true,
        },
      });
    }

    return c.json({ data: { results: scored, query, noMatch: false } });
  }
);

fictionalRouter.get("/random", async (c) => {
  const count = await prisma.fictionalPlaceResult.count();
  if (count === 0) return c.json({ data: null });
  const skip = Math.floor(Math.random() * count);
  const places = await prisma.fictionalPlaceResult.findMany({ skip, take: 1 });
  const place = places[0];
  return c.json({ data: place ? parseSimilarPlaces(place) : null });
});

fictionalRouter.get("/", async (c) => {
  const places = await prisma.fictionalPlaceResult.findMany({
    orderBy: { placeName: "asc" },
  });
  return c.json({
    data: places.map((p: FictionalPlaceResult) => parseSimilarPlaces(p)),
  });
});

export { fictionalRouter };
