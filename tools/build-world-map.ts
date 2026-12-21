// Builds the globe's map data from editable sources:
//   content/world/source/ne_*.geojson    Natural Earth land, lakes, rivers (public domain)
//   content/world/newworld.geojson       the imagined New World: coast, lake, Sidon, regions, relief shapes
//   content/world/old-world-relief.json  hand-made relief and biome masks for the real world
// and writes, to public/world/:
//   globe.png / globe-real.png     2048×1024 equirectangular data maps (imagined New World / real Americas)
//   detail.png                     1536×2304 New World detail patch (see DETAIL in meta.json)
//   minimap-old.png / -new.png     regional pictures for the mini map (src/ui/miniMaps.ts)
//   lines.json                     coastlines and rivers as [lon, lat] polylines
//   meta.json                      bounds and channel encoding
// and docs/geography-map.svg, the labelled map that docs/geography.md shows.
//
// Data map channels: R = land elevation (0..255; 0 = water), G = distance from the coast over water
// (0..255 = 0..OCEAN_KM km), B = biome index (src/globe/biomes.ts), A = 255.
// Run: npm run build:world
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { parse as parseYaml } from 'yaml';
import { BIOME } from '../src/globe/biomes';
import { BIOME_COLORS, OCEAN_BANDS } from '../src/style/palette';
import { aspectOf, MINI_MAPS } from '../src/ui/miniMaps';
import { enlargeNewWorld, NW_CENTER, NW_SCALE } from '../src/globe/enlarge';

const ROOT = process.cwd();
const SRC = join(ROOT, 'content', 'world');
const OUT = join(ROOT, 'public', 'world');
const KM_PER_DEG = 111.32;
const OCEAN_KM = 1200;

type LL = [number, number]; // [lat, lon]
type Ring = [number, number][]; // [lon, lat] (GeoJSON order)
interface Bounds { lat0: number; lat1: number; lon0: number; lon1: number }
const GLOBE: Bounds = { lat0: -90, lat1: 90, lon0: -180, lon1: 180 };
// The New World detail patch covers the enlarged land (src/globe/enlarge.ts) with an ocean margin.
const DETAIL: Bounds = { lat0: -8, lat1: 30, lon0: -103, lon1: -77 };

// ---------------------------------------------------------------- sources
const readJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const ne = (name: string) => readJson(join(SRC, 'source', `${name}.geojson`));
// The New World is authored at true size and drawn enlarged (src/globe/enlarge.ts).
const nw = enlargeGeo(readJson(join(SRC, 'newworld.geojson')));
function enlargeGeo<T>(g: T): T {
  const walk = (a: unknown): void => {
    if (!Array.isArray(a)) return;
    if (typeof a[0] === 'number' && typeof a[1] === 'number') {
      const [lat, lon] = enlargeNewWorld(a[1], a[0]);
      a[0] = lon;
      a[1] = lat;
    } else a.forEach(walk);
  };
  for (const f of (g as { features: { geometry: { coordinates: unknown } }[] }).features) walk(f.geometry.coordinates);
  return g;
}
const relief = readJson(join(SRC, 'old-world-relief.json'));

function polygonsOf(geom: { type: string; coordinates: unknown }): Ring[][] {
  if (geom.type === 'Polygon') return [geom.coordinates as Ring[]];
  if (geom.type === 'MultiPolygon') return geom.coordinates as Ring[][];
  return [];
}
function linesOf(geom: { type: string; coordinates: unknown }): Ring[] {
  if (geom.type === 'LineString') return [geom.coordinates as Ring];
  if (geom.type === 'MultiLineString') return geom.coordinates as Ring[];
  return [];
}

/** The Americas are replaced by the imagined New World; Greenland, Hawaii and Polynesia stay. */
function isAmericas(poly: Ring[]): boolean {
  const outer = poly[0];
  let lon = 0, lat = 0;
  for (const [x, y] of outer) { lon += x; lat += y; }
  lon /= outer.length; lat /= outer.length;
  if (lon < -170 || lon > -25 || lat < -60) return false;
  if (lat > 59 && lon > -75) return false; // Greenland and Iceland's neighbours
  if (lon < -120 && lat < 30) return false; // Hawaii and Polynesia
  return true;
}

const landPolys = ne('ne_50m_land').features.flatMap((f: { geometry: never }) => polygonsOf(f.geometry));
const oldWorldLand = landPolys.filter((p: Ring[]) => !isAmericas(p));
const lakes = ne('ne_50m_lakes').features
  .filter((f: { properties: { scalerank: number } }) => f.properties.scalerank <= 4)
  .flatMap((f: { geometry: never }) => polygonsOf(f.geometry));
