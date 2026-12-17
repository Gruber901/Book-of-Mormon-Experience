import { describe, expect, it } from 'vitest';
import { Lru } from './lru';

describe('Lru', () => {
  it('evicts the least recently used entry and reports it', () => {
    const gone: string[] = [];
    const lru = new Lru<string, number>(2, (_, k) => gone.push(k));
    lru.set('a', 1);
    lru.set('b', 2);
    expect(lru.get('a')).toBe(1); // a is now the most recent
    lru.set('c', 3);
    expect(gone).toEqual(['b']);
    expect(lru.keys()).toEqual(['a', 'c']);
  });

  it('replacing a key refreshes it without evicting', () => {
    const lru = new Lru<string, number>(2);
    lru.set('a', 1);
    lru.set('b', 2);
    lru.set('a', 3);
    expect(lru.size).toBe(2);
    expect(lru.keys()).toEqual(['b', 'a']);
  });
});
