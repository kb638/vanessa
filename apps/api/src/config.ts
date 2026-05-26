import { fileURLToPath } from 'url';
import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

// ---------------- Env loading ----------------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, '../../..', '.env'),
  override: true,
});

// ---------------- Common (shared) ----------------
const Common = {
  PORT: z.coerce.number().default(8080),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_BASE_URL: z.string().url().default('http://localhost:8080'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
};

// ---------------- Voice provider branches ----------------
const TwilioBranchSchema = z.object({
  ...Common,
  VOICE_PROVIDER: z.literal('twilio'),
  TWILIO_ACCOUNT_SID: z.string().min(1),
  TWILIO_AUTH_TOKEN: z.string().min(1),
  TWILIO_PHONE_NUMBER: z.string().min(1),
});

const MockBranchSchema = z.object({
  ...Common,
  VOICE_PROVIDER: z.literal('mock'),
  // optional to keep same shape across branches
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),
});

const VapiBranchSchema = z.object({
  ...Common,
  VOICE_PROVIDER: z.literal('vapi'),
});

// DU over VOICE_PROVIDER (objects only)
const VoiceEnvSchema = z.discriminatedUnion('VOICE_PROVIDER', [
  TwilioBranchSchema,
  MockBranchSchema,
  VapiBranchSchema,
]);

// ---------------- LLM provider branches ----------------
const LlmOpenAiSchema = z.object({
  LLM_PROVIDER: z.literal('openai'),
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required when LLM_PROVIDER=openai'),
  LLM_TIMEOUT_MS: z.coerce.number().default(1200),
});

const LlmNoneSchema = z.object({
  LLM_PROVIDER: z.literal('none').default('none'),
  OPENAI_API_KEY: z.string().optional(),
  LLM_TIMEOUT_MS: z.coerce.number().default(1200),
});

// DU over LLM_PROVIDER
const LlmSchema = z.discriminatedUnion('LLM_PROVIDER', [LlmOpenAiSchema, LlmNoneSchema]);

// ---------------- Final schema: Voice ∩ LLM ----------------
const EnvSchema = z.intersection(VoiceEnvSchema, LlmSchema);

// ---------------- Types ----------------
export type Env = z.infer<typeof EnvSchema>;
type TwilioVoice = z.infer<typeof TwilioBranchSchema>;
type LlmAny = z.infer<typeof LlmSchema>;
export type TwilioEnv = TwilioVoice & LlmAny;

// ---------------- Parse & helpers ----------------
export const env: Env = EnvSchema.parse(process.env);

export const llmEnabled = env.LLM_PROVIDER === 'openai' && !!env.OPENAI_API_KEY;

export function isTwilio(e: Env): e is TwilioEnv {
  return e.VOICE_PROVIDER === 'twilio';
}