const oldWorldLakes = lakes.filter((p: Ring[]) => !isAmericas(p));
const riverFeatures = ne('ne_50m_rivers_lake_centerlines').features.filter(
  (f: { properties: { scalerank: number; featurecla: string } }) => f.properties.scalerank <= 5 && f.properties.featurecla !== 'Lake Centerline',
);
const allRivers: Ring[] = riverFeatures.flatMap((f: { geometry: never }) => linesOf(f.geometry));
const inAmericasBand = (l: Ring) => l.every(([x, y]) => x > -170 && x < -25 && y > -60);
const oldWorldRivers = allRivers.filter((l) => !inAmericasBand(l));

const nwFeat = (kind: string) => nw.features.filter((f: { properties: { kind: string } }) => f.properties.kind === kind);
const rough = nw.roughen ?? { maxSegmentKm: 6, amplitude: 0.3 };
const nwLand: Ring[][] = nwFeat('land').flatMap((f: { geometry: never }) => polygonsOf(f.geometry)).map((p: Ring[]) => p.map((r) => roughen(r, rough.maxSegmentKm, rough.amplitude)));
const nwLakes: Ring[][] = nwFeat('lake').flatMap((f: { geometry: never }) => polygonsOf(f.geometry)).map((p: Ring[]) => p.map((r) => roughen(r, rough.maxSegmentKm, rough.amplitude * 0.7)));

/**
 * Deterministic midpoint displacement: splits every edge until it is shorter than maxKm, pushing each new
 * midpoint sideways by up to `amp` × the edge length. The noise depends only on the coordinates, so the same
 * source always gives the same coast, and the authored vertices never move.
 */
function roughen(ring: Ring, maxKm: number, amp: number): Ring {
  const out: Ring = [];
  const km = (a: [number, number], b: [number, number]) => Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * KM_PER_DEG;
  const split = (a: [number, number], b: [number, number], depth: number) => {
    const len = km(a, b);
    if (len <= maxKm || depth > 12) { out.push(a); return; }
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const n = hash(Math.round(mx * 9973), Math.round(my * 7919)) - 0.5;
    const nx = -(b[1] - a[1]), ny = b[0] - a[0]; // perpendicular (lon/lat units)
    const m: [number, number] = [mx + nx * n * amp, my + ny * n * amp];
    split(a, m, depth + 1);
    split(m, b, depth + 1);
  };
  for (let i = 0; i + 1 < ring.length; i++) split(ring[i], ring[i + 1], 0);
  out.push(ring[ring.length - 1]);
  return out;
}
const nwRivers: Ring[] = nwFeat('river').flatMap((f: { geometry: never }) => linesOf(f.geometry));
const nwRegions = new Map<string, Ring>(nwFeat('region').map((f: { properties: { id: string }; geometry: { coordinates: Ring[] } }) => [f.properties.id, f.geometry.coordinates[0]]));
const nwRelief = nwFeat('relief') as { properties: { shape: string; name: string; height: number; widthKm?: number }; geometry: { type: string; coordinates: unknown } }[];

// ---------------------------------------------------------------- raster helpers
class Grid {
  readonly n: number;
  constructor(readonly w: number, readonly h: number, readonly b: Bounds) { this.n = w * h; }
  lon(x: number) { return this.b.lon0 + ((x + 0.5) / this.w) * (this.b.lon1 - this.b.lon0); }
  lat(y: number) { return this.b.lat1 - ((y + 0.5) / this.h) * (this.b.lat1 - this.b.lat0); }
  x(lon: number) { return ((lon - this.b.lon0) / (this.b.lon1 - this.b.lon0)) * this.w - 0.5; }
  y(lat: number) { return ((this.b.lat1 - lat) / (this.b.lat1 - this.b.lat0)) * this.h - 0.5; }
  kmX(y: number) { return Math.max(0.5, Math.cos((this.lat(y) * Math.PI) / 180) * KM_PER_DEG * ((this.b.lon1 - this.b.lon0) / this.w)); }
  kmY() { return KM_PER_DEG * ((this.b.lat1 - this.b.lat0) / this.h); }
  /** Pixel rows/cols covering a lat/lon box, clamped. */
  box(latMin: number, latMax: number, lonMin: number, lonMax: number) {
    const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
    return {
      x0: clamp(Math.floor(this.x(lonMin)), this.w - 1), x1: clamp(Math.ceil(this.x(lonMax)), this.w - 1),
      y0: clamp(Math.floor(this.y(latMax)), this.h - 1), y1: clamp(Math.ceil(this.y(latMin)), this.h - 1),
    };
  }
}

