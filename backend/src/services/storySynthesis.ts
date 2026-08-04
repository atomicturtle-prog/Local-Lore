/**
 * Story Synthesis Layer
 *
 * Transforms raw metadata from multiple sources into compelling,
 * narrative-driven story summaries. Each story should feel like
 * "A real story tied to this place" — not just a location with metadata.
 */
import type { NormalizedItem } from './sources/googleBooks';
import type { PlaceLabels } from './geocoding';

// Minimum length for a summary to be considered story-worthy
const MIN_SUMMARY_LENGTH = 100;

// Minimum confidence for a story to pass quality gate
const MIN_CONFIDENCE = 0.35;

// Story-rich language patterns
const NARRATIVE_MARKERS = /\b(murdered|haunted|legend|ghost|founded|destroyed|burned|built|discovered|notorious|famous|tragedy|battle|massacre|crime|fled|escaped|buried|cursed|forbidden|mystery|supernatural|century|historic|pioneer|immigrant|outlawed|executed|hanged|imprisoned|celebrated|triumph|revolt|uprising|conspiracy|secret|hidden|lost|vanished|disappeared|exile|refuge|ritual|ceremony|sacrifice|worship|prophecy)\b/gi;

// Patterns that indicate the text is ONLY book/archive metadata with no story content
const BOOK_METADATA_ONLY = /^([\w\s,'":.-]+by [\w\s]+(,\s*\d{4})?\.\s*)?(subjects?:|topics? include:)/i;

// Patterns that are boilerplate LOC/CA placeholder text — zero narrative value
const LOC_BOILERPLATE = /^discovered in a (library of congress|loc|chronicling america)/i;

// Patterns that indicate a "primary source" stub with no actual story
const PRIMARY_SOURCE_STUB = /^a primary (historical )?(?:source|document) (from|preserved in|available at)/i;

// Patterns for pure subject/topic lists (the entire summary is just listing topics)
const PURE_SUBJECT_LIST = /^(subjects?:|topics? include:|topics?:)\s*[\w\s,]+\.?$/i;

// Boilerplate phrases that add no narrative information
const BOILERPLATE_PHRASES = [
  /^a primary historical source from the library of congress\.?$/i,
  /^a primary source from .{0,60}\.?$/i,
  /^discovered in a .{0,80}\.?$/i,
  /^topics include:\s*/i,
  /^subjects include:\s*/i,
];

/**
 * Score a text passage for narrative richness (0-1).
 * Returns 0 immediately for known boilerplate patterns.
 */
function narrativeRichnessScore(text: string): number {
  if (!text || text.length < 30) return 0;

  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // Hard-zero: LOC placeholder boilerplate
  if (LOC_BOILERPLATE.test(trimmed)) return 0;

  // Hard-zero: pure subject/topic list
  if (PURE_SUBJECT_LIST.test(trimmed)) return 0;

  // Hard-zero: primary source stub without story
  if (PRIMARY_SOURCE_STUB.test(trimmed)) return 0;

  // Hard-zero: any of the known boilerplate one-liners
  for (const pattern of BOILERPLATE_PHRASES) {
    if (pattern.test(trimmed)) return 0;
  }

  let score = 0;

  // Heavy penalty: book metadata-only pattern (title/author/year + subjects with no narrative)
  if (BOOK_METADATA_ONLY.test(trimmed)) score -= 0.5;

  // Heavy penalty: "Discovered in a ..." anywhere in text (not just start)
  if (/discovered in a (library of congress|loc|chronicling america)/i.test(lower)) score -= 0.4;

  // Heavy penalty: summary that is mostly a subject list even if longer
  const subjectListFraction = (trimmed.match(/\b(topics?|subjects?|categories?)\s*(?:include)?:/gi) || []).length;
  if (subjectListFraction > 0) score -= 0.3 * subjectListFraction;

  // Presence of narrative markers
  const markers = trimmed.match(NARRATIVE_MARKERS) || [];
  score += Math.min(markers.length * 0.08, 0.4);

  // Contains specific dates/years (historical specificity)
  const years = trimmed.match(/\b(1[5-9]\d\d|20[0-2]\d)\b/g) || [];
  score += Math.min(years.length * 0.06, 0.25);

  // Named individuals (First Last pattern) — suggests a real story with people
  const names = trimmed.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g) || [];
  score += Math.min(names.length * 0.04, 0.2);

  // Direct quotes suggest primary source richness
  const quotes = trimmed.match(/"[^"]{10,}"/g) || [];
  score += Math.min(quotes.length * 0.1, 0.2);

  // Specific place references (street/building-level detail)
  const specificPlace = /\b(street|avenue|boulevard|road|lane|alley|river|lake|mountain|hill|valley|bay|harbor|fort|church|cathedral|cemetery|bridge|mansion|hotel|prison|jail|courthouse|square|park|district|neighborhood|county|township)\b/i;
  if (specificPlace.test(lower)) score += 0.1;

  // Verb-driven narrative sentences (events actually happened)
  const eventVerbs = /\b(was (killed|murdered|arrested|founded|built|burned|destroyed|born|executed)|were (killed|arrested|found|buried|hanged)|had been|took place|occurred|resulted in|led to|culminated|witnessed|reported|declared|sentenced|convicted|acquitted|escaped|fled|vanished|disappeared)\b/i;
  if (eventVerbs.test(lower)) score += 0.15;

  // Length bonus — but only after passing the hard-zero checks above
  if (trimmed.length > 200) score += 0.08;
  if (trimmed.length > 400) score += 0.08;

  // Penalize generic metadata terms
  const metaTerms = /first published|edition count|available at|catalog|isbn|pages:|format:/i;
  if (metaTerms.test(lower)) score -= 0.25;

  return Math.max(0, Math.min(score, 1));
}

/**
 * Extract the most compelling narrative excerpt from a longer text
 */
function extractBestExcerpt(text: string, maxLength = 380): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;

  // Split into sentences
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

  // Find window of 3-5 sentences with most narrative markers
  let bestScore = -1;
  let bestStart = 0;
  const windowSize = 4;

  for (let i = 0; i < sentences.length - 1; i++) {
    const window = sentences.slice(i, i + windowSize).join(' ');
    const score = narrativeRichnessScore(window);
    if (score > bestScore) {
      bestScore = score;
      bestStart = i;
    }
  }

  const excerpt = sentences.slice(bestStart, bestStart + windowSize).join(' ').trim();
  return excerpt.length > maxLength ? excerpt.substring(0, maxLength - 3) + '...' : excerpt;
}

