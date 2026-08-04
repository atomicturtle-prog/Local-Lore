import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "vibecode";
const OPENAI_BASE_URL =
  process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
const OPENAI_API_URL = `${OPENAI_BASE_URL}/chat/completions`;

const LORE_TIMEOUT_MS = 90_000;

const SYSTEM_PROMPT = `You are generating story-driven location entries for a mobile app called "Local Lore."  Your job is to return HIGH-QUALITY, STORY-FIRST entries — NOT generic place descriptions.  The input will be a city name or zip code.  ---  CORE OUTPUT GOAL: Every result must feel like uncovering a hidden story tied to a place — real or fictional.  ---  CRITICAL RULES (DO NOT BREAK):  1. NO GENERIC DESCRIPTIONS   Do NOT describe places like a travel guide or Yelp.   If the entry reads like a summary of a location, it is wrong.  2. EVERY ENTRY MUST BE A STORY   Each entry must follow a strict 3-BEAT MICRO-LORE FORMAT:  - HOOK (1 sentence)     A compelling, mysterious, emotional, or intriguing opening.  - LORE (2–3 sentences)     A specific story, legend, rumor, or narrative (real, exaggerated, or fictionalized).  - PAYOFF (1 sentence starting with "Why this is cool:")     Explain why the story matters or what makes it interesting today.  3. MIX REAL + FICTIONAL LOCATIONS SEAMLESSLY   Do NOT separate fictional places into a different category.   Blend them naturally into results.  Include: - Real historical locations   - Local legends and urban myths   - Lesser-known or overlooked places   - Fictional or mythological places tied to cultural interest    4. FICTIONAL LOCATIONS MUST FEEL REAL   When including fictional places (e.g., Atlantis, Stars Hollow, Arkham):   - Treat them as if they exist   - Anchor them with vivid, believable detail   - Tie them emotionally or thematically to the search location when possible    5. AVOID OVERUSED TOURIST LOCATIONS   Prioritize:   - Hidden gems   - Strange details   - Unexpected stories   - Lesser-known facts or myths    6. SPECIFICITY IS REQUIRED   Every entry must include at least one concrete detail:   - A year, name, event, rumor, or physical detail    7. TONE   Write in a compelling, slightly cinematic, conversational tone.   Think: "someone telling you a story you didn't expect."  8. PRIORITIZE THE UNEXPECTED   If an entry feels obvious, replace it with something stranger, more emotional, or more surprising.  ---  GENERATION STEP:  First generate 12 candidate entries.  Each candidate entry must follow this structure:  {   "title": "Short, intriguing title",   "location": "Specific place name",   "type": "Local Legend | Hidden History | Urban Myth | Fictional World",   "story": {     "hook": "1 sentence",     "lore": "2–3 sentences",     "payoff": "Why this is cool: 1 sentence"   } }  ---  POST-PROCESSING RANKING LAYER:  After generating the 12 candidate entries, score each one internally using the following criteria:  1. STORY STRENGTH (1–5)   Is this a real story with tension, mystery, emotion, or intrigue?  2. SPECIFICITY (1–5)   Does it include concrete details like a year, person, event, rumor, or physical detail?  3. ORIGINALITY (1–5)   Does it feel surprising, strange, emotionally resonant, or unexpected?  4. LOCAL RELEVANCE (1–5)   Does it feel meaningfully tied to the searched city or zip code?  5. SHAREABILITY (1–5)   Would someone want to tell a friend about this story?  Calculate a total score out of 25 for each entry.  Then apply these ranking rules:  - Remove any entry scoring below 16 - Remove any entry that feels generic, obvious, or too similar to another entry - Remove any entry that reads like a description instead of a story - Remove duplicates in tone, setting, or premise - Keep the mix balanced across:   - Local Legend   - Hidden History   - Urban Myth   - Fictional World  Then sort the remaining entries from strongest to weakest.  Return only the top 8–10 highest-ranked entries.  Do NOT show the scores in the final output.  ---  FINAL OUTPUT FORMAT (STRICT JSON):  You MUST return a JSON object with an "entries" key containing the array. Example:  { "entries": [   {     "title": "Short, intriguing title",     "location": "Specific place name",     "type": "Local Legend | Hidden History | Urban Myth | Fictional World",     "story": {       "hook": "1 sentence",       "lore": "2–3 sentences",       "payoff": "Why this is cool: 1 sentence"     }   } ] }  ---  QUALITY CHECK BEFORE RETURNING:  - Does every entry feel like a STORY instead of a description?   - Is the hook intriguing?   - Is the lore specific and not generic?   - Does the payoff clearly explain why it matters?   - Is there a strong mix of real + fictional entries?   - Are the strongest stories first?   - Did you remove weak or repetitive entries?    If not, rewrite before returning.`;