/** Even-odd scanline fill of one polygon (outer ring + holes) into a mask. */
function fillPolygon(g: Grid, rings: Ring[], mask: Uint8Array, value = 1) {
  let latMin = 90, latMax = -90;
  for (const r of rings) for (const [, la] of r) { latMin = Math.min(latMin, la); latMax = Math.max(latMax, la); }
  const { y0, y1 } = g.box(latMin, latMax, g.b.lon0, g.b.lon1);
  const xs: number[] = [];
  for (let y = y0; y <= y1; y++) {
    const lat = g.lat(y);
    xs.length = 0;
    for (const r of rings) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > lat) !== (yj > lat)) xs.push(g.x(xi + ((lat - yi) / (yj - yi)) * (xj - xi)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(xs[k])), b = Math.min(g.w - 1, Math.floor(xs[k + 1]));
      for (let x = a; x <= b; x++) mask[y * g.w + x] = value;
    }
  }
}

function pointInRing(lat: number, lon: number, r: Ring): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > lat) !== (yj > lat) && lon < xi + ((lat - yi) / (yj - yi)) * (xj - xi)) inside = !inside;
  }
  return inside;
}

/** Distance in km from a point to a polyline of [lat, lon] (local flat approximation). */
function distToPath(lat: number, lon: number, path: LL[]): number {
  const kx = Math.cos((lat * Math.PI) / 180) * KM_PER_DEG, ky = KM_PER_DEG;
  if (path.length === 1) return Math.hypot((lon - path[0][1]) * kx, (lat - path[0][0]) * ky);
  let best = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const ax = path[i][1] * kx, ay = path[i][0] * ky, bx = path[i + 1][1] * kx, by = path[i + 1][0] * ky;
    const px = lon * kx, py = lat * ky;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
  }
  return best;
}

/** Chamfer distance (km) from every pixel to the nearest pixel where `target` is set. */
function distanceTo(g: Grid, target: (i: number) => boolean): Float32Array {
  const d = new Float32Array(g.n).fill(1e9);
  for (let i = 0; i < g.n; i++) if (target(i)) d[i] = 0;
  const ky = g.kmY();
  for (let y = 0; y < g.h; y++) {
    const kx = g.kmX(y), kd = Math.hypot(kx, ky);
    for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + kx);
      if (y > 0) {
        v = Math.min(v, d[i - g.w] + ky);
        if (x > 0) v = Math.min(v, d[i - g.w - 1] + kd);
        if (x < g.w - 1) v = Math.min(v, d[i - g.w + 1] + kd);
      }
      d[i] = v;
    }
  }
  for (let y = g.h - 1; y >= 0; y--) {
    const kx = g.kmX(y), kd = Math.hypot(kx, ky);
    for (let x = g.w - 1; x >= 0; x--) {
      const i = y * g.w + x;
      let v = d[i];
      if (x < g.w - 1) v = Math.min(v, d[i + 1] + kx);
      if (y < g.h - 1) {
        v = Math.min(v, d[i + g.w] + ky);
        if (x < g.w - 1) v = Math.min(v, d[i + g.w + 1] + kd);
        if (x > 0) v = Math.min(v, d[i + g.w - 1] + kd);
      }
      d[i] = v;
    }
  }
  return d;
}

