import type { Provider } from '@vanessa/core';
import { env } from '../config.js';
import { MockProvider } from './mock.js';

// Stubs for future: Twilio/Vapi providers can be added later
// import { TwilioProvider } from './twilio.js'
// import { VapiProvider } from './vapi.js'

export class ProviderRegistry {
  static current(): Provider {
    switch (env.VOICE_PROVIDER) {
      case 'mock':
        return MockProvider;
      // case 'twilio': return TwilioProvider;
      // case 'vapi':   return VapiProvider;
      default:
        return MockProvider;
    }
  }
}
