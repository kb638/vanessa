import { TwilioProvider } from './apps/api/src/providers/twilio.ts'

// 👇 Change this to your verified number
const TEST_NUMBER = '+17813926411';

console.log('📞 Initiating Vanessa test call...');

try {
  const result = await TwilioProvider.dial(TEST_NUMBER, {});
  console.log('✅ Call initiated successfully:', result);
} catch (err) {
  console.error('❌ Failed to start call:', err.message);
}