/**
 * Generate a narrative-focused summary from multiple text sources
 */
function synthesizeSummary(
  primary: string,
  secondary: string,
  title: string,
  category: string,
  placeLabels: PlaceLabels
): string {
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';

  // Prefer the most narrative-rich source
  const primaryScore = narrativeRichnessScore(primary);
  const secondaryScore = narrativeRichnessScore(secondary);

  let base = primaryScore >= secondaryScore ? primary : secondary;

  // If both are weak, try to construct something meaningful
  if (Math.max(primaryScore, secondaryScore) < 0.1 && city) {
    // Build from title + category frame
    const frame = getCategoryFrame(category, title, city);
    base = frame || primary || secondary;
  }

  return extractBestExcerpt(base, 380);
}

/**
 * Category-specific narrative framing for sparse results
 */
function getCategoryFrame(category: string, title: string, city: string): string {
  const frames: Record<string, (t: string, c: string) => string> = {
    folklore: (t, c) => `${t} is a piece of local folklore connected to the ${c} area, passed down through generations of residents who kept alive the memory of strange and unexplained events.`,
    true_crime: (t, c) => `${t} is a documented criminal case that unfolded in ${c}, leaving a lasting mark on the community and becoming part of the area's darker history.`,
    history: (t, c) => `${t} represents a significant chapter in the history of ${c}, reflecting the broader social, cultural, and political forces that shaped the region.`,
    local_legends: (t, c) => `${t} is a local legend tied to ${c}, a story that has survived in community memory long after the events that inspired it.`,
    memoir: (t, c) => `${t} is a personal account of life in or around ${c}, offering an intimate window into the human experience of a particular time and place.`,
  };

  const frameFn = frames[category];
  return frameFn ? frameFn(title, city) : '';
}

/**
 * Generate a compelling "why it matches" explanation
 */
