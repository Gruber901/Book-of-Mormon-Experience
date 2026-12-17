import { describe, expect, it } from 'vitest';
import { enlargeAll, enlargeNewWorld, NW_CENTER, NW_SCALE } from './enlarge';

const km = (a: [number, number], b: [number, number]) =>
  Math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * Math.cos((NW_CENTER.lat * Math.PI) / 180));

describe('enlargeNewWorld', () => {
  it('scales distances on the land by NW_SCALE', () => {
    const a = enlargeNewWorld(8.6, -89.6), b = enlargeNewWorld(12, -89.2);
    expect(km(a, b) / km([8.6, -89.6], [12, -89.2])).toBeCloseTo(NW_SCALE, 5);
  });
  it('leaves the centre and the rest of the world alone', () => {
    expect(enlargeNewWorld(NW_CENTER.lat, NW_CENTER.lon)).toEqual([NW_CENTER.lat, NW_CENTER.lon]);
    expect(enlargeNewWorld(31.778, 35.235)).toEqual([31.778, 35.235]); // Jerusalem
    expect(enlargeNewWorld(43.0, -77.2)).toEqual([43.0, -77.2]); // New York
  });
  it('never folds: points further out stay further out', () => {
    let last = -1;
    for (let lat = NW_CENTER.lat; lat < NW_CENTER.lat + 35; lat += 0.25) {
      const d = km(enlargeNewWorld(lat, NW_CENTER.lon), [NW_CENTER.lat, NW_CENTER.lon]);
      expect(d).toBeGreaterThan(last);
      last = d;
    }
  });
  it('enlarges every lat/lon in a value, once, and New World framing distances', () => {
    const v = enlargeAll({ a: { lat: 8.6, lon: -89.6 }, list: [{ world: 'new', viewKm: 900, center: { lat: 12, lon: -89.2 } }] });
    expect([v.a.lat, v.a.lon]).toEqual(enlargeNewWorld(8.6, -89.6));
    expect(v.list[0].viewKm).toBeCloseTo(900 * NW_SCALE);
  });
});
