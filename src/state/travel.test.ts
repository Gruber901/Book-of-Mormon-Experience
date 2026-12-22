import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ContentIndex } from '../data/content';
import { cameraBetween } from './actions';
import { routeFlight } from '../camera/view';

// Uses the built index, like the app does (`npm test` builds content first).
const index: ContentIndex = JSON.parse(readFileSync(join(__dirname, '..', '..', 'public', 'data', 'index.json'), 'utf8'));
const step = (id: string) => index.steps.find((s) => s.id === id)!;
const move = (a: string, b: string, fromBeat = 0, toBeat = 0) => cameraBetween(index, { step: step(a), beat: fromBeat }, step(b), toBeat);

describe('journey travel', () => {
  it('follows the trail between places in 1 Nephi', () => {
    // Jerusalem → valley of Lemuel happens between N2's first two beats.
    expect(move('n1-lehis-vision', 'n2-into-the-wilderness').route).toBeUndefined();
    expect(move('n2-into-the-wilderness', 'n2-into-the-wilderness', 0, 1).route?.points.length).toBe(4);
    for (const [a, b] of [
      ['n5-tree-of-life', 'n7-the-broken-bow'], // valley of Lemuel → the mountain camp (scrubbing past N6)
      ['n6-the-liahona', 'n7-the-broken-bow'], // valley of Lemuel → the mountain camp
      ['n8-nahom', 'n9-the-ship'], // Nahom → Bountiful
      ['n9-the-ship', 'n10-the-crossing'], // Bountiful → the great waters
      ['n10-the-crossing', 'n11-the-promised-land'], // the great waters → the land of first inheritance
    ]) {
      const t = move(a, b);
      expect(t.route, `${a} → ${b}`).toBeDefined();
      expect(t.route!.points.length).toBeGreaterThanOrEqual(2);
      // Time only moves forward along the route.
      t.route!.times.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(t.route!.times[i]));
    }
    // The ship sails to the storm, then on from there to the land of first inheritance.
    const place = (id: string) => index.locations.find((l) => l.id === id)!.position;
    const sea = move('n9-the-ship', 'n10-the-crossing').route!;
    expect(sea.points[sea.points.length - 1]).toEqual(place('the-great-waters'));
    const land = move('n10-the-crossing', 'n11-the-promised-land').route!;
    expect(land.points[0]).toEqual(place('the-great-waters'));
    expect(land.points[land.points.length - 1]).toEqual(place('land-of-first-inheritance'));
    // ...and the crossing's own view looks over the Pacific, not back across the globe.
    expect(Math.abs(move('n9-the-ship', 'n10-the-crossing').at.lon)).toBeGreaterThan(90);
  });

  it('flies as before when no trail links the places', () => {
    expect(move('n2-into-the-wilderness', 'n2-into-the-wilderness', 1, 0).route).toBeUndefined(); // backwards
    expect(move('n1-lehis-vision', 'n11-the-promised-land').route).toBeUndefined(); // a long jump
    expect(move('n3-plates-of-brass', 'n2-into-the-wilderness', 0, 3).route).toBeUndefined(); // back a step
    expect(move('n2-into-the-wilderness', 'n1-lehis-vision', 3, 0).route).toBeUndefined();
  });

  it('travels at a steady pace and runs time along', () => {
    const route = move('n2-into-the-wilderness', 'n2-into-the-wilderness', 0, 1).route!;
    const v = { focus: route.points[0], distanceKm: 2, tilt: 50, heading: 0 };
    const f = routeFlight(v, route, { ...v, focus: route.points[route.points.length - 1] });
    const times = [0, 0.25, 0.5, 0.75, 0.999].map((t) => f.timeAt(t));
    times.slice(1).forEach((x, i) => expect(x).toBeGreaterThanOrEqual(times[i]));
    expect(f.timeAt(0)).toBe(route.times[0]);
    expect(f.timeAt(1)).toBe(route.times[route.times.length - 1]);
    expect(f.at(1).focus.lat).toBeCloseTo(route.points[route.points.length - 1].lat, 3);
  });
});
