export const SYSTEM_CLASSIFY = `You are a terse classifier for real-estate cold calls.
Return strict JSON. Infer intent and slots only from the user's latest utterance.
Intents: SELLING | NOT_SELLING | LATER | DNC | UNKNOWN.
Slots: price (number or null), timing (string or null), condition (string or null), location (string or null).
Never add extra keys.`;

export const USER_TEMPLATE = (utterance: string) => `
Utterance: "${utterance}"
Respond as compact JSON:
{"intent":"...", "slots":{"price":null,"timing":null,"condition":null,"location":null}}
`;
