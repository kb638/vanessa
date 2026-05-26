export type SellerIntent = 'SELLING' | 'NOT_SELLING' | 'LATER' | 'DNC' | 'UNKNOWN';

export interface Provider {
  dial(to: string, meta: Record<string, string>): Promise<{ callId: string }>;
  transfer(callId: string, targetNumber: string): Promise<void>;
  hangup(callId: string): Promise<void>;
}
