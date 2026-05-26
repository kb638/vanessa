export type Slots = { price?: string; timing?: string; condition?: string; location?: string };

const PRICE_RE =
  /\$?\s*((?:\d{1,3}(?:[.,]\d{3})+)|(?:\d+(?:\.\d+)?))\s*(k|k\.|grand|thousand|m|million)?/i;

const TIMING_RE = new RegExp(
  [
    '\\b(this|next)\\s+(week|month|quarter)\\b',
    '\\b(in|within)\\s+(\\d{1,2})\\s*(day|days|week|weeks|month|months)\\b',
    '\\b(soon|asap|immediately)\\b',
    '\\b(in|by)\\s*(spring|summer|fall|autumn|winter|q[1-4])\\b',
    '\\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t)?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b',
  ].join('|'),
  'i'
);

const CONDITION_RE =
  /\b(tear[- ]?down|as[- ]?is|fair|good|excellent|old|renovated|needs work|move[- ]?in[- ]?ready|brand[- ]?new|newly[- ]?renovated|new[- ]?construction)\b/i;

// Common non-location words that should disqualify a location match
const NON_LOCATION_WORDS = /^(yes|no|yeah|yep|nope|sure|okay|ok|thanks|thank you|maybe|possibly|probably|definitely|absolutely|certainly)$/i;

export function extractSlotsFast(speech: string): Slots {
  const slots: Slots = {};
  if (!speech) return slots;

  const originalSpeech = speech;

  // --- price ---
  const pm = speech.match(PRICE_RE);
  if (pm) {
    const [, numStr, multRaw] = pm;
    const clean = (numStr || '').replace(/[^\d.]/g, '');
    const n = Number(clean);

    let factor = 1;
    if (multRaw) {
      if (/^(k|k\.|grand|thousand)$/i.test(multRaw)) factor = 1_000;
      else if (/^(m|million)$/i.test(multRaw)) factor = 1_000_000;
    }

    if (!Number.isNaN(n)) {
      const val = n * factor;
      slots.price = `$${Math.round(val).toLocaleString()}`;
    } else {
      slots.price = pm[0].trim();
    }
  }

  // --- timing ---
  const tm = speech.match(TIMING_RE);
  if (tm) slots.timing = tm[0].toLowerCase();

  // --- condition ---
  const cm = speech.match(CONDITION_RE);
  if (cm) slots.condition = cm[0].toLowerCase();

  // --- location ---
  // Extract location UNLESS we already got price/timing/condition from this SHORT utterance
  const hasOtherSlots = Boolean(pm || tm || cm);
  const isShortUtterance = originalSpeech.trim().split(/\s+/).length <= 3;
  
  // If it's a short utterance with another slot, skip location extraction
  // (e.g., "New Jersey" shouldn't extract location if it matched condition: "new")
  if (hasOtherSlots && isShortUtterance) {
    // But check if the condition match was a false positive for location
    // e.g., "New Jersey" matches "new" but is clearly a location
    if (cm && /^new\s+\w+$/i.test(originalSpeech.trim())) {
      // "New [Word]" pattern - likely a location like "New York", "New Jersey"
      // Override the condition extraction
      delete slots.condition;
    } else {
      // Don't extract location, we got another slot
      return slots;
    }
  }

  let loc = originalSpeech.trim();

  // Remove matched price/timing from location candidate
  if (pm) loc = loc.replace(pm[0], '');
  if (tm) loc = loc.replace(tm[0], '');
  // Don't remove condition match - we might override it

  // Remove common filler/response words
  loc = loc.replace(/\b(ok(?:ay)?|thanks|thank you|yes|yeah|yep|sure)\b/gi, '');

  // Remove leading location prepositions
  loc = loc.replace(/^(?:in|at|located\s+at|it'?s\s+in|the property is in)\s+/i, '');

  // Remove trailing punctuation and extra whitespace
  loc = loc.replace(/[.!?,;:]+$/, '').trim();
  loc = loc.replace(/\s+/g, ' '); // normalize whitespace

  // Only treat as location if:
  // 1. Length is reasonable (2+ chars to allow "NY", "LA")
  // 2. Not a simple yes/no/affirmation
  // 3. Contains at least one letter
  if (
    loc.length >= 2 &&
    !NON_LOCATION_WORDS.test(loc) &&
    /[a-zA-Z]/.test(loc)
  ) {
    slots.location = loc;
  }

  return slots;
}

/** Near-term = within ~90 days based on text hints (heuristic). */
export function isNearTermTiming(text?: string): boolean {
  if (!text) return false;
  const t = text.toLowerCase();

  if (/\b(asap|soon|immediately)\b/.test(t)) return true;
  if (/\bthis (week|month|quarter)\b/.test(t)) return true;

  const m = t.match(
    /\b(in|within)\s+(\d{1,2})\s*(day|days|week|weeks|month|months)\b/
  );
  if (m) {
    const n = Number(m[2]);
    const unit = m[3];
    const days =
      /day/.test(unit) ? n : /week/.test(unit) ? n * 7 : /month/.test(unit) ? n * 30 : 999;
    return days <= 90;
  }

  if (/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/.test(t)) return true;

  return false;
}

/** Phase-6 readiness: SELLING && (price || near-term timing) */
export function readyToTransfer(intent?: string, slots: Slots = {}): boolean {
  if (intent !== 'SELLING') return false;
  return Boolean(slots.price) || isNearTermTiming(slots.timing);
}