/**
 * AI Story Generation Service
 *
 * Transforms raw API data into compelling, narrative-driven stories.
 * Every result must be rewritten into a 2–5 sentence narrative.
 * Results that cannot produce a real story are discarded.
 *
 * Performance: batches run in PARALLEL (not sequential) with a hard timeout.
 * Caller should pre-rank and cap items at MAX_ITEMS_TO_PROCESS before calling.
 */
import type { NormalizedItem } from './sources/googleBooks';
import type { PlaceLabels } from './geocoding';

// Optional. Without a key the aggregator still returns its source summaries —
// they just don't get the extra AI narrative polish.
const OPENAI_API_KEY = process.env.OPENAI_API_KEY ?? '';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

const BATCH_SIZE = 10;
const AI_CALL_TIMEOUT_MS = 18000;  // 18s per batch call
const MIN_STORY_SCORE = 6;

export const MAX_ITEMS_TO_PROCESS = 20; // caller caps before passing in

interface AIStoryResult {
  id: string;
  title: string;
  narrative: string;
  whyMatches: string;
  category: string;
  score: number;
}

interface OpenAIResponse {
  stories: AIStoryResult[];
}

const SYSTEM_PROMPT = `You are a story editor for LocalLore — a location-based story discovery app.

Your ONLY job is to transform raw data about places and events into compelling, atmospheric story narratives.

RULES:
- Every story must feel specific, atmospheric, and tied to a real place
- Write 3–5 sentences minimum per story
- Include a clear narrative arc: setup, event/hook, lasting impact
- Use vivid, emotionally engaging language (mystery, intrigue, history, tragedy)
- Stories must reference the specific place or location
- Discard anything that cannot produce a genuine story (score < 6)

CATEGORIES (pick the best fit):
- Fiction
- True Crime
- History
- Folklore
- Memoir
- Local Legends

SCORING (1–10):
- 9–10: Riveting, specific, emotionally compelling story
- 7–8: Good narrative with real substance
- 6: Acceptable — clear story, tied to place
- 1–5: Too vague, too generic, or cannot form a real story → will be discarded

EXAMPLE TRANSFORMATION:
Input: "Griffith Park is a large municipal park in Los Angeles."
Output: "Griffith Park has long been rumored to be haunted by the ghost of its former owner, Griffith J. Griffith, who was said to have cursed the land after serving time for shooting his wife in 1903. Visitors have reported strange apparitions near the old trails and unsettling encounters after dark, particularly around the abandoned zoo and the Greek Theatre. The park's dark history draws thousands of ghost hunters and history enthusiasts each year, all searching for proof of the curse that has shadowed this beloved landmark for over a century."

Respond with ONLY valid JSON in this exact format:
{
  "stories": [
    {
      "id": "the original externalId",
      "title": "Compelling Story Title",
      "narrative": "3–5 sentence compelling narrative...",
      "whyMatches": "One sentence explaining why this story is tied to this specific place.",
      "category": "History",
      "score": 8
    }
  ]
}`;

function buildItemContext(item: NormalizedItem): string {
  const parts: string[] = [
    `ID: ${item.externalId}`,
    `Title: ${item.title}`,
    `Location: ${item.placeName || item.matchedLocation}`,
    `Source Type: ${item.sourceType}`,
  ];
  if (item.author) parts.push(`Author/Person: ${item.author}`);
  if (item.yearPublished) parts.push(`Year: ${item.yearPublished}`);
  if (item.summary) parts.push(`Raw Data: ${item.summary.substring(0, 500)}`);
  if (item.whyMatches && item.whyMatches !== item.summary) {
    parts.push(`Context: ${item.whyMatches.substring(0, 200)}`);
  }
  return parts.join('\n');
}

