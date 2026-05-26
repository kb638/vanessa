import { describe, it, expect } from "vitest";
import { OpenAIClient } from "../openai";
import { SYSTEM_CLASSIFY, USER_TEMPLATE } from "../prompts";


const key = process.env.OPENAI_API_KEY ?? ""; // optional in CI

describe("LLM smoke", () => {
  it("classifies quickly", async () => {
    if (!key) return; // skip if no key
    const llm = new OpenAIClient(key, 1200);
    const res = await llm.chat({
      messages: [
        { role: "system", content: SYSTEM_CLASSIFY },
        { role: "user", content: USER_TEMPLATE("I could sell in about 3 months if price is right, maybe 300k") }
      ],
      temperature: 0,
      maxTokens: 120,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      const json = JSON.parse(res.text);
      expect(json.intent).toBeDefined();
      expect(json.slots).toBeDefined();
    }
  }, 10_000);
});
