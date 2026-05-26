import { describe, it, expect, beforeEach, vi } from 'vitest';

beforeEach(() => {
  // Ensure env is set before dynamic imports
  process.env.VOICE_PROVIDER = 'mock';
});

describe('ProviderRegistry with mock', async () => {
  it('dial/transfer/hangup record correct events', async () => {
    const { ProviderRegistry } = await import('../ProviderRegistry.js');
    const { mockEvents, resetMockProvider } = await import('../mock.js');

    resetMockProvider();
    const provider = ProviderRegistry.current();

    const { callId } = await provider.dial('+15551234567', { listId: 'abc' });
    await provider.transfer(callId, '+15557654321');
    await provider.hangup(callId);

    expect(mockEvents.length).toBe(3);

    expect(mockEvents[0]).toMatchObject({
      type: 'dial',
      to: '+15551234567',
      meta: { listId: 'abc' },
    });
    expect(mockEvents[0]).toHaveProperty('callId', callId);

    expect(mockEvents[1]).toEqual({
      type: 'transfer',
      callId,
      target: '+15557654321',
    });

    expect(mockEvents[2]).toEqual({
      type: 'hangup',
      callId,
    });
  });
});