async function callOpenAI(
  items: NormalizedItem[],
  placeLabels: PlaceLabels
): Promise<AIStoryResult[]> {
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || 'this location';
  const state = placeLabels.state || '';
  const locationContext = [city, state].filter(Boolean).join(', ');

  const itemsContext = items
    .map((item, i) => `--- ITEM ${i + 1} ---\n${buildItemContext(item)}`)
    .join('\n\n');

  const userPrompt = `Location: ${locationContext}

Transform these ${items.length} items into compelling story narratives:

${itemsContext}

Remember: Score < 6 means the story will be discarded. Be selective — only pass items that have genuine story potential.`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_CALL_TIMEOUT_MS);

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.75,
        max_tokens: 3000,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const err = await response.text();
      console.error('[StoryGenerator] OpenAI API error:', response.status, err);
      return [];
    }

    const data = await response.json() as { choices: Array<{ message: { content: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return [];

    const parsed = JSON.parse(content) as OpenAIResponse;
    return parsed.stories || [];
  } catch (err) {
    clearTimeout(timeoutId);
    if ((err as Error)?.name === 'AbortError') {
      console.warn(`[StoryGenerator] Batch timed out after ${AI_CALL_TIMEOUT_MS}ms`);
    } else {
      console.error('[StoryGenerator] Failed to call OpenAI:', err);
    }
    return [];
  }
}

/**
 * Apply AI-generated narratives back to NormalizedItems.
 * Items with score < MIN_STORY_SCORE are discarded.
 *
 * Batches run in PARALLEL for speed. Caller should cap items at MAX_ITEMS_TO_PROCESS.
 */
export async function generateStories(
  items: NormalizedItem[],
  placeLabels: PlaceLabels
): Promise<NormalizedItem[]> {
  if (!items.length) return [];
  if (!OPENAI_API_KEY) {
    // No AI key configured — pass the source-derived summaries straight through
    // so nearby search still works.
    console.warn('[StoryGenerator] No OPENAI_API_KEY, skipping AI narrative pass');
    return items;
  }

  console.log(`[StoryGenerator] Generating narratives for ${items.length} items (parallel batches)...`);

  // Split into batches
  const batches: NormalizedItem[][] = [];
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    batches.push(items.slice(i, i + BATCH_SIZE));
  }

  // Run ALL batches in parallel (not sequential — this is the key perf fix)
  const batchResults = await Promise.allSettled(
    batches.map(batch => callOpenAI(batch, placeLabels))
  );

  const allAIResults: AIStoryResult[] = [];
  for (const result of batchResults) {
    if (result.status === 'fulfilled') {
      allAIResults.push(...result.value);
    }
    // Silently skip failed batches — partial results are fine
  }

  // Build a lookup map from externalId → AI result
  const aiMap = new Map<string, AIStoryResult>();
  for (const r of allAIResults) {
    aiMap.set(r.id, r);
  }

  const enriched: NormalizedItem[] = [];

  for (const item of items) {
    const ai = aiMap.get(item.externalId);

    if (!ai) {
      console.log(`[StoryGenerator] No story generated for: ${item.title}`);
      continue;
    }

    if (ai.score < MIN_STORY_SCORE) {
      console.log(`[StoryGenerator] Score ${ai.score} too low, discarding: ${item.title}`);
      continue;
    }

    if (!ai.narrative || ai.narrative.trim().length < 80) {
      console.log(`[StoryGenerator] Narrative too short, discarding: ${item.title}`);
      continue;
    }

    enriched.push({
      ...item,
      title: ai.title || item.title,
      summary: ai.narrative.trim(),
      whyMatches: ai.whyMatches?.trim() || item.whyMatches,
      category: normalizeCategory(ai.category) || item.category,
      confidenceScore: Math.min(0.5 + (ai.score / 10) * 0.5, 1.0),
    });
  }

  console.log(`[StoryGenerator] Generated ${enriched.length} stories (from ${items.length} inputs, ${allAIResults.length} AI responses)`);
  return enriched;
}

function normalizeCategory(category: string): string {
  const map: Record<string, string> = {
    'fiction': 'fiction',
    'true crime': 'true_crime',
    'true_crime': 'true_crime',
    'history': 'history',
    'folklore': 'folklore',
    'memoir': 'memoir',
    'local legends': 'local_legends',
    'local_legends': 'local_legends',
    'nonfiction': 'nonfiction',
  };
  return map[category?.toLowerCase()] || category?.toLowerCase() || '';
}
