export interface VoiceAdapter {
  greet(): string;                 // provider-specific payload (TwiML/JSON)
  probe(): string;
  qualify(intent?: string): string;
  wrap(intent?: string): string;
}
