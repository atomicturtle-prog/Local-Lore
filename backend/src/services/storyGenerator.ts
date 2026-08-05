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

const STORY_SIGNAL_PATTERNS = /\b(murder|killed|death|dead|disappear|vanish|missing|haunt|ghost|curse|legend|folklore|myth|mystery|crime|trial|convict|execution|hanged|massacre|riot|scandal|cult|shipwreck|fire|flood|disaster|buried|cemetery|graveyard|abandon|secret|treasure|notorious|infamous|unsolved|paranormal|supernatural|witch|monster|uprising|battle|assassinat|kidnap|robbery|outlaw|serial killer)\b/i;
const GENERIC_SOURCE_PATTERNS = /\b(historical newspaper coverage|preserved in the .* archive|offering a primary source window|a story connected to this area|discovered in a search for|guide to|directory of|bibliography|catalog|collection of records)\b/i;
const DATE_PATTERN = /\b(1[6-9]\d{2}|20\d{2})\b/;
const PERSON_PATTERN = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}\b/;

function cleanSourceText(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function sourceQualityScore(item: NormalizedItem, placeLabels: PlaceLabels): number {
  const text = `${item.title} ${item.summary} ${item.whyMatches}`;
  const lower = text.toLowerCase();
  const city = (placeLabels.city || '').toLowerCase();
  const state = (placeLabels.state || '').toLowerCase();

  const sourceBase: Record<string, number> = {
    'Wikipedia': 4.0,
    'Chronicling America': 3.6,
    'Library of Congress': 3.5,
    'DBpedia': 3.0,
    'Google Books': 2.2,
    'Open Library': 2.0,
  };

  let score = sourceBase[item.sourceName] ?? 2.0;
  if (STORY_SIGNAL_PATTERNS.test(text)) score += 3.0;
  if (DATE_PATTERN.test(text)) score += 1.0;
  if (PERSON_PATTERN.test(text)) score += 0.8;
  if (item.summary.length >= 180) score += 1.0;
  if (item.summary.length >= 320) score += 0.5;
  if (item.imageUrl) score += 0.4;
  if (city && lower.includes(city)) score += 1.5;
  else if (state && lower.includes(state)) score += 0.6;
  if (GENERIC_SOURCE_PATTERNS.test(text)) score -= 3.0;
  if (item.summary.length < 90) score -= 1.5;
  if (item.sourceType === 'book' && city && !lower.includes(city)) score -= 1.3;
  return score;
}

function selectNarrativeSentences(text: string, maxLength = 520): string {
  const cleaned = cleanSourceText(text);
  if (cleaned.length <= maxLength) return cleaned;

  const sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
  const scored = sentences.map((sentence, index) => ({
    sentence: sentence.trim(),
    index,
    score:
      (STORY_SIGNAL_PATTERNS.test(sentence) ? 4 : 0) +
      (DATE_PATTERN.test(sentence) ? 2 : 0) +
      (PERSON_PATTERN.test(sentence) ? 1 : 0),
  }));

  const best = scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 4)
    .sort((a, b) => a.index - b.index)
    .map(x => x.sentence)
    .join(' ')
    .trim();

  const selected = best || cleaned;
  return selected.length > maxLength ? `${selected.slice(0, maxLength - 3).trim()}...` : selected;
}

function curateWithoutAI(items: NormalizedItem[], placeLabels: PlaceLabels): NormalizedItem[] {
  const curated = items
    .map(item => {
      const summary = selectNarrativeSentences(item.summary);
      return {
        item: {
          ...item,
          summary,
          confidenceScore: Math.min(1, item.confidenceScore + (STORY_SIGNAL_PATTERNS.test(`${item.title} ${summary}`) ? 0.12 : 0)),
        },
        score: sourceQualityScore({ ...item, summary }, placeLabels),
      };
    })
    .filter(({ item, score }) => score >= 3.2 && item.summary.length >= 80)
    .sort((a, b) => b.score - a.score);

  const perSource = new Map<string, number>();
  const diverse: NormalizedItem[] = [];
  for (const { item } of curated) {
    const used = perSource.get(item.sourceName) ?? 0;
    if (used >= 5) continue;
    perSource.set(item.sourceName, used + 1);
    diverse.push(item);
    if (diverse.length >= MAX_ITEMS_TO_PROCESS) break;
  }

  // Avoid an empty screen in sparse areas: fall back to the strongest raw items.
  return diverse.length >= 5 ? diverse : items.slice(0, MAX_ITEMS_TO_PROCESS).map(item => ({
    ...item,
    summary: selectNarrativeSentences(item.summary),
  }));
}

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
    // No AI key configured — use a deterministic editorial pass that favors
    // specific, story-rich source material and filters generic catalog results.
    console.warn('[StoryGenerator] No OPENAI_API_KEY, using local editorial curation');
    return curateWithoutAI(items, placeLabels);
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
