// Improved rule order and regex specificity
export type Intent = 'SELLING' | 'NOT_SELLING' | 'LATER' | 'DNC' | 'UNKNOWN';

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function detectIntentFast(utteranceRaw: string): Intent {
  const u = norm(utteranceRaw || '');

  // 1️⃣ Do-not-call / remove
  if (/\b(do\s*not\s*call|remove\s*me|take\s*me\s*off|stop\s*calling|wrong\s*number)\b/.test(u))
    return 'DNC';

  // 2️⃣ Not selling (must appear before "selling" checks)
  if (
    /\b(not\s+selling|no\s+interest|never|absolutely\s+not)\b/.test(u) ||
    /^no\b|^nope\b|^nah\b/.test(u) ||
    (/\b(rented|tenant\s+occupied)\b/.test(u) && /\bnot\b.*\bsell\b/.test(u))
  )
    return 'NOT_SELLING';

  // 3️⃣ Later / callback
  if (/\b(call\s*back|later|another\s*time|busy\s*right\s*now|next\s*week|tomorrow|this\s*evening)\b/.test(u))
    return 'LATER';

  // 4️⃣ Selling signals (avoid "not selling" collisions)
  if (
    /\b(considering\s+selling|interested\s+in\s+selling|make\s+an\s+offer|your\s+offer|how\s+much\s+can\s+you\s+pay)\b/.test(u) ||
    (/\b(sell|selling)\b/.test(u) && !/\bnot\s+\w{0,3}\s*(sell|selling)\b/.test(u)) ||
    /^yes\b|^yeah\b|^sure\b/.test(u)
  )
    return 'SELLING';

  // 5️⃣ Unknown fallback
  return 'UNKNOWN';
}
