import type { ChatLLM, ChatMessage } from "./types";
export class MockLLM implements ChatLLM {
  constructor(private responder: (msgs: ChatMessage[]) => string) {}
  async chat({ messages }: { messages: ChatMessage[] }) {
    return { ok: true as const, text: this.responder(messages) };
  }
}