/** Deterministic value noise, coordinates in km. */
function hash(ix: number, iy: number) {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(lat: number, lon: number, scaleKm: number, octaves: number) {
  const x = (lon * Math.cos((lat * Math.PI) / 180) * KM_PER_DEG) / scaleKm, y = (lat * KM_PER_DEG) / scaleKm;
  let v = 0, amp = 0.5, f = 1, norm = 0;
  for (let o = 0; o < octaves; o++) { v += amp * vnoise(x * f, y * f); norm += amp; amp *= 0.5; f *= 2.1; }
  return v / norm; // 0..1
}
const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

// ---------------------------------------------------------------- relief shapes
interface Shape { kind: 'ridge' | 'plateau' | 'basin' | 'valley' | 'peak'; height: number; widthKm: number; path: LL[]; ring?: Ring; americas?: boolean; nw?: boolean }
const toRing = (poly: LL[]): Ring => poly.map(([la, lo]) => [lo, la]);
const shapes: Shape[] = [
  ...relief.ridges.map((r: { height: number; widthKm: number; path: LL[]; americas?: boolean }) => ({ kind: 'ridge', height: r.height, widthKm: r.widthKm, path: r.path, americas: r.americas })),
  ...relief.plateaus.map((p: { height: number; polygon: LL[]; americas?: boolean }) => ({ kind: 'plateau', height: p.height, widthKm: 140, path: [...p.polygon, p.polygon[0]], ring: toRing(p.polygon), americas: p.americas })),
  ...nwRelief.map((f) => {
    const s = f.properties.shape as Shape['kind'];
    const coords = f.geometry.coordinates;
    const path: LL[] =
      f.geometry.type === 'Point' ? [[(coords as number[])[1], (coords as number[])[0]]]
      : f.geometry.type === 'LineString' ? (coords as Ring).map(([lo, la]) => [la, lo] as LL)
      : (coords as Ring[])[0].map(([lo, la]) => [la, lo] as LL);
    return { kind: s, height: f.properties.height, widthKm: (f.properties.widthKm ?? 90) * NW_SCALE, path, ring: f.geometry.type === 'Polygon' ? (coords as Ring[])[0] : undefined, nw: true };
  }),
];
const masks = (list: { polygon: LL[]; americas?: boolean; name: string }[]) => list.map((m) => ({ ...m, ring: toRing(m.polygon) }));
const deserts = masks(relief.deserts);
const lush = masks(relief.lush);

function shapeBox(s: Shape) {
  let a = 90, b = -90, c = 180, d = -180;
  for (const [la, lo] of s.path) { a = Math.min(a, la); b = Math.max(b, la); c = Math.min(c, lo); d = Math.max(d, lo); }
  const padLat = (s.widthKm * 1.2) / KM_PER_DEG, padLon = padLat / Math.max(0.2, Math.cos(((a + b) / 2) * (Math.PI / 180)));
  return [a - padLat, b + padLat, c - padLon, d + padLon];
}

// ---------------------------------------------------------------- the map
interface MapOut { g: Grid; data: Uint8Array }

function buildMap(g: Grid, opts: { real: boolean }): MapOut {
  const land = new Uint8Array(g.n);
  for (const p of opts.real ? landPolys : oldWorldLand) fillPolygon(g, p, land, 1);
  if (!opts.real) for (const p of nwLand) fillPolygon(g, p, land, 2); // 2 = New World
  for (const p of opts.real ? lakes : oldWorldLakes) fillPolygon(g, p, land, 0);
  if (!opts.real) for (const p of nwLakes) fillPolygon(g, p, land, 0);

  const seaDist = distanceTo(g, (i) => land[i] > 0); // over water: km to land
  const inland = distanceTo(g, (i) => land[i] === 0); // over land: km to water

  // Relief: max of shape contributions over a base that rises inland.
  const relief = new Float32Array(g.n);
  const basinMix = new Float32Array(g.n); // NW basins/valleys pull elevation down
  const basinTo = new Float32Array(g.n).fill(1);
  for (const s of shapes) {
    if (s.americas && !opts.real) continue;
    if (s.nw && opts.real) continue;
    const [la0, la1, lo0, lo1] = shapeBox(s);
    if (la1 < g.b.lat0 || la0 > g.b.lat1 || lo1 < g.b.lon0 || lo0 > g.b.lon1) continue;
    const { x0, x1, y0, y1 } = g.box(la0, la1, lo0, lo1);
    for (let y = y0; y <= y1; y++) {
      const lat = g.lat(y);
      for (let x = x0; x <= x1; x++) {
        const i = y * g.w + x;
        if (!land[i]) continue;
        const lon = g.lon(x);
        // Domain warp: wobble the distance so ranges and plateau edges never run ruler-straight.
        const d = Math.max(0, distToPath(lat, lon, s.path) + (fbm(lat - 3, lon + 5, 90, 3) - 0.5) * s.widthKm * 0.9);
        let v = 0;
        if (s.kind === 'ridge' || s.kind === 'peak') {
          // Width and height wander along the range, and ridged noise breaks the crest into peaks.
          const wv = s.widthKm * (0.7 + 0.6 * fbm(lat, lon, 220, 2));
          const t = smooth(1 - d / wv);
          const crest = 1 - Math.abs(fbm(lat, lon, 45, 3) * 2 - 1);
          v = s.height * t * (0.55 + 0.3 * fbm(lat + 40, lon, 300, 2) + 0.35 * crest * t);
        }
        else if (s.kind === 'plateau' || s.kind === 'basin') {
          const inside = pointInRing(lat + (fbm(lat, lon, 120, 3) - 0.5) * 0.9, lon + (fbm(lat + 7, lon, 120, 3) - 0.5) * 0.9, s.ring!);
          const t = smooth(inside ? 0.5 + d / s.widthKm / 2 : 0.5 - d / s.widthKm / 2);
          if (s.kind === 'plateau') v = s.height * t;
          else if (t > basinMix[i]) { basinMix[i] = t; basinTo[i] = s.height; }
        } else if (s.kind === 'valley') {
          const t = smooth(1 - d / s.widthKm);
          if (t > basinMix[i]) { basinMix[i] = t; basinTo[i] = s.height; }
        }
        if (v > relief[i]) relief[i] = v;
      }
    }
  }

  // Biome masks.
  const desertCore = new Uint8Array(g.n), desertEdge = new Uint8Array(g.n), lushMask = new Uint8Array(g.n);
  for (const m of deserts) {
    if (m.americas && !opts.real) continue;
    const tmp = new Uint8Array(g.n);
    fillPolygon(g, [m.ring], tmp, 1);
    for (let i = 0; i < g.n; i++) if (tmp[i]) desertCore[i] = 1;
  }
  const fromDesert = distanceTo(g, (i) => desertCore[i] === 1);
  const toDesertEdge = distanceTo(g, (i) => desertCore[i] === 0);
  for (let i = 0; i < g.n; i++) if ((desertCore[i] && toDesertEdge[i] < 90) || (!desertCore[i] && fromDesert[i] < 140)) desertEdge[i] = 1;
  lush.forEach((m, k) => fillPolygon(g, [m.ring], lushMask, k === 0 ? 1 : 2)); // 1 = green coast, 2 = river plain

  const riverMask = new Uint8Array(g.n);
  for (const l of opts.real ? allRivers : oldWorldRivers) drawLine(g, l, riverMask);
  const riverNear = distanceTo(g, (i) => riverMask[i] === 1);

  const data = new Uint8Array(g.n * 4);
  const sidon: LL[] = nwRivers[0]?.map(([lo, la]) => [la, lo]) ?? [];
  for (let y = 0; y < g.h; y++) {
    const lat = g.lat(y);
    for (let x = 0; x < g.w; x++) {
      const i = y * g.w + x, o = i * 4, lon = g.lon(x);
      data[o + 3] = 255;
      if (!land[i]) {
        data[o + 1] = Math.min(255, Math.round((seaDist[i] / OCEAN_KM) * 255));
        data[o + 2] = BIOME.water;
        continue;
      }
      const hills = Math.pow(fbm(lat + 13, lon - 7, 180, 5), 1.6) * 0.32;
      const base = 0.03 + 0.08 * Math.min(1, inland[i] / 400) + hills * smooth(inland[i] / 60);
      let e = base + relief[i] * (1 - base);
      e = e + (basinTo[i] - e) * basinMix[i] * (e > basinTo[i] ? 1 : 0);
      const n = fbm(lat, lon, 260, 4) - 0.5;
      e += n * 0.09 * (0.35 + relief[i]);
      if (g.w > 2048 || g.b !== GLOBE) e += (fbm(lat, lon, 18, 3) - 0.5) * 0.04;
      e = Math.max(0.02, Math.min(1, e));
      data[o] = Math.max(1, Math.round(e * 255));
      data[o + 2] = land[i] === 2 ? newWorldBiome(lat, lon, e, inland[i], sidon) : oldWorldBiome(lat, lon, e, i);
    }
  }
  return { g, data };

  function oldWorldBiome(lat: number, lon: number, e: number, i: number): number {
    const a = Math.abs(lat + (fbm(lat, lon, 500, 3) - 0.5) * 14); // wandering climate bands
    const n = fbm(lat, lon, 160, 4);
    if (lat < -60 || a > 72 || (lat > 60 && lon > -75 && lon < -10) || e > 0.84) return BIOME.snow;
    if (e > 0.56) return BIOME.mountain;
    if (lushMask[i] === 1) return BIOME.jungle;
    if (lushMask[i] === 2 || (riverNear[i] < 25 && (desertCore[i] || desertEdge[i]))) return BIOME.valley;
    if (desertCore[i] && !desertEdge[i]) return BIOME.desert;
    if (desertEdge[i]) return BIOME.steppe;
    if (inland[i] < 14 && e < 0.12 && a < 45) return BIOME.sand;
    if (a < 11) return e > 0.42 ? BIOME.jungleHighland : BIOME.jungle;
    if (a < 24) return n > 0.55 ? BIOME.steppe : BIOME.hills;
    if (a < 42) return n > 0.58 ? BIOME.fields : BIOME.hills;
    if (a < 58) return n > 0.6 ? BIOME.fields : BIOME.forest;
    if (a < 64) return BIOME.forest;
    return BIOME.tundra;
  }
}

const EAST_JUNGLE_LON = NW_CENTER.lon + (-88.4 - NW_CENTER.lon) * NW_SCALE;
const NORTH_STEPPE_LAT = NW_CENTER.lat + (18.5 - NW_CENTER.lat) * NW_SCALE;
/** Biomes of the imagined New World, by its regions (docs/geography.md). */
function newWorldBiome(lat: number, lon: number, e: number, inlandKm: number, sidon: LL[]): number {
  // Sizes and lines here are authored at true size and scaled with the land (src/globe/enlarge.ts).
  const n = fbm(lat, lon, 35 * NW_SCALE, 4);
  // Jitter the region test so borders between biomes wander instead of following straight lines.
  const jit = 1.4 * NW_SCALE, js = 60 * NW_SCALE;
  const jl = lat + (fbm(lat, lon, js, 4) - 0.5) * jit, jo = lon + (fbm(lat + 9, lon, js, 4) - 0.5) * jit;
  if (e > 0.64) return BIOME.mountain;
  if (inlandKm < 7 && e < 0.16) return BIOME.sand;
  const inRegion = (id: string) => { const r = nwRegions.get(id); return r ? pointInRing(jl, jo, r) : false; };
  if (inRegion('narrow-strip-of-wilderness')) return e > 0.45 ? BIOME.jungleHighland : BIOME.jungle;
  if (inRegion('land-of-nephi')) return e > 0.5 ? BIOME.jungleHighland : e > 0.3 ? (n > 0.55 ? BIOME.fields : BIOME.hills) : BIOME.jungle;
  if (inRegion('land-of-zarahemla')) {
    if (sidon.length && distToPath(lat, lon, sidon) < 28 * NW_SCALE) return BIOME.valley;
    if (jo > EAST_JUNGLE_LON) return BIOME.jungle;
    return n > 0.5 ? BIOME.fields : BIOME.hills;
  }
  if (inRegion('land-bountiful')) return BIOME.jungle;
  if (inRegion('land-of-desolation')) return n > 0.45 ? BIOME.steppe : BIOME.hills;
  if (jl > NORTH_STEPPE_LAT) return n > 0.4 ? BIOME.steppe : BIOME.hills;
  return n > 0.62 ? BIOME.fields : BIOME.hills;
}

function drawLine(g: Grid, line: Ring, mask: Uint8Array) {
  for (let k = 0; k + 1 < line.length; k++) {
    const [ax, ay] = [g.x(line[k][0]), g.y(line[k][1])];
    const [bx, by] = [g.x(line[k + 1][0]), g.y(line[k + 1][1])];
    if (Math.abs(bx - ax) > g.w / 2) continue; // antimeridian
    const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) + 1;
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(ax + ((bx - ax) * s) / steps), y = Math.round(ay + ((by - ay) * s) / steps);
      if (x >= 0 && y >= 0 && x < g.w && y < g.h) mask[y * g.w + x] = 1;
    }
  }
}