function synthesizeWhyMatches(
  item: NormalizedItem,
  placeLabels: PlaceLabels
): string {
  const city = placeLabels.city || placeLabels.displayName.split(',')[0]?.trim() || '';
  const summary = item.summary.toLowerCase();
  const title = item.title;

  // Extract a specific claim from the summary
  const sentences = item.summary.match(/[^.!?]+[.!?]+/g) || [];
  const specificSentence = sentences.find(s => {
    const sl = s.toLowerCase();
    return sl.includes(city.toLowerCase()) ||
      NARRATIVE_MARKERS.test(s) ||
      /\b\d{4}\b/.test(s);
  });

  const specific = specificSentence?.trim() || '';

  // Build a compelling hook
  let hook = '';
  if (item.sourceType === 'newspaper') {
    hook = `Contemporary newspaper coverage`;
  } else if (item.sourceType === 'archive') {
    hook = `Archived historical record`;
  } else if (item.sourceType === 'place') {
    hook = `A place with documented history`;
  } else if (item.sourceType === 'book') {
    hook = `A written account`;
  } else {
    hook = `A documented story`;
  }

  if (city && summary.includes(city.toLowerCase())) {
    hook += ` directly tied to ${city}`;
  } else if (city) {
    hook += ` from the ${city} region`;
  }

  return `${hook}. ${specific}`.trim().replace(/\.\.$/, '.');
}

/**
 * Returns true if the summary contains at least one positive narrative signal:
 * a dated event, a named person in an event, a direct quote, a specific
 * place + event combination, or a proper verb-driven narrative sentence.
 */
function hasPositiveNarrativeSignal(summary: string): boolean {
  const lower = summary.toLowerCase();

  // A year reference paired with an event verb nearby (within the same sentence)
  const sentences = summary.match(/[^.!?]+[.!?]+/g) || [summary];
  for (const sentence of sentences) {
    const sl = sentence.toLowerCase();

    // Dated event: year + event verb in the same sentence
    if (/\b(1[5-9]\d\d|20[0-2]\d)\b/.test(sentence) &&
        /\b(was|were|had|occurred|took place|resulted|led|founded|built|burned|destroyed|killed|murdered|arrested|sentenced|convicted|escaped|fled|vanished|declared|witnessed)\b/i.test(sentence)) {
      return true;
    }

    // Named person (First Last) + event verb
    if (/\b[A-Z][a-z]+ [A-Z][a-z]+\b/.test(sentence) &&
        /\b(was|were|had|killed|murdered|founded|built|arrested|sentenced|convicted|escaped|fled|declared|wrote|said|claimed|reported|discovered)\b/i.test(sentence)) {
      return true;
    }

    // Direct quote (at least 10 chars inside quotes)
    if (/"[^"]{10,}"/.test(sentence)) {
      return true;
    }

    // Specific place (street/building level) + event verb
    const hasSpecificPlace = /\b(street|avenue|boulevard|road|lane|alley|fort|church|cathedral|cemetery|bridge|mansion|hotel|prison|jail|courthouse|square|district|neighborhood)\b/i.test(sl);
    const hasEventVerb = /\b(was|were|occurred|took place|stood|burned|demolished|haunted|built|founded|discovered)\b/i.test(sl);
    if (hasSpecificPlace && hasEventVerb) {
      return true;
    }
  }

  // Fallback: a strong cluster of narrative markers in a longer text
  const markers = summary.match(NARRATIVE_MARKERS) || [];
  if (markers.length >= 3 && summary.length >= 200) return true;

  return false;
}

/**
 * Quality gate: does this item meet minimum story richness threshold?
 *
 * Hard rejects (return false immediately):
 *  - Too short (< 100 chars)
 *  - LOC boilerplate ("Discovered in a Library of Congress search...")
 *  - Pure subject/topic list ("Topics include: X, Y, Z")
 *  - Primary source stub ("A primary historical source from...")
 *  - Book metadata without narrative content
 *  - LOC/Chronicling America items with no substantive description
 *
 * Pass requirements (at least ONE must be true):
 *  - Contains a dated event (year + event verb in same sentence)
 *  - Contains a named person in an event
 *  - Contains a direct quote
 *  - Contains specific place + event combination
 *  - Is a well-scored narrative passage (richness >= 0.25)
 */
