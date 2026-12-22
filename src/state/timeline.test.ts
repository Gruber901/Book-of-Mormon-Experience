import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { beatCount, beatDwell, journeyAt, neighbour, orderedIds, playDwell, scrubberLayout, stageStateAt, stepTime, tourNeighbour } from './timeline';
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
    // ...and is where N10's scene is, not ahead of it.
    const at = ship.drawn[ship.drawn.length - 1];
    expect(at.lat).toBeCloseTo(loc.get('the-great-waters')!.lat);
    expect(at.lon).toBeCloseTo(loc.get('the-great-waters')!.lon);
  });

  it('shows each stage in the state of the year', () => {
    const jerusalem = index.stages.find((s) => s.id === 'jerusalem')!;
    expect(stageStateAt(jerusalem, -599)?.appearance).toBe('city');
    expect(stageStateAt(jerusalem, -560)?.appearance).toBe('ruins');
    expect(stageStateAt(jerusalem, 34)).toBeUndefined();
  });
});

describe('beats in the tour', () => {
  const mk = (id: string, beats: number) => ({ id, kind: 'moment', beats: Array.from({ length: beats }, (_, i) => ({ id: `b${i}` })), teachings: [] }) as never;
  const steps = [mk('a', 0), mk('b', 3), mk('c', 0)];
  const ids = ['a', 'b', 'c'];

  it('steps through a moment\'s beats before the next step', () => {
    expect(tourNeighbour(ids, steps, 'a', 0, 1)).toEqual({ id: 'b', beat: 0 });
    expect(tourNeighbour(ids, steps, 'b', 0, 1)).toEqual({ id: 'b', beat: 1 });
    expect(tourNeighbour(ids, steps, 'b', 2, 1)).toEqual({ id: 'c', beat: 0 });
  });

  it('going back lands on the previous step\'s last beat', () => {
    expect(tourNeighbour(ids, steps, 'c', 0, -1)).toEqual({ id: 'b', beat: 2 });
    expect(tourNeighbour(ids, steps, 'b', 1, -1)).toEqual({ id: 'b', beat: 0 });
    expect(tourNeighbour(ids, steps, 'b', 0, -1)).toEqual({ id: 'a', beat: 0 });
    expect(tourNeighbour(ids, steps, 'a', 0, -1)).toBeNull();
  });

  it('counts a step without beats as one scene, and dwells less on each beat', () => {
    expect(beatCount(steps[0])).toBe(1);
    expect(beatCount(steps[1])).toBe(3);
    expect(beatDwell(steps[1], 0)).toBeLessThan(playDwell(steps[1]));
  });
});