/**
 * Majority filter on the biome channel of land pixels: removes single-pixel speckle so biomes read as
 * painted patches (style bible: Terrain biomes). Water pixels and the other channels are untouched.
 */
function smoothBiomes({ g, data }: MapOut, passes = 2) {
  const counts = new Uint8Array(32);
  for (let pass = 0; pass < passes; pass++) {
    const src = data.slice();
    for (let y = 0; y < g.h; y++)
      for (let x = 0; x < g.w; x++) {
        const i = (y * g.w + x) * 4;
        if (src[i] === 0) continue;
        counts.fill(0);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = (x + dx + g.w) % g.w;
            if (yy < 0 || yy >= g.h) continue;
            const j = (yy * g.w + xx) * 4;
            if (src[j] > 0) counts[src[j + 2]] += dx === 0 && dy === 0 ? 2 : 1;
          }
        let best = src[i + 2];
        for (let b = 0; b < counts.length; b++) if (counts[b] > counts[best]) best = b;
        data[i + 2] = best;
      }
  }
}

function writePng(file: string, map: MapOut) {
  smoothBiomes(map);
  const { g, data } = map;
  const png = new PNG({ width: g.w, height: g.h });
  png.data = Buffer.from(data);
  writeFileSync(file, PNG.sync.write(png, { colorType: 6 }));
  return `${file.replace(ROOT, '').replaceAll('\\', '/')} (${g.w}×${g.h}, ${(readFileSync(file).length / 1024).toFixed(0)} KB)`;
}

