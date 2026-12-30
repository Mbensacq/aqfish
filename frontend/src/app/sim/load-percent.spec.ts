import { describe, expect, it } from 'vitest';

import { loadPercent } from './load-percent';

describe('loadPercent (#1341)', () => {
  it('arrondit au plus proche jusqu’à la capacité', () => {
    expect(loadPercent(0)).toBe(0);
    expect(loadPercent(0.354)).toBe(35);
    expect(loadPercent(0.996)).toBe(100);
    expect(loadPercent(1)).toBe(100);
  });

  it('au-delà de la capacité, jamais moins de 101 %', () => {
    expect(loadPercent(1.0001)).toBe(101);
    expect(loadPercent(1.004)).toBe(101);
    expect(loadPercent(1.005)).toBe(101);
    expect(loadPercent(1.5)).toBe(150);
  });
});
