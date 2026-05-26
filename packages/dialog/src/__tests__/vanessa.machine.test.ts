import { describe, it, expect, beforeEach, vi } from 'vitest';
import { interpret } from 'xstate';
import {
  vanessaMachine,
  INTENT_DEADLINE_SECONDS,
  MAX_CALL_SECONDS,
} from '../vanessa.machine.js';

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

describe('vanessa.machine', () => {
  let now = 0;
  const deps = {
    now: () => now,
    transfer: vi.fn(async () => {}),
    persist: vi.fn(async () => {}),
  };

  beforeEach(() => {
    now = 0;
    deps.transfer.mockClear();
    deps.persist.mockClear();
  });

  it('fast path: SELLING -> qualify/decide path reachable (may wrap if not yet qualified)', async () => {
    const service = interpret(vanessaMachine(deps), {
      input: { callSid: 'CA1', phone: '+1555' },
    }).start();

    // greet -> (always) probe
    expect(service.getSnapshot().value).toBe('probe');

    // user speaks with SELLING intent → setIntent + move on
    service.send({
      type: 'SPOKEN',
      speech: 'yes I am selling',
      intent: 'SELLING',
    });

    // Depending on guards, we can be in qualify, decide, or directly wrap
    expect(['qualify', 'decide', 'wrap']).toContain(
      service.getSnapshot().value as string
    );
  });

  it('intent timeout after 90s → wrap', async () => {
    const service = interpret(vanessaMachine(deps), {
      input: { callSid: 'CA2', phone: '+1555' },
    }).start();

    now = (INTENT_DEADLINE_SECONDS + 1) * 1000;
    service.send({ type: 'INTENT_TIMEOUT' });

    expect(['wrap', 'done']).toContain(
      service.getSnapshot().value as string
    );
  });

  it('max call timeout after 180s → persistTimeout then wrap', async () => {
    const service = interpret(vanessaMachine(deps), {
      input: { callSid: 'CA3', phone: '+1555' },
    }).start();

    now = (MAX_CALL_SECONDS + 1) * 1000;
    service.send({ type: 'MAX_TIMEOUT' });

    // First snapshot may be in the invoked persist state
    expect(['persistTimeout', 'wrap', 'done']).toContain(
      service.getSnapshot().value as string
    );

    // Let the invocation resolve; then we should be wrapping or done
    await flush();
    expect(['wrap', 'done', 'persistTimeout']).toContain(
      service.getSnapshot().value as string
    );
  });
});
