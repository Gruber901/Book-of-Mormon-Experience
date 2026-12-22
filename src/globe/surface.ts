// The ground of the story world: one height function that every part of the app agrees on (terrain tiles,
// the camera, labels, markers, journeys). It starts from the data maps (src/globe/worldData.ts) and adds
// band-limited fractal detail below their resolution, so the land keeps gaining hills and coves as the
// camera comes down. Stage sites are levelled into flat pads that blend into the land around them, so a
// diorama sits in the map rather than on top of it.
import { Vector3 } from 'three';
import { BIOME } from './biomes';
import { EARTH_RADIUS, LAND_BASE_KM, latLonToVec3, RELIEF_KM, SEABED_KM, STAGE_SCALE, type LatLon } from './geo';
import { fbm, noise3 } from './noise';
import { loadWorld, type DataMap } from './worldData';
import { loadIndex } from '../data/content';

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Height above sea level in km for a relief value from DataMap.relief. Continuous through the shore: the
 * land's base height and the sea's first drop ease in over the last fraction of a map pixel, so coasts
 * slope up from the water instead of standing as a wall (a map pixel's lowest land relief is 1/255).
 */
export function reliefToKm(relief: number): number {
  return relief > 0
    ? LAND_BASE_KM * smoothstep(0, 1 / 255, relief) + relief * RELIEF_KM
    : relief * RELIEF_KM * 3 - smoothstep(0, 0.02, -relief);
}

/** How steep each biome's small hills are (rise over run of every octave). */
const BIOME_SLOPE: number[] = (() => {
  const s = new Array(16).fill(0.03);
  s[BIOME.desert] = 0.035; // dunes and buttes
  s[BIOME.steppe] = 0.025;
  s[BIOME.hills] = 0.06;
  s[BIOME.fields] = 0.012;
  s[BIOME.forest] = 0.045;
  s[BIOME.jungle] = 0.04;
  s[BIOME.jungleHighland] = 0.085;
  s[BIOME.mountain] = 0.12;
  s[BIOME.snow] = 0.12;
  s[BIOME.sand] = 0.01;
  s[BIOME.valley] = 0.018;
  s[BIOME.tundra] = 0.03;
  return s;
})();

/** The biome a stage's level pad is painted with, from its `terrain`. */
const PAD_BIOME: Record<string, number> = {
  desert: BIOME.desert,
  hills: BIOME.hills,
  jungle: BIOME.jungle,
  mountain: BIOME.steppe,
  valley: BIOME.valley,
  coast: BIOME.fields,
  fields: BIOME.fields,
  forest: BIOME.forest,
  sea: BIOME.water,
};

/** Largest wavelength of the added detail; anything larger comes from the data maps. */
const DETAIL_MAX_KM = 40;
/** The finest detail anything samples (the camera and markers use it). */
export const FINEST_KM = 0.02;
/** Pads blend into the land between radius and this many radii (wide, so the ground eases down to a pad instead of stepping). */
const PAD_BLEND = 2.4;

/** What a surface needs to know about a stage (also sent to the tile workers). */
export type StageSite = { id: string; anchor: LatLon; radius: number; terrain: string };
export type SurfaceMaps = { globe: DataMap; real: DataMap; detail: DataMap };

export type Pad = { id: string; anchor: LatLon; dir: Vector3; radiusKm: number; heightKm: number; biome: number; cosOuter: number };


export class Surface {
  readonly pads: Pad[] = [];

  constructor(
    readonly maps: SurfaceMaps,
    readonly stages: StageSite[],
  ) {
    for (const s of stages) {
      // The level pad covers the whole stage; the land rises again beyond it.
      const radiusKm = (s.radius * STAGE_SCALE) / 1000;
      const dir = latLonToVec3(s.anchor, 1);
      // The pad's level: the natural ground under its middle, never below the shore (at sea, a level seabed).
      let sum = 0;
      const ring = radiusKm * 0.5;
      const pts: LatLon[] = [s.anchor];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const dLat = (Math.sin(a) * ring) / 111.2;
        pts.push({ lat: s.anchor.lat + dLat, lon: s.anchor.lon + (Math.cos(a) * ring) / (111.2 * Math.cos((s.anchor.lat * Math.PI) / 180)) });
      }
      for (const p of pts) sum += this.natural(latLonToVec3(p, 1), p, false, 0.5);
      const heightKm = s.terrain === 'sea' ? SEABED_KM : Math.max(LAND_BASE_KM + 0.15, sum / pts.length);
      const outer = (radiusKm * PAD_BLEND) / EARTH_RADIUS;
      this.pads.push({ id: s.id, anchor: s.anchor, dir, radiusKm, heightKm, biome: PAD_BIOME[s.terrain] ?? BIOME.hills, cosOuter: Math.cos(outer) });
    }
  }

  private imaginedMap(ll: LatLon): DataMap {
    return this.maps.detail.contains(ll) ? this.maps.detail : this.maps.globe;
  }

  /** The ground without stage pads: map relief, wiggled coasts and small hills, in signed km. */
  natural(dir: Vector3, ll: LatLon, real: boolean, minKm: number): number {
    const map = real ? this.maps.real : this.imaginedMap(ll);
    const relief = map.relief(ll);
    let h = reliefToKm(relief);
    const x = dir.x * EARTH_RADIUS, y = dir.y * EARTH_RADIUS, z = dir.z * EARTH_RADIUS;
    // Near the shore, wiggle the height so coastlines gain coves and headlands as the camera comes down.
    const shore = 1 - smoothstep(1.2, 3.2, Math.abs(h + 0.3));
    if (shore > 0) h += shore * fbm(x, y, z, 24, minKm, 0.9 / 24);
    // Inland, small hills whose steepness depends on the biome and the height of the land.
    const land = smoothstep(0.4, 1.8, h);
    if (land > 0) {
      const b = map.nearest(ll, 2);
      const slope = (BIOME_SLOPE[b] ?? 0.03) + 0.1 * Math.min(1, Math.max(0, relief));
      const base = h;
      h += land * fbm(x, y, z, DETAIL_MAX_KM, minKm, slope);
      if (base > 1.2) h = Math.max(LAND_BASE_KM * 0.8, h); // no puddles in the middle of a continent
    }
    return h;
  }

  /** The pad a point lies on, with its blend weight (1 inside the radius, easing to 0 at its edge). */
  padAt(dir: Vector3, growKm = 0): { pad: Pad; w: number } | null {
    for (const pad of this.pads) {
      const c = dir.dot(pad.dir);
      if (c < Math.cos(Math.acos(pad.cosOuter) + (growKm * PAD_BLEND) / EARTH_RADIUS)) continue;
      const d = Math.acos(Math.min(1, c)) * EARTH_RADIUS;
      const r = pad.radiusKm + growKm;
      const w = 1 - smoothstep(r, r * PAD_BLEND, d);
      if (w > 0) return { pad, w };
    }
    return null;
  }

  /** Signed height in km (negative is under the sea) with detail down to `minKm` wavelength. */
  height(dir: Vector3, ll: LatLon, real: boolean, minKm: number): number {
    const h = this.natural(dir, ll, real, minKm);
    if (real) return h;
    // Coarse tiles flatten a wider pad (by about two cells), so their big facets never rise through the
    // diorama's ground while finer tiles load.
    const p = this.padAt(dir, minKm >= 0.1 ? minKm : 0);
    return p ? h + (p.pad.heightKm - h) * p.w : h;
  }

  /**
   * The biome at a point. Once cells are smaller than the map's pixels, the boundary is wobbled so the
   * pixels never show as stair-steps; coarser cells take the plain nearest pixel.
   */
  biome(dir: Vector3, ll: LatLon, real: boolean, cellKm = 0): number {
    const map = real ? this.maps.real : this.imaginedMap(ll);
    const pxDeg = (map.box.lat1 - map.box.lat0) / map.h;
    if (cellKm > pxDeg * 111.2 * 0.7) return map.nearest(ll, 2);
    const k = 1 / (pxDeg * 111.2 * 2.5);
    const x = dir.x * EARTH_RADIUS * k, y = dir.y * EARTH_RADIUS * k, z = dir.z * EARTH_RADIUS * k;
    const wl = { lat: ll.lat + noise3(x, y, z) * pxDeg * 0.9, lon: ll.lon + noise3(x + 31.7, y - 11.3, z + 5.1) * pxDeg * 0.9 };
    return map.nearest(wl, 2);
  }

  /** The size of a biome map pixel at a point, in degrees. */
  biomePxDeg(ll: LatLon, real: boolean): number {
    const map = real ? this.maps.real : this.imaginedMap(ll);
    return (map.box.lat1 - map.box.lat0) / map.h;
  }

  /** Height of the dry ground at a point (km, 0 over the sea), at full detail. */
  groundKm(ll: LatLon): number {
    return Math.max(0, this.height(latLonToVec3(ll, 1, tmp), ll, false, FINEST_KM));
  }

  /** The level of a stage's pad (its diorama's ground), in km. */
  padHeightKm(stageId: string): number {
    return Math.max(0, this.pads.find((p) => p.id === stageId)?.heightKm ?? 0);
  }
}

const tmp = new Vector3();

let pending: Promise<Surface> | null = null;
/** The shared surface, once the world maps and the content index are loaded. */
export function loadSurface(): Promise<Surface> {
  pending ??= Promise.all([loadWorld(), loadIndex()]).then(
    ([world, index]) => new Surface(world, index.stages.map((s) => ({ id: s.id, anchor: s.anchor, radius: s.radius, terrain: s.terrain }))),
  );
  return pending;
}