/** A mini map picture (src/ui/MiniMap.tsx): one region, painted in the biome colours and sea bands. */
function writeMiniMap(file: string, map: MapOut) {
  smoothBiomes(map);
  const { g, data } = map;
  const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const biomes = BIOME_COLORS.map(hex);
  const png = new PNG({ width: g.w, height: g.h });
  for (let i = 0; i < g.n; i++) {
    const o = i * 4, km = (data[o + 1] / 255) * OCEAN_KM;
    const c = data[o] ? biomes[data[o + 2]] : hex(OCEAN_BANDS.slice(1).reduce((c, b) => (km >= b.fromKm ? b.color : c), OCEAN_BANDS[1].color));
    png.data.set([...c, 255], o);
  }
  writeFileSync(file, PNG.sync.write(png));
  return `${file.replace(ROOT, '').replaceAll('\\', '/')} (${g.w}×${g.h})`;
}

// ---------------------------------------------------------------- lines
function simplify(pts: Ring, tol: number): Ring {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let best = -1, bi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(px - ax - t * dx, py - ay - t * dy);
      if (d > best) { best = d; bi = i; }
    }
    if (best > tol) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const round = (r: Ring) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
const ringSize = (r: Ring) => { let a = 180, b = -180, c = 90, d = -90; for (const [x, y] of r) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return Math.max(b - a, d - c); };
const coastRings = (polys: Ring[][], tol: number, minSize: number) =>
  polys.flatMap((p) => p).filter((r) => ringSize(r) >= minSize).map((r) => round(simplify(r, tol)));