export function passesQualityGate(item: NormalizedItem): boolean {
  const summary = item.summary?.trim() ?? '';

  // --- HARD REJECTS ---

  // 1. Too short — cannot possibly contain meaningful content
  if (summary.length < MIN_SUMMARY_LENGTH) return false;

  // 2. Confidence floor
  if (item.confidenceScore < MIN_CONFIDENCE) return false;

  // 3. LOC boilerplate: "Discovered in a Library of Congress search..."
  if (LOC_BOILERPLATE.test(summary)) return false;

  // 4. Pure subject/topic list (entire summary)
  if (PURE_SUBJECT_LIST.test(summary)) return false;

  // 5. Primary source stub with no additional story context
  if (PRIMARY_SOURCE_STUB.test(summary)) return false;

  // 6. Any individual boilerplate one-liner
  for (const pattern of BOILERPLATE_PHRASES) {
    if (pattern.test(summary)) return false;
  }

  // 7. Book metadata-only: title/author/subjects with no narrative sentence.
  //    Detect by checking that the summary starts with metadata and has no event verb.
  if (BOOK_METADATA_ONLY.test(summary)) {
    // Only redeem if there is a genuine narrative signal beyond the metadata header
    if (!hasPositiveNarrativeSignal(summary)) return false;
  }

  // 8. Library of Congress / Chronicling America items must have substantive text.
  //    "Credible source" is NOT a free pass — they must still have real content.
  const isLocOrCA = ['Chronicling America', 'Library of Congress'].includes(item.sourceName);
  if (isLocOrCA) {
    // Strip any leading boilerplate sentence and check remaining length
    const withoutBoilerplate = summary
      .replace(/^(Discovered in a[^.]+\.|A primary [^.]+\.)\s*/i, '')
      .trim();
    if (withoutBoilerplate.length < MIN_SUMMARY_LENGTH) return false;
    if (!hasPositiveNarrativeSignal(withoutBoilerplate)) return false;
  }

  // 9. Open Library items: pure subject lists without place/time/person context fail.
  if (item.sourceName === 'Open Library') {
    // If the summary is essentially just "Subjects: X, Y, Z" (even with slight variation)
    const subjectLine = /^(subjects?|topics?):\s*[\w\s,]+\.?$/i.test(summary);
    if (subjectLine) return false;
    // Require either a first_sentence-style hook or a real narrative signal
    if (!hasPositiveNarrativeSignal(summary)) {
      // Allow if richness is meaningfully above zero (first_sentence field often scores well)
      const richness = narrativeRichnessScore(summary);
      if (richness < 0.2) return false;
    }
  }

  // --- POSITIVE GATE ---
  // At least one of: positive narrative signal OR strong richness score
  const richness = narrativeRichnessScore(summary);
  if (richness >= 0.25) return true;
  if (hasPositiveNarrativeSignal(summary)) return true;

  // For books specifically: require stronger signal
  if (item.sourceType === 'book') {
    if (item.confidenceScore < 0.45 && richness < 0.2) return false;
  }

  // Default reject: nothing compelling found
  return false;
}

/**
 * Enrich a batch of items with better narratives and filter by quality
 */
export function synthesizeAndFilter(
  items: NormalizedItem[],
  placeLabels: PlaceLabels
): NormalizedItem[] {
  const enriched = items.map(item => {
    // Re-synthesize summary for quality improvement
    const enrichedSummary = synthesizeSummary(
      item.summary,
      item.whyMatches,
      item.title,
      item.category,
      placeLabels
    );

    const enrichedWhyMatches = synthesizeWhyMatches(
      { ...item, summary: enrichedSummary || item.summary },
      placeLabels
    );

    // Boost confidence for items with strong narrative content
    const richness = narrativeRichnessScore(enrichedSummary || item.summary);
    const confidenceBoost = richness * 0.15;

    return {
      ...item,
      summary: enrichedSummary || item.summary,
      whyMatches: enrichedWhyMatches || item.whyMatches,
      confidenceScore: Math.min(item.confidenceScore + confidenceBoost, 1.0),
    };
  });

  // Apply quality gate
  return enriched.filter(passesQualityGate);
}
