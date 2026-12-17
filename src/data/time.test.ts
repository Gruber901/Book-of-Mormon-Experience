import { describe, expect, it } from 'vitest';
import { activeOpacity, formatYear, isActive } from './time';

describe('time', () => {
  const r = { from: -600, to: -588 };

  it('isActive is inclusive and treats missing ranges as always active', () => {
    expect(isActive(r, -600)).toBe(true);
    expect(isActive(r, -588)).toBe(true);
    expect(isActive(r, -587)).toBe(false);
    expect(isActive(undefined, 1827)).toBe(true);
  });

  it('activeOpacity fades over the edges', () => {
    expect(activeOpacity(r, -595, 2)).toBe(1);
    expect(activeOpacity(r, -601, 2)).toBeCloseTo(0.5);
    expect(activeOpacity(r, -603, 2)).toBe(0);
    expect(activeOpacity(r, -587, 2)).toBeCloseTo(0.5);
  });

  it('formats years', () => {
    expect(formatYear(-600)).toBe('600 BC');
    expect(formatYear(34)).toBe('AD 34');
    expect(formatYear(-2200, true)).toBe('c. 2200 BC');
  });
});
