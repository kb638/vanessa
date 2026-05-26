import twilio from 'twilio';
import type { Provider } from '@vanessa/core';
import { env, isTwilio, type TwilioEnv } from '../config.js';
import { DncService } from '../services/DncService.js';
import { DncRepository } from '../repositories/DncRepository.js';

const dncService = new DncService(new DncRepository()); 

function makeTwilioProvider(e: TwilioEnv): Provider {
  const client = twilio(e.TWILIO_ACCOUNT_SID, e.TWILIO_AUTH_TOKEN);

  return {
    async dial(to, meta) {
      // 🔒 DNC guard
      if (await dncService.isBlocked(to)) {
        const err: any = new Error('DNC_BLOCKED');
        err.status = 403;
        err.code = 'DNC_BLOCKED';
        throw err;
      }

      const call = await client.calls.create({
        url: `${e.APP_BASE_URL}/twilio/voice`,
        to,
        from: e.TWILIO_PHONE_NUMBER,
      });
      return { callId: call.sid };
    },

    async transfer(_callId, _target) { /* optional server-initiated transfer later */ },

    async hangup(callId) {
      await client.calls(callId).update({ status: 'completed' });
    },
  };
}

if (!isTwilio(env)) {
  throw new Error('TwilioProvider loaded but VOICE_PROVIDER is not "twilio".');
}
export const TwilioProvider: Provider = makeTwilioProvider(env);
