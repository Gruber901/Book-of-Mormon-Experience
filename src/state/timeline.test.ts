import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { journeyAt, neighbour, orderedIds, playDwell, scrubberLayout, stageStateAt, stepTime } from './timeline';
import type { ContentIndex } from '../data/content';

// Uses the built index, like the app does (run `npm run build:content` first; `npm test` assumes it).
const index: ContentIndex = JSON.parse(readFileSync(join(__dirname, '..', '..', 'public', 'data', 'index.json'), 'utf8'));
const loc = new Map(index.locations.map((l) => [l.id, l.position]));
const resolve = (at: string | { lat: number; lon: number }) => (typeof at === 'string' ? loc.get(at) : at);

describe('timeline', () => {
  it('gives every step an equal slot and groups eras into bands', () => {
    const lay = scrubberLayout(index.steps, index.eras);
    expect(lay.slot).toBeCloseTo(1 / index.steps.length);
    expect(lay.bands[0].era.id).toBe('jaredites');
    expect(lay.bands[lay.bands.length - 1].era.id).toBe('coda');
    expect(lay.bands[lay.bands.length - 1].to).toBeCloseTo(1);
    expect(lay.indexAt(0.99999)).toBe(index.steps.length - 1);
    expect(lay.indexAt(0)).toBe(0);
  });

  it('tours in reading order by default and chronologically on request', () => {
    const reading = orderedIds('reading', index.steps, index.readingOrder);
    const chrono = orderedIds('chronological', index.steps, index.readingOrder);
    expect(reading[0]).toMatch(/^n1-/);
    expect(chrono[0]).toMatch(/^j1-/);
    expect(neighbour(reading, null, 1)).toBe(reading[0]);
    expect(neighbour(reading, reading[0], -1)).toBeNull();
    expect(neighbour(reading, reading[3], 1)).toBe(reading[4]);
    expect(neighbour(reading, reading[reading.length - 1], 1)).toBeNull();
  });

  it('waits longer on steps with a teaching', () => {
    const n3 = index.steps.find((s) => s.id === 'n3-plates-of-brass')!;
    expect(playDwell(n3)).toBeGreaterThan(playDwell({ ...n3, teachings: [] }));
  });

  it("draws Lehi's trail at 590 BC", () => {
    const T = stepTime({ year: -590 });
    const on = index.journeys.map((j) => journeyAt(j, T, resolve)).filter((x) => x !== null);
    const ids = on.map((x) => x.journey.id);
    expect(ids).toContain('lemuel-to-bountiful');
    expect(ids).toContain('lehis-ship');
    expect(ids).not.toContain('mormons-retreat');
    // The voyage is underway, not complete.
    const ship = on.find((x) => x.journey.id === 'lehis-ship')!;
    expect(ship.done).toBe(false);
    expect(ship.drawn.length).toBeGreaterThan(1);
  });

  it('shows each stage in the state of the year', () => {
    const jerusalem = index.stages.find((s) => s.id === 'jerusalem')!;
    expect(stageStateAt(jerusalem, -599)?.appearance).toBe('city');
    expect(stageStateAt(jerusalem, -560)?.appearance).toBe('ruins');
    expect(stageStateAt(jerusalem, 34)).toBeUndefined();
  });
});
