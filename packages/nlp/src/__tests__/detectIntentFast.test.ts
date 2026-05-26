import { describe, it, expect } from 'vitest';
import { detectIntentFast } from '../detectIntentFast.js';

describe('detectIntentFast', () => {
  it('SELLING', () => {
    expect(detectIntentFast("Yes, I'm selling")).toBe('SELLING');
    expect(detectIntentFast("Can you make an offer?")).toBe('SELLING');
  });
  it('NOT_SELLING', () => {
    expect(detectIntentFast("No, not selling")).toBe('NOT_SELLING');
  });
  it('LATER', () => {
    expect(detectIntentFast("Call me back later")).toBe('LATER');
  });
  it('DNC', () => {
    expect(detectIntentFast("Please remove me from your list")).toBe('DNC');
  });
  it('UNKNOWN', () => {
    expect(detectIntentFast("Hmm maybe, depends on the market")).toBe('UNKNOWN');
  });
});
