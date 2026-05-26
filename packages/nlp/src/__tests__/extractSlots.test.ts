import { describe, it, expect } from 'vitest';
import { extractSlotsFast, isNearTermTiming, readyToTransfer } from '../extractSlots.js';

describe('extractSlots', () => {
  it('parses price variants', () => {
    expect(extractSlotsFast('around 450k')).toMatchObject({ price: '$450,000' });
    expect(extractSlotsFast('about $475,000')).toMatchObject({ price: '$475,000' });
    expect(extractSlotsFast('0.5m maybe')).toMatchObject({ price: '$500,000' });
  });

  it('detects timing', () => {
    expect(extractSlotsFast('this month').timing).toBeDefined();
    expect(isNearTermTiming('in 6 weeks')).toBe(true);
    expect(isNearTermTiming('in 5 months')).toBe(false);
  });

  it('readiness rule', () => {
    expect(readyToTransfer('SELLING', { price: '$420,000' })).toBe(true);
    expect(readyToTransfer('SELLING', { timing: 'in 8 weeks' })).toBe(true);
    expect(readyToTransfer('SELLING', {})).toBe(false);
    expect(readyToTransfer('NOT_SELLING', { price: '$420,000' })).toBe(false);
  });
});
