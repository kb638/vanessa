import type { Provider } from '@vanessa/core';

export type MockEvent =
  | { type: 'dial'; to: string; meta: Record<string, string>; callId: string }
  | { type: 'transfer'; callId: string; target: string }
  | { type: 'hangup'; callId: string };

export const mockEvents: MockEvent[] = [];

/**
 * Simple in-memory provider that records calls.
 * Useful for unit tests and local dev without Twilio/Vapi.
 */
export const MockProvider: Provider = {
  async dial(to, meta) {
    const callId = `mock_${Date.now()}`;
    mockEvents.push({ type: 'dial', to, meta, callId });
    return { callId };
  },
  async transfer(callId, targetNumber) {
    mockEvents.push({ type: 'transfer', callId, target: targetNumber });
  },
  async hangup(callId) {
    mockEvents.push({ type: 'hangup', callId });
  },
};

// Helper for tests/dev to reset state
export function resetMockProvider() {
  mockEvents.splice(0, mockEvents.length);
}
