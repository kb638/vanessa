export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export interface ChatLLM {
  chat(opts: {
    messages: ChatMessage[];
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
  }): Promise<{ ok: true; text: string; usage?: any } | { ok: false; error: string }>;
}