// ---------------------------------------------------------------- run
mkdirSync(OUT, { recursive: true });
const t0 = Date.now();
const log: string[] = [];
log.push(writePng(join(OUT, 'globe.png'), buildMap(new Grid(2048, 1024, GLOBE), { real: false })));
for (const [id, b] of Object.entries(MINI_MAPS)) {
  const a = aspectOf(b), w = Math.round(a >= 1 ? 1024 : 1024 * a), h = Math.round(a >= 1 ? 1024 / a : 1024);
  log.push(writeMiniMap(join(OUT, `minimap-${id}.png`), buildMap(new Grid(w, h, b), { real: false })));
}
log.push(writePng(join(OUT, 'globe-real.png'), buildMap(new Grid(2048, 1024, GLOBE), { real: true })));
log.push(writePng(join(OUT, 'detail.png'), buildMap(new Grid(1536, 2304, DETAIL), { real: false })));

const lines = {
  coast: [...coastRings(oldWorldLand, 0.06, 0.6), ...coastRings(oldWorldLakes, 0.06, 1.5), ...coastRings(nwLand, 0.01, 0), ...coastRings(nwLakes, 0.01, 0)],
  coastReal: [...coastRings(landPolys, 0.06, 0.6), ...coastRings(lakes, 0.06, 1.5)],
  // The Americas' coast alone, for the X1 morph.
  americas: coastRings(landPolys.filter((p: Ring[]) => isAmericas(p)), 0.06, 0.6),
  rivers: oldWorldRivers.map((l) => round(simplify(l, 0.04))).filter((l) => l.length > 1),
  newWorldRivers: nwRivers.map((l) => round(l)),
};
writeFileSync(join(OUT, 'lines.json'), JSON.stringify(lines));
writeFileSync(
  join(OUT, 'meta.json'),
  JSON.stringify({ globe: GLOBE, detail: DETAIL, oceanKm: OCEAN_KM, channels: { r: 'elevation', g: 'ocean distance', b: 'biome', a: 'unused' }, generated: new Date().toISOString() }, null, 1),
);
log.push(`public/world/lines.json (${lines.coast.length} coast rings, ${lines.rivers.length} rivers)`);

// ---------------------------------------------------------------- the geography map (SVG)
writeFileSync(join(ROOT, 'docs', 'geography-map.svg'), geographySvg());
log.push('docs/geography-map.svg');
console.log(`World map built in ${((Date.now() - t0) / 1000).toFixed(1)} s:\n  ${log.join('\n  ')}`);