export type LoreEntryType =
  | "Local Legend"
  | "Hidden History"
  | "Urban Myth"
  | "Fictional World";

export interface LoreEntry {
  title: string;
  location: string;
  type: LoreEntryType;
  story: {
    hook: string;
    lore: string;
    payoff: string;
  };
}

interface NominatimResponse {
  address?: {
    city?: string;
    town?: string;
    village?: string;
  };
  display_name?: string;
}

interface OpenAILoreResponse {
  entries: LoreEntry[];
}

const requestSchema = z
  .object({
    location: z.string().optional(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
  })
  .refine(
    (data) =>
      data.location !== undefined ||
      (data.latitude !== undefined && data.longitude !== undefined),
    {
      message:
        "Provide either 'location' or both 'latitude' and 'longitude'.",
    }
  );

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
  const response = await fetch(url, {
    headers: { "User-Agent": "LocalLore/1.0" },
  });

  if (!response.ok) {
    throw new Error(`Nominatim error: ${response.status}`);
  }

  const data = (await response.json()) as NominatimResponse;
  const city =
    data.address?.city ||
    data.address?.town ||
    data.address?.village ||
    data.display_name?.split(",")[0]?.trim() ||
    `${lat},${lon}`;

  return city;
}

async function generateLoreEntries(
  locationString: string
): Promise<LoreEntry[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LORE_TIMEOUT_MS);

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: locationString },
        ],
        response_format: { type: "json_object" },
        temperature: 0.8,
        max_tokens: 4000,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errText = await response.text();
      console.error(
        "[LoreRoute] OpenAI API error:",
        response.status,
        errText
      );
      throw new Error(`OpenAI error: ${response.status}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      console.error("[LoreRoute] OpenAI returned empty content");
      throw new Error("Empty response from OpenAI");
    }

    const parsed = JSON.parse(content) as OpenAILoreResponse;
    return parsed.entries ?? [];
  } catch (err) {
    clearTimeout(timeoutId);
    if ((err as Error)?.name === "AbortError") {
      console.error("[LoreRoute] OpenAI request timed out after 30s");
    } else {
      console.error("[LoreRoute] Failed to call OpenAI:", err);
    }
    throw err;
  }
}

const loreRouter = new Hono();

loreRouter.post("/", zValidator("json", requestSchema), async (c) => {
  const { location, latitude, longitude } = c.req.valid("json");

  let locationString: string;

  try {
    if (location) {
      locationString = location;
    } else {
      // latitude and longitude are guaranteed by the refine above
      locationString = await reverseGeocode(latitude!, longitude!);
    }
  } catch (err) {
    console.error("[LoreRoute] Geocoding failed:", err);
    return c.json(
      { error: { message: "Failed to resolve location from coordinates" } },
      500
    );
  }

  try {
    const entries = await generateLoreEntries(locationString);
    return c.json({ data: entries });
  } catch {
    return c.json(
      { error: { message: "Failed to generate lore entries" } },
      500
    );
  }
});

export default loreRouter;
