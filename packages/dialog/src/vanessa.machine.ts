import { setup, createMachine, fromPromise } from 'xstate';
import type { Intent } from '@vanessa/nlp';

export const INTENT_DEADLINE_SECONDS = 90;
export const MAX_CALL_SECONDS = 180;

export type CallOutcome =
  | 'SELLING'
  | 'NOT_SELLING'
  | 'LATER'
  | 'DNC'
  | 'UNKNOWN'
  | 'TRANSFERRED'
  | 'HUNG_UP'
  | 'TIMEOUT';

export interface Slots {
  price?: string;
  timing?: string;
  condition?: string;
  location?: string;
}

export interface Ctx {
  callSid: string;
  phone: string;
  startedAt: number; // epoch ms
  intent?: Intent;
  slots: Slots;
}

export type Ev =
  | { type: 'START' }
  | { type: 'SPOKEN'; speech: string; intent?: Intent }
  | { type: 'INTENT_TIMEOUT' }
  | { type: 'MAX_TIMEOUT' }
  | { type: 'QUALIFIED'; slots: Partial<Slots> }
  | { type: 'TRANSFER_CONFIRMED' }
  | { type: 'HANGUP' };

export type Input = { callSid: string; phone: string };

export interface Deps {
  now: () => number;
  transfer: (callSid: string) => Promise<void>;
  persist: (data: {
    callSid: string;
    outcome: CallOutcome;
    intent?: Intent;
    slots?: Slots;
  }) => Promise<void>;
}

export const vanessaMachine = (deps: Deps) =>
  setup({
    types: {
      context: {} as Ctx,
      events: {} as Ev,
      input: {} as Input
    },
    delays: {
      INTENT_DEADLINE: INTENT_DEADLINE_SECONDS * 1000,
      MAX_CALL: MAX_CALL_SECONDS * 1000
    },
    guards: {
      intentKnown: ({ context }) =>
        Boolean(context.intent && context.intent !== 'UNKNOWN'),
      qualified: ({ context }) =>
        Boolean(
          context.intent === 'SELLING' &&
            (context.slots.price || context.slots.timing)
        )
    },
    actions: {
      setIntent: ({ context, event }) => {
        if (event.type === 'SPOKEN' && event.intent) context.intent = event.intent;
      },
      mergeSlots: ({ context, event }) => {
        if (event.type === 'QUALIFIED') {
          context.slots = { ...context.slots, ...event.slots };
          console.log('[XState] mergeSlots:', {
            previous: context.slots,
            new: event.slots,
            merged: { ...context.slots, ...event.slots }
          });
        }
      }
    },
    actors: {
      persistOutcome: fromPromise(async ({ input }: {
        input: { callSid: string; outcome: CallOutcome; intent?: Intent; slots?: Slots };
      }) => {
        await deps.persist(input);
      }),
      doTransfer: fromPromise(async ({ input }: { input: { callSid: string } }) => {
        await deps.transfer(input.callSid);
      })
    }
  }).createMachine({
    id: 'vanessa',
    context: ({ input }) => ({
      callSid: input.callSid,
      phone: input.phone,
      startedAt: deps.now(),
      intent: undefined,
      slots: {}
    }),
    initial: 'greet',

    // ⏱️ Global timeout: persist TIMEOUT then wrap
    on: {
      MAX_TIMEOUT: { target: '.persistTimeout' }
    },

    states: {
      greet: {
        // make greeting → probe synchronous so tests don't race
        always: { target: 'probe' }
      },

      probe: {
        // if silent too long, wrap
        after: { INTENT_DEADLINE: 'wrap' },
        on: {
          SPOKEN: { actions: 'setIntent', target: 'qualify' },
          INTENT_TIMEOUT: 'wrap',
          QUALIFIED: { actions: 'mergeSlots' }
        }
      },

      qualify: {
        on: {
          QUALIFIED: { actions: 'mergeSlots' },
          SPOKEN: { actions: 'setIntent' }
        },
        always: [
          { guard: 'intentKnown', target: 'decide' },
          { target: 'wrap' }
        ]
      },

      decide: {
        on: {
          QUALIFIED: { actions: 'mergeSlots' }
        },
        always: [
          { guard: 'qualified', target: 'transfer' },
          { target: 'wrap' }
        ]
      },

      transfer: {
        invoke: {
          src: 'doTransfer',
          input: ({ context }) => ({ callSid: context.callSid })
        },
        on: {
          TRANSFER_CONFIRMED: { target: 'persistTransferred' }
        }
      },

      // Persist TRANSFERRED then finish
      persistTransferred: {
        invoke: {
          src: 'persistOutcome',
          input: ({ context }) => ({
            callSid: context.callSid,
            outcome: 'TRANSFERRED' as const,
            intent: context.intent,
            slots: context.slots
          }),
          onDone: { target: 'done' },
          onError: { target: 'done' }
        }
      },

      // Persist TIMEOUT then wrap
      persistTimeout: {
        invoke: {
          src: 'persistOutcome',
          input: ({ context }) => ({
            callSid: context.callSid,
            outcome: 'TIMEOUT' as const,
            intent: context.intent,
            slots: context.slots
          }),
          onDone: { target: 'wrap' },
          onError: { target: 'wrap' }
        }
      },

      wrap: {
        on: { HANGUP: 'done' }
      },

      done: { type: 'final' }
    }
  });