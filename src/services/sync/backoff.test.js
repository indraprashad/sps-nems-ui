import { describe, it, expect } from 'vitest';
import { backoffDelay, randomBetween } from './backoff.js';

describe('backoffDelay', () => {
  it('doubles per attempt, staying between half and all of the cap', () => {
    expect(backoffDelay(0, 1000, 60000, () => 0)).toBe(500);
    expect(backoffDelay(0, 1000, 60000, () => 0.999)).toBeLessThan(1000);
    expect(backoffDelay(3, 1000, 60000, () => 0)).toBe(4000);
  });

  it('never exceeds the maximum', () => {
    expect(backoffDelay(50, 1000, 60000, () => 0.999)).toBeLessThanOrEqual(60000);
  });

  it('spreads retries from different devices apart', () => {
    const delays = new Set(Array.from({ length: 50 }, () => backoffDelay(4, 1000, 60000)));
    expect(delays.size).toBeGreaterThan(40);
  });
});

describe('randomBetween', () => {
  it('stays within the range', () => {
    expect(randomBetween(2000, 30000, () => 0)).toBe(2000);
    expect(randomBetween(2000, 30000, () => 0.9999)).toBeLessThan(30000);
  });
});
