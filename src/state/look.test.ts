import { describe, expect, it } from 'vitest';
import { lookFor } from './look';

describe('era look', () => {
  it('is golden for the visit and the Era of Peace, cool from AD 201', () => {
    expect(lookFor(34, 'golden').mood).toBe('golden');
    expect(lookFor(200, 'golden').mood).toBe('golden');
    expect(lookFor(201, 'golden').mood).toBe('cool');
    expect(lookFor(385, 'cool').mood).toBe('cool');
    expect(lookFor(-600, undefined).mood).toBe('neutral');
    expect(lookFor(1827, undefined).mood).toBe('neutral');
  });

  it('goes dark for the three days of darkness', () => {
    expect(lookFor(34, 'golden', 'darkness').dark).toBe(1);
    expect(lookFor(34, 'golden', 'glory').dark).toBe(0);
  });
});
