import { describe, expect, it } from 'vitest';
import { chronologicalOrder, flashbackBanners, readingOrder, roughYears, uncoveredChapters, yearsBetween } from './steps';

const step = (id: string, year: number, ref: string, order = 0) => ({ id, title: id, year, order, refs: [ref] });

// A slice of the real storyboard, in no particular order.
const steps = [
  step('j1-tower', -2200, 'ether.1.1-43'),
  step('j12-last-war', -590, 'ether.14-15'),
  step('n1-lehis-vision', -600, '1ne.1'),
  step('n11-landing', -589, '1ne.18.23-25'),
  step('n9-ship', -590, '1ne.17', 1),
  step('z7-ammon-finds-limhi', -121, 'mosiah.7-8'),
  step('z1-zeniff', -200, 'omni.1.27-30'),
  step('z2-abinadi', -150, 'mosiah.11-17'),
  step('z6-benjamin', -124, 'mosiah.1-6'),
  step('m7-moroni-seals', 421, 'moro.10'),
  step('c5a-descent', 34, '3ne.11.1-12'),
  step('c5b-prints', 34, '3ne.11.13-17', 1),
];

describe('yearsBetween', () => {
  it('skips the missing year 0', () => {
    expect(yearsBetween(-1, 1)).toBe(1);
    expect(yearsBetween(-600, -590)).toBe(10);
    expect(yearsBetween(34, -6)).toBe(-39);
  });
});

describe('chronologicalOrder', () => {
  it('sorts by year then order, with the Jaredites first', () => {
    const ids = chronologicalOrder(steps).map((s) => s.id);
    expect(ids.slice(0, 3)).toEqual(['j1-tower', 'n1-lehis-vision', 'j12-last-war']);
    // Same year: the order field decides (J12 has order 0, N9 has order 1).
    expect(ids.indexOf('j12-last-war')).toBeLessThan(ids.indexOf('n9-ship'));
    expect(ids.indexOf('c5a-descent')).toBe(ids.indexOf('c5b-prints') - 1);
    expect(ids.at(-1)).toBe('m7-moroni-seals');
  });
});

describe('readingOrder', () => {
  it('follows the book: 1 Nephi first, Ether near the end', () => {
    const ids = readingOrder(steps).map((s) => s.id);
    expect(ids[0]).toBe('n1-lehis-vision');
    expect(ids.indexOf('j1-tower')).toBeGreaterThan(ids.indexOf('c5b-prints'));
    expect(ids.indexOf('j1-tower')).toBeLessThan(ids.indexOf('m7-moroni-seals'));
    // Mosiah 1–6 before 7–8 before 11–17, though Zeniff's record happens earlier.
    expect(ids.indexOf('z6-benjamin')).toBeLessThan(ids.indexOf('z7-ammon-finds-limhi'));
    expect(ids.indexOf('z7-ammon-finds-limhi')).toBeLessThan(ids.indexOf('z2-abinadi'));
  });
});

describe('flashbackBanners', () => {
  const banners = flashbackBanners(readingOrder(steps));

  it('labels the jump back into Zeniff\'s record', () => {
    // Reading order: ... Mosiah 7–8 (121 BC) → Mosiah 11–17 (150 BC).
    expect(banners.get('z2-abinadi')).toBe('Flashback: about 30 years earlier: z2-abinadi');
  });

  it('labels the Ether flashback with a rounded figure', () => {
    // 3 Ne 11 (AD 34) → Ether 1 (~2200 BC) is 2,233 years back.
    expect(banners.get('j1-tower')).toMatch(/^Flashback: about 2,200 years earlier/);
  });

  it('labels the jump forward out of Ether to Moroni 10', () => {
    expect(banners.get('m7-moroni-seals')).toMatch(/^Forward about 1,000 years/);
  });

  it('does not label ordinary forward steps', () => {
    expect(banners.has('c5b-prints')).toBe(false);
    expect(banners.has('n9-ship')).toBe(false);
  });

  it('skips one-year steps back unless authored', () => {
    const b = flashbackBanners([step('a', -121, 'mosiah.7'), step('b', -122, 'mosiah.8')]);
    expect(b.has('b')).toBe(false);
  });

  it('uses an authored banner when a step gives one', () => {
    const b = flashbackBanners([step('a', -121, 'mosiah.7'), { ...step('b', -200, 'mosiah.9'), flashback: 'The record of Zeniff' }]);
    expect(b.get('b')).toBe('The record of Zeniff');
  });
});

describe('roughYears', () => {
  it('rounds like a reader', () => {
    expect(roughYears(1)).toBe('1 year');
    expect(roughYears(13)).toBe('13 years');
    expect(roughYears(79)).toBe('about 80 years');
    expect(roughYears(2233)).toBe('about 2,200 years');
  });
});

describe('uncoveredChapters', () => {
  it('lists every chapter no step touches, expanding chapter ranges', () => {
    const missing = uncoveredChapters([{ refs: ['1ne.1', '1ne.3.29-5.2', 'alma.43-44'] }]);
    expect(missing).not.toContain('1ne.1');
    expect(missing).toContain('1ne.2');
    expect(missing).not.toContain('1ne.4');
    expect(missing).not.toContain('alma.44');
    expect(missing).toContain('moro.10');
  });
});
