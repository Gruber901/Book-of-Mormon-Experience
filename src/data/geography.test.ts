// Checks the New World map against the text's internal geography (docs/geography.md).
// If you move a place or redraw the coast and one of these fails, the map no longer fits the text.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ROOT = join(__dirname, '..', '..');
type P = { lat: number; lon: number };
const loc: Record<string, P> = Object.fromEntries(
  readdirSync(join(ROOT, 'content', 'locations')).map((f) => {
    const l = parse(readFileSync(join(ROOT, 'content', 'locations', f), 'utf8'));
    return [l.id, l.position];
  }),
);
const nw = JSON.parse(readFileSync(join(ROOT, 'content', 'world', 'newworld.geojson'), 'utf8'));
const coast: [number, number][] = nw.features.find((f: { properties: { kind: string } }) => f.properties.kind === 'land').geometry.coordinates[0];
const sidon: [number, number][] = nw.features.find((f: { properties: { kind: string } }) => f.properties.kind === 'river').geometry.coordinates;

const km = (a: P, b: P) => Math.hypot((a.lon - b.lon) * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180), a.lat - b.lat) * 111.32;
const inside = (p: P, ring: [number, number][]) => {
  let r = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > p.lat) !== (yj > p.lat) && p.lon < xi + ((p.lat - yi) / (yj - yi)) * (xj - xi)) r = !r;
  }
  return r;
};
const toCoast = (p: P) => {
  let best = Infinity;
  for (let i = 0; i + 1 < coast.length; i++) {
    const a = { lon: coast[i][0], lat: coast[i][1] }, b = { lon: coast[i + 1][0], lat: coast[i + 1][1] };
    for (let t = 0; t <= 1; t += 0.05) best = Math.min(best, km(p, { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t }));
  }
  return best;
};
/** The Sidon's longitude at a latitude (it flows north, so latitude is monotonic). */
const sidonLonAt = (lat: number) => {
  for (let i = 0; i + 1 < sidon.length; i++) {
    const [x0, y0] = sidon[i], [x1, y1] = sidon[i + 1];
    if (lat >= y0 && lat <= y1) return x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0);
  }
  throw new Error(`the Sidon does not reach ${lat}`);
};
/** Width of the land at a latitude, between the west and east crossings of the coast. */
const widthAt = (lat: number) => {
  const xs: number[] = [];
  for (let i = 0; i + 1 < coast.length; i++) {
    const [x0, y0] = coast[i], [x1, y1] = coast[i + 1];
    if ((y0 > lat) !== (y1 > lat)) xs.push(x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0));
  }
  xs.sort((a, b) => a - b);
  return km({ lat, lon: xs[0] }, { lat, lon: xs[xs.length - 1] });
};

describe('the New World fits the text', () => {
  it('every New World place is on the land', () => {
    for (const [id, p] of Object.entries(loc)) if (p.lon < -80 && !id.startsWith('waters')) expect(inside(p, coast), id).toBe(true);
  });

  it('the narrow neck is about a day and a half across (Alma 22:32)', () => {
    const neck = loc['narrow-neck'];
    const w = widthAt(neck.lat);
    expect(w).toBeGreaterThan(35);
    expect(w).toBeLessThan(75);
    // ...and it is the narrowest place between the two lands.
    for (let lat = 7; lat <= 18; lat += 0.5) if (Math.abs(lat - neck.lat) > 0.6) expect(widthAt(lat)).toBeGreaterThan(w * 2);
  });

  it('the Sidon rises near Manti and flows north past Zarahemla (Alma 16:6; 2:15)', () => {
    expect(sidon[sidon.length - 1][1]).toBeGreaterThan(sidon[0][1]);
    expect(km(loc.manti, { lon: sidon[0][0], lat: sidon[0][1] })).toBeLessThan(60);
    expect(loc.zarahemla.lon).toBeLessThan(sidonLonAt(loc.zarahemla.lat)); // west bank
    for (const east of ['hill-amnihu', 'city-of-gideon', 'riplah']) expect(loc[east].lon, east).toBeGreaterThan(sidonLonAt(loc[east].lat));
    expect(loc.melek.lon).toBeLessThan(sidonLonAt(loc.melek.lat) - 0.5);
  });

  it('the land of Nephi lies south of the narrow strip, Zarahemla north of it (Alma 22:27)', () => {
    const strip = loc['narrow-strip-of-wilderness'].lat;
    for (const s of ['city-of-nephi', 'land-of-ishmael', 'middoni', 'waters-of-mormon', 'land-of-helam', 'land-of-first-inheritance']) expect(loc[s].lat, s).toBeLessThan(strip);
    for (const n of ['zarahemla', 'manti', 'city-of-moroni', 'antiparah', 'cumeni', 'city-bountiful']) expect(loc[n].lat, n).toBeGreaterThan(strip);
  });

  it('Ammonihah is about three days north of Melek (Alma 8:6)', () => {
    expect(loc.ammonihah.lat).toBeGreaterThan(loc.melek.lat);
    expect(km(loc.melek, loc.ammonihah)).toBeGreaterThan(60);
    expect(km(loc.melek, loc.ammonihah)).toBeLessThan(140);
  });

  it('Helam is twelve days from Zarahemla with flocks (Mosiah 24:25)', () => {
    const d = km(loc['land-of-helam'], loc.zarahemla);
    expect(d).toBeGreaterThan(180);
    expect(d).toBeLessThan(380);
  });

  it('coastal places are by the sea', () => {
    for (const id of ['land-of-first-inheritance', 'city-of-moroni', 'city-bountiful', 'west-sea-shipyard', 'city-of-teancum', 'ablom', 'land-of-joshua', 'mulek-landing', 'jershon', 'antionum']) {
      expect(toCoast(loc[id]), id).toBeLessThan(70);
    }
  });

  it('places in the land northward are north of the neck, Bountiful south of it', () => {
    const neck = loc['narrow-neck'].lat;
    for (const id of ['desolation', 'moron', 'hill-shim', 'hill-ramah', 'city-of-teancum', 'ablom', 'libs-city']) expect(loc[id].lat, id).toBeGreaterThan(neck);
    for (const id of ['city-bountiful', 'land-bountiful', 'west-sea-shipyard']) expect(loc[id].lat, id).toBeLessThan(neck);
  });

  it('Jershon joins Bountiful on its south; Antionum is south of Jershon (Alma 27:22; 31:3)', () => {
    expect(loc.jershon.lat).toBeLessThan(loc['city-bountiful'].lat);
    expect(loc.antionum.lat).toBeLessThan(loc.jershon.lat);
  });
});
