import { describe, expect, it } from 'vitest';
import { expandRef, formatRef, parseRef, RefError, spanLabel } from './refs';

const counts = { '1ne.3': 31, '1ne.4': 38, 'alma.43': 54, 'alma.44': 24 };

describe('parseRef', () => {
  it('parses single verse, range, chapter and cross-chapter forms', () => {
    expect(parseRef('1ne.3.7')).toEqual({ book: '1ne', startChapter: 3, startVerse: 7, endChapter: 3, endVerse: 7 });
    expect(parseRef('1ne.3.7-15')).toMatchObject({ endChapter: 3, endVerse: 15 });
    expect(parseRef('alma.43')).toMatchObject({ startVerse: null, endChapter: 43, endVerse: null });
    expect(parseRef('alma.43-44')).toMatchObject({ startChapter: 43, endChapter: 44, endVerse: null });
    expect(parseRef('1ne.3.29-4.3')).toMatchObject({ endChapter: 4, endVerse: 3 });
  });

  it('rejects bad refs', () => {
    for (const bad of ['1 Nephi 3:7', 'nope.1.1', '1ne.23.1', '1ne.3.0', '1ne.3.9-2', 'alma.44-43', 'alma.43-44.2']) {
      expect(() => parseRef(bad), bad).toThrow(RefError);
    }
  });
});

describe('expandRef', () => {
  it('expands ranges using verse counts', () => {
    expect(expandRef('1ne.3.7-9', counts)).toEqual(['1ne.3.7', '1ne.3.8', '1ne.3.9']);
    expect(expandRef('1ne.3', counts)).toHaveLength(31);
    expect(expandRef('1ne.3.30-4.2', counts)).toEqual(['1ne.3.30', '1ne.3.31', '1ne.4.1', '1ne.4.2']);
    expect(expandRef('alma.43-44', counts)).toHaveLength(78);
  });

  it('rejects verses past the end of a chapter', () => {
    expect(() => expandRef('1ne.3.30-40', counts)).toThrow(RefError);
  });
});

describe('formatRef', () => {
  it('formats labels', () => {
    expect(formatRef('1ne.3.7')).toBe('1 Ne. 3:7');
    expect(formatRef('1ne.3.7-15')).toBe('1 Ne. 3:7–15');
    expect(formatRef('alma.43-44', 'full')).toBe('Alma 43–44');
    expect(formatRef('1ne.3.29-4.3')).toBe('1 Ne. 3:29–4:3');
    expect(formatRef('hel.5')).toBe('Hel. 5');
  });
});

describe('spanLabel', () => {
  const c = { ...counts, '1ne.1': 20, '1ne.17': 55, '1ne.18': 25, '1ne.19': 24, '1ne.22': 31 };
  it('labels whole chapters, chapter ranges and verse spans', () => {
    expect(spanLabel(['1ne.1'], c)).toBe('1 Nephi 1');
    expect(spanLabel(['1ne.3', '1ne.4'], c)).toBe('1 Nephi 3–4');
    expect(spanLabel(['1ne.1.1-20'], c)).toBe('1 Nephi 1');
    expect(spanLabel(['1ne.1.1-19'], c)).toBe('1 Nephi 1:1–19');
    expect(spanLabel(['1ne.17', '1ne.18.1-4'], c)).toBe('1 Nephi 17:1–18:4');
    expect(spanLabel(['1ne.18.23-25', '1ne.19', '1ne.22'], c)).toBe('1 Nephi 18:23–22:31');
    expect(spanLabel(['1ne.19.9-10'], c)).toBe('1 Nephi 19:9–10');
    expect(spanLabel(['1ne.3', 'alma.43'], c)).toBe('1 Nephi 3; Alma 43');
  });
});
