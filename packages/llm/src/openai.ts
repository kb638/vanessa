import type { ChatLLM, ChatMessage } from "./types";

const MODEL = process.env.LLM_MODEL || "gpt-4o-mini"; // small + fast

export class OpenAIClient implements ChatLLM {
  constructor(private apiKey: string, private defaultTimeout = 1200) {}
  async chat({ messages, temperature = 0, maxTokens = 256, timeoutMs }: {
    messages: ChatMessage[]; temperature?: number; maxTokens?: number; timeoutMs?: number;
  }) {
    if (!this.apiKey) return { ok: false as const, error: "No API key" };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs ?? this.defaultTimeout);
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: MODEL,
          temperature,
          max_tokens: maxTokens,
          messages
        }),
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (!res.ok) return { ok: false as const, error: `HTTP ${res.status}` };
      const json = await res.json();
      const text = json.choices?.[0]?.message?.content?.trim() ?? "";
      return { ok: true as const, text, usage: json.usage };
    } catch (e: any) {
      return { ok: false as const, error: e?.name === "AbortError" ? "timeout" : (e?.message ?? "error") };
    }
  }
}
