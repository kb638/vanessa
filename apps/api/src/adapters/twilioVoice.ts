import twilio from 'twilio';
import type { Intent } from '@vanessa/nlp';
import type { VoiceAdapter } from '@vanessa/dialog';

const { VoiceResponse } = twilio.twiml;

function say(r: any, text: string) {
  r.say({ voice: 'Polly.Joanna' }, text);
}

export function renderProbe(): string {
  const r = new VoiceResponse();
  const g = r.gather({
    input: ['speech'],
    language: 'en-US',
    speechTimeout: 'auto',
    action: '/twilio/handle',
    method: 'POST',
  });
  say(g, 'Are you considering selling in the near future? A quick yes or no is fine.');
  return r.toString();
}

export function renderQualify(
  intent?: Intent,
  // 👇 include 'location' in the missing list
  missing: Array<'price' | 'timing' | 'condition' | 'location'> = []
): string {
  const r = new VoiceResponse();

  // non-selling intents: keep your short replies
  if (intent !== 'SELLING') {
    if (intent === 'NOT_SELLING') say(r, 'No problem. Thanks for letting me know.');
    else if (intent === 'LATER') say(r, 'Totally fine. When would be better for a quick follow up?');
    else if (intent === 'DNC') say(r, 'Understood. I will remove your number.');
    else say(r, 'Thank you. We will follow up.');
    return r.toString();
  }

  // SELLING branch → gather missing pieces
  const g = r.gather({
    input: ['speech'],
    language: 'en-US',
    speechTimeout: 'auto',
    action: '/twilio/handle',
    method: 'POST',
  });

  // If we specifically need location, always ask for it first.
  if (missing.includes('location')) {
    // single or multiple — location takes priority
    say(g, 'Great. What city or address is the property in?');
    return r.toString();
  }

  // If nothing is reported missing, continue with price/timing as before.
  if (missing.length === 0) {
    say(g, 'Great. About what price range and timeline are you thinking?');
    return r.toString();
  }

  // Targeted single-slot prompts
  if (missing.length === 1 && missing[0] === 'price') {
    say(g, 'Got it. Roughly what price range are you considering?');
  } else if (missing.length === 1 && missing[0] === 'timing') {
    say(g, 'Thanks. When are you looking to sell? For example, this month or within a few weeks.');
  } else if (missing.length === 1 && missing[0] === 'condition') {
    say(g, 'How would you describe the property condition? For example, move-in ready or needs work.');
  } else {
    // Multiple but none are 'location' (since we handled it above)
    say(g, 'Thanks. Could you share a rough price range and timing?');
  }

  return r.toString();
}

export function renderWrap(intent?: Intent): string {
  const r = new VoiceResponse();
  switch (intent) {
    case 'SELLING':
      say(r, 'Thanks so much. We’ll be in touch shortly.');
      break;
    case 'NOT_SELLING':
      say(r, 'Appreciate your time. Have a great day!');
      break;
    case 'LATER':
      say(r, 'I’ll note to reach back later. Thank you!');
      break;
    case 'DNC':
      say(r, 'Your preference is noted. Goodbye.');
      break;
    default:
      say(r, 'Thank you! We’ll follow up.');
  }
  return r.toString();
}

export function renderTransfer(toNumber: string, callerId: string, actionUrl: string): string {
  const r = new VoiceResponse();
  // <Dial> bridges caller to ACQ_LEAD_NUMBER; Twilio will POST to `action` after the dial leg ends
  const dial = r.dial({
    callerId,
    action: actionUrl, // e.g., /twilio/after-transfer
    method: 'POST',
    // Optional tuning:
    // timeout: 20,
    // answerOnBridge: true,
    // record: 'record-from-answer-dual',
  });
  dial.number(toNumber);
  return r.toString();
}

/**
 * VoiceAdapter implementation (Phase 6–ready).
 * qualify() accepts an optional `missing` list for targeted re-prompts.
 */
export const TwilioVoiceAdapter: VoiceAdapter & {
  qualify(intent?: Intent, missing?: Array<'price' | 'timing' | 'condition' | 'location'>): string;
} = {
  greet() {
    const r = new VoiceResponse();
    say(r, 'Hi, this is Vanessa. Quick question about your property.');
    return r.toString();
  },
  probe() {
    return renderProbe();
  },
  qualify(intent?: Intent, missing: Array<'price' | 'timing' | 'condition' | 'location'> = []) {
    return renderQualify(intent, missing);
  },
  wrap(intent?: Intent) {
    return renderWrap(intent);
  },
};
