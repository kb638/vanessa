// apps/api/src/routes/twilio.ts
import express from 'express';
import { interpret } from 'xstate';
import { detectIntentFast, type Intent } from '@vanessa/nlp';
import { extractSlotsFast, readyToTransfer } from '@vanessa/nlp';
import { vanessaMachine, MAX_CALL_SECONDS } from '@vanessa/dialog';
import { callService } from '../container.js';
import { getSession, setSession, clearSession } from '../dialog/session.js';
import { renderProbe, renderQualify, renderWrap, renderTransfer } from '../adapters/twilioVoice.js';
import { getIO } from '../realtime/socket.js';
import { prisma } from '../db/prisma.js';

// DNC service/repo
import { DncService } from '../services/DncService.js';
import { DncRepository } from '../repositories/DncRepository.js';

const router = express.Router();

async function publishCall(callId: string) {
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (call) getIO().emit('call:update', call);
}

// Ensure Twilio can POST form-encoded bodies
router.use(express.urlencoded({ extended: false }));

// logging helper
const log = (...args: any[]) => console.log('[Twilio]', ...args);

// DNC service instance (minimal repo-backed service)
const dncService = new DncService(new DncRepository());

// ---------- Intent reconciliation (no blind stickiness) ----------
const RE_HARD_NEG =
  /\b(not\s+selling|no\s+longer\s+selling|changed\s+my\s+mind|wrong\s+number|do\s*not\s+call|don'?t\s+call|remove\s+my\s+number|stop\s+calling)\b/i;
const RE_SOFT_NEG =
  /\b(not\s+interested(?:\s+now)?|maybe\s+later|later|call\s+me\s+later|next\s+year)\b/i;

function reconcileIntent(prev: Intent | undefined, cur: Intent, speech: string): Intent {
  // DNC always wins (new or old)
  if (cur === 'DNC' || prev === 'DNC') return 'DNC';

  // Raw-text overrides
  if (RE_HARD_NEG.test(speech)) return 'NOT_SELLING';
  if (RE_SOFT_NEG.test(speech)) return 'LATER';

  // If the new classifier is decisive, take it
  if (cur === 'NOT_SELLING' || cur === 'LATER' || cur === 'SELLING') return cur;

  // cur === UNKNOWN → keep SELLING unless caller negated (handled above)
  if (prev === 'SELLING') return 'SELLING';

  // Otherwise keep a prior decisive label if we had one
  if (prev === 'NOT_SELLING' || prev === 'LATER') return prev;

  return 'UNKNOWN';
}
// -----------------------------------------------------------------

// deps injected into the XState machine
const deps = {
  now: () => Date.now(),
  transfer: async (_callSid: string) => {
    // Phase 7: provider-initiated transfer could be implemented here if needed
    return;
  },
  persist: async ({ callSid, outcome, intent, slots }: any) => {
    log('persist()', { callSid, outcome, intent, slots });
    await callService.finish(callSid, outcome, { intent, slots });
    await publishCall(callSid);
  },
};

// --- Entry: probe/gather
router.post('/voice', async (req, res) => {
  const callSid = String(req.body?.CallSid || '');
  const to = String(req.body?.To || '');

  log('POST /voice', { callSid, to });

  // Ensure DB call exists (idempotent)
  if (callSid && to) {
    try {
      await callService.start(callSid, to, 'OUTBOUND');
      log('callService.start OK', { callSid, to });
      await publishCall(callSid);
    } catch {
      log('callService.start skip (already exists)', { callSid, to });
    }
  }

  // Get or create machine session
  let sess = getSession(callSid);
  if (!sess) {
    const service = interpret(vanessaMachine(deps), {
      input: { callSid, phone: to },
    }).start();
    sess = { service, startedAt: Date.now() };
    setSession(callSid, sess);
    log('session created', { callSid, startedAt: sess.startedAt });
  } else {
    log('session found', { callSid, startedAt: sess.startedAt });
  }

  // Global timeout
  const elapsed = Date.now() - sess.startedAt;
  if (elapsed >= MAX_CALL_SECONDS * 1000) {
    log('MAX_TIMEOUT at /voice', { callSid, elapsed });
    sess.service.send({ type: 'MAX_TIMEOUT' });
    clearSession(callSid);
    return res.type('text/xml').send(renderWrap());
  }

  const state = sess.service.getSnapshot().value;
  log('state@/voice', { callSid, state });

  // Ask initial probe question with <Gather>
  const xml = renderProbe();
  log('respond TwiML@/voice (probe)');
  return res.type('text/xml').send(xml);
});

// --- Gather handler: detect intent, extract slots, re-prompt until ready
router.post('/handle', async (req, res) => {
  const callSid = String(req.body?.CallSid || '');
  const to = String(req.body?.To || '');
  const speech = String(req.body?.SpeechResult || '');

  log('POST /handle', { callSid, to, speech });

  // Get or create machine session (safety if Twilio hits /handle first)
  let sess = getSession(callSid);
  if (!sess) {
    const service = interpret(vanessaMachine(deps), {
      input: { callSid, phone: to },
    }).start();
    sess = { service, startedAt: Date.now() };
    setSession(callSid, sess);
    log('session created@/handle', { callSid, startedAt: sess.startedAt });
  } else {
    log('session found@/handle', { callSid, startedAt: sess.startedAt });
  }

  // Global timeout
  const elapsed = Date.now() - sess.startedAt;
  if (elapsed >= MAX_CALL_SECONDS * 1000) {
    log('MAX_TIMEOUT at /handle', { callSid, elapsed });
    sess.service.send({ type: 'MAX_TIMEOUT' });
    clearSession(callSid);
    const xmlTimeout = renderWrap();
    log('respond TwiML@/handle (wrap TIMEOUT)');
    return res.type('text/xml').send(xmlTimeout);
  }

  // ---------- 1) Intent with reconciliation ----------
  const prevIntent = (sess.service.getSnapshot().context as any).intent as Intent | undefined;
  const classified = (detectIntentFast(speech) || 'UNKNOWN') as Intent;
  let intent = reconcileIntent(prevIntent, classified, speech);
  log('intent (prev/classified/final)', { callSid, prev: prevIntent, classified, final: intent });
  // ---------------------------------------------------

  // --- DNC: persist & end politely (short-circuit) ---
  if (intent === 'DNC') {
    await dncService.add(to, 'CALLER_REQUEST');
    await callService.finish(callSid, 'DNC', { speech, intent, dnc: true });
    await publishCall(callSid);
    clearSession(callSid);
    return res.type('text/xml').send(renderWrap('DNC'));
  }

  // 2) Slots (Phase 6)
  const slots = extractSlotsFast(speech);
  log('slots(extracted)', { callSid, slots });

  if (Object.keys(slots).length) {
    // Inform machine we captured some slots
    sess.service.send({ type: 'QUALIFIED', slots });
  }
  // Track last intent
  sess.service.send({ type: 'SPOKEN', speech, intent });

  const ctx = sess.service.getSnapshot().context as any;
  const merged = { ...ctx.slots, ...slots };
  log('context.merge', { callSid, merged });

  // 3) SELLING branch → compute missing + readiness
  if (intent === 'SELLING') {
    const missing: Array<'price' | 'timing' | 'condition' | 'location'> = [];
    if (!merged.price)  missing.push('price');
    if (!merged.timing) missing.push('timing');
    if (!merged.location) missing.push('location');
    // condition optional for readiness; add if you want to collect it:
    // if (!merged.condition) missing.push('condition');

    const ready = readyToTransfer(intent, merged);
    log('readiness', { callSid, ready, missing });

    // Persist incremental update each turn (useful for dashboard/debug)
    await callService.finish(callSid, ready ? 'SELLING' : 'UNKNOWN', {
      intent,
      slots: merged,
      ready_to_transfer: ready,
    });
    await publishCall(callSid);
    log('callService.finish (SELLING branch)', {
      callSid,
      outcome: ready ? 'SELLING' : 'UNKNOWN',
      merged,
      ready,
    });

    if (!ready) {
      // Re-prompt for the missing fields
      const xmlReprompt = renderQualify(intent, missing);
      log('respond TwiML@/handle (re-prompt)', { callSid, missing });
      return res.type('text/xml').send(xmlReprompt);
    }

    const toNumber = process.env.ACQ_LEAD_NUMBER!;
    const callerId = process.env.TWILIO_PHONE_NUMBER!;
    if (!toNumber || !callerId) {
      log('TRANSFER SKIPPED (missing env)', { toNumber, callerId });
      // Fallback to polite wrap if misconfigured
      clearSession(callSid);
      return res.type('text/xml').send(renderWrap('SELLING'));
    }

    // Twilio will POST here when the <Dial> leg completes
    const actionUrl = `${process.env.APP_BASE_URL}/twilio/after-transfer`;

    // DO NOT clear session yet; let callback finish/persist outcome
    const xmlDial = renderTransfer(toNumber, callerId, actionUrl);
    log('respond TwiML@/handle (TRANSFER via <Dial>)', { callSid, toNumber });
    return res.type('text/xml').send(xmlDial);
  }

  // 4) Non-SELLING intents → polite one-liner and wrap
  await callService.finish(callSid, intent, { speech, intent, slots });
  await publishCall(callSid);
  log('callService.finish (non-SELLING)', { callSid, intent, slots });

  clearSession(callSid);
  const xmlWrap = renderQualify(intent, []);
  log('respond TwiML@/handle (wrap non-SELLING + clearSession)', { callSid, intent });
  return res.type('text/xml').send(xmlWrap);
});

// Twilio <Dial action="..."> callback: finalize outcome
router.post('/after-transfer', express.urlencoded({ extended: false }), async (req, res) => {
  const callSid = String(req.body?.CallSid || '');
  const dialStatus = String(req.body?.DialCallStatus || ''); // completed, busy, no-answer, failed, etc.
  const called = String(req.body?.Called || '');             // the ACQ_LEAD_NUMBER
  const duration = String(req.body?.DialCallDuration || ''); // seconds (string)

  log('POST /after-transfer', { callSid, dialStatus, called, duration });

  let outcome: 'TRANSFERRED' | 'HUNG_UP' | 'TIMEOUT' | 'UNKNOWN' = 'UNKNOWN';
  switch (dialStatus) {
    case 'completed':
      outcome = 'TRANSFERRED';
      break;
    case 'busy':
    case 'no-answer':
    case 'failed':
      outcome = 'HUNG_UP';
      break;
    default:
      outcome = 'UNKNOWN';
  }

  try {
    await callService.finish(callSid, outcome, {
      transfer: { status: dialStatus, called, duration },
    });
    await publishCall(callSid);
    log('callService.finish (after-transfer)', { callSid, outcome, dialStatus, duration });
  } catch (e) {
    log('callService.finish ERROR (after-transfer)', { callSid, error: (e as Error).message });
  }

  clearSession(callSid);
  return res.sendStatus(204);
});

export default router;