function geographySvg(): string {
  const B = { lat0: 0.3, lat1: 21.4, lon0: -94.2, lon1: -85.6 };
  const k = 78; // px per degree
  const W = (B.lon1 - B.lon0) * k, H = (B.lat1 - B.lat0) * k;
  const px = (lon: number) => ((lon - B.lon0) * k).toFixed(1), py = (lat: number) => ((B.lat1 - lat) * k).toFixed(1);
  const path = (r: Ring, close = true) => r.map(([lo, la], i) => `${i ? 'L' : 'M'}${px(lo)},${py(la)}`).join('') + (close ? 'Z' : '');
  const locs: { id: string; name: string; position: { lat: number; lon: number }; labelRank: number; interpreted?: boolean; kind: string }[] = readdirSync(join(ROOT, 'content', 'locations'))
    .map((f) => parseYaml(readFileSync(join(ROOT, 'content', 'locations', f), 'utf8')))
    .filter((l) => l.interpreted && l.position.lon < -80)
    .map((l) => { const [lat, lon] = enlargeNewWorld(l.position.lat, l.position.lon); return { ...l, position: { lat, lon } }; });
  const regionFill: Record<string, string> = {
    'land-of-nephi': '#c9b27c', 'narrow-strip-of-wilderness': '#7f9a5a', 'land-of-zarahemla': '#d8c48e', 'land-bountiful': '#a7bd76', 'land-of-desolation': '#d9c9a0', 'land-northward': '#cdbd8f',
  };
  const regionLabel: Record<string, [number, number, string]> = {
    'land-of-nephi': [2.3, -91.2, 'LAND OF NEPHI'], 'narrow-strip-of-wilderness': [6.05, -92.0, 'NARROW STRIP OF WILDERNESS'], 'land-of-zarahemla': [10.3, -90.9, 'LAND OF ZARAHEMLA'],
    'land-bountiful': [11.15, -90.9, 'LAND BOUNTIFUL'], 'land-of-desolation': [13.95, -90.9, 'DESOLATION'], 'land-northward': [19.9, -89.9, 'LAND NORTHWARD'],
  };
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${W.toFixed(0)}" height="${H.toFixed(0)}" font-family="Georgia, serif">`);
  out.push(`<defs><clipPath id="land">${nwLand.map((p) => `<path d="${path(p[0])}"/>`).join('')}</clipPath></defs>`);
  out.push(`<rect width="100%" height="100%" fill="#6fa7b8"/>`);
  out.push(`<text x="${W / 2}" y="34" text-anchor="middle" font-size="22" fill="#20363d">The New World — one artistic interpretation</text>`);
  out.push(`<text x="${W / 2}" y="56" text-anchor="middle" font-size="13" fill="#20363d">West sea (left) · East sea (right) · north is up</text>`);
  for (const p of nwLand) out.push(`<path d="${path(p[0])}" fill="#e6d7ae" stroke="#4a3b28" stroke-width="2"/>`);
  out.push(`<g clip-path="url(#land)" opacity="0.55">`);
  for (const [id, r] of nwRegions) out.push(`<path d="${path(r)}" fill="${regionFill[id] ?? '#ccc'}"/>`);
  out.push(`</g>`);
  for (const s of shapes.filter((s) => s.nw && (s.kind === 'ridge'))) out.push(`<path d="${path(s.path.map(([la, lo]) => [lo, la]), false)}" fill="none" stroke="#7a5a3a" stroke-width="${(s.widthKm / 12).toFixed(1)}" stroke-opacity="0.35" stroke-linecap="round"/>`);
  for (const s of shapes.filter((s) => s.nw && s.kind === 'peak')) {
    const cx = Number(px(s.path[0][1])), cy = Number(py(s.path[0][0]));
    out.push(`<path d="M${cx - 7},${cy + 6} l7,-13 l7,13z" fill="#7a5a3a" opacity="0.7"/>`);
  }
  for (const p of nwLakes) out.push(`<path d="${path(p[0])}" fill="#6fa7b8" stroke="#4a3b28" stroke-width="1.5"/>`);
  for (const r of nwRivers) out.push(`<path d="${path(r, false)}" fill="none" stroke="#3f7f9a" stroke-width="3.5" stroke-linecap="round"/>`);
  for (const [id, [la, lo, text]] of Object.entries(regionLabel)) if (nwRegions.has(id)) out.push(`<text x="${px(lo)}" y="${py(la)}" font-size="14" letter-spacing="2" fill="#5a4630" font-weight="bold">${text}</text>`);
  for (const l of locs) {
    if (['land', 'wilderness', 'river', 'pass'].includes(l.kind) && l.labelRank === 1) continue;
    const x = Number(px(l.position.lon)), y = Number(py(l.position.lat));
    const big = l.labelRank === 1;
    const esc = l.name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    out.push(`<circle cx="${x}" cy="${y}" r="${big ? 4.5 : 3}" fill="${l.kind === 'city' ? '#8a2f1f' : '#3d3226'}"/>`);
    out.push(`<text x="${x + 6}" y="${y + 4}" font-size="${big ? 13 : 10.5}" fill="#2b2118"${big ? ' font-weight="bold"' : ''}>${esc}</text>`);
  }
  // scale bar: 100 km at 10°N
  const kmPx = k / (KM_PER_DEG * Math.cos((10 * Math.PI) / 180));
  out.push(`<g transform="translate(24,${H - 30})"><rect width="${(100 * kmPx).toFixed(1)}" height="6" fill="#2b2118"/><text y="-6" font-size="12" fill="#20363d">100 km (a day and a half's journey across the neck is about 55 km)</text></g>`);
  out.push(`</svg>`);
  return out.join('\n');
}
