// Builds the low-poly terrain meshes on the CPU from the data maps (src/globe/worldData.ts).
// Geometry is non-indexed so every triangle carries its own flat biome color; the shader derives facet
// normals from screen-space derivatives. Each vertex stores two positions and two colors (imagined
// New World and real Americas), so the coda's morph is a single uniform.
import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';
import { BIOME } from './biomes';
import { BIOME_COLORS, hexToRgb } from '../style/palette';
import { EARTH_RADIUS, LAND_BASE_KM, latLonToVec3, RELIEF_KM, vec3ToLatLon, type LatLon } from './geo';
import type { DataMap } from './worldData';

/** Height above sea level in km for a relief value from DataMap.relief. */
export function reliefToKm(relief: number): number {
  return relief > 0 ? LAND_BASE_KM + relief * RELIEF_KM : relief * RELIEF_KM * 3 - 1;
}

/** A color as raw sRGB components 0..1 (the shader converts to linear). */
type Rgb = { r: number; g: number; b: number };
const rgb = (hex: string): Rgb => {
  const [r, g, b] = hexToRgb(hex);
  return { r, g, b };
};
const biomeRgb = BIOME_COLORS.map(rgb);
const SAND = rgb(BIOME_COLORS[BIOME.sand]);

/** Deterministic 0..1 hash of a position, for the per-facet painted jitter. */
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

type Source = { map: DataMap; detail?: DataMap };
type Vertex = { p: Vector3; h: number };

function surfaceVertex(dir: Vector3, src: Source): Vertex {
  const ll = vec3ToLatLon(dir);
  const map = src.detail?.contains(ll) ? src.detail : src.map;
  const h = reliefToKm(map.relief(ll));
  return { p: dir.clone().setLength(EARTH_RADIUS + h), h };
}

function biomeColor(ll: LatLon, src: Source, heights: number[], beaches: boolean, out: Rgb) {
  const map = src.detail?.contains(ll) ? src.detail : src.map;
  let b = map.nearest(ll, 2);
  const mean = (heights[0] + heights[1] + heights[2]) / 3;
  if (b === BIOME.water && Math.max(...heights) > 0) b = BIOME.sand; // any part above the sea is shore, never sea
  Object.assign(out, beaches && mean > 0 && Math.min(...heights) < 0.2 ? SAND : (biomeRgb[b] ?? biomeRgb[BIOME.hills]));
  return out;
}

class Builder {
  pos: number[] = [];
  pos2: number[] = [];
  col: number[] = [];
  col2: number[] = [];
  push(a: Vector3, b: Vector3, c: Vector3, a2: Vector3, b2: Vector3, c2: Vector3, k1: Rgb, k2: Rgb, jitter: number) {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.pos2.push(a2.x, a2.y, a2.z, b2.x, b2.y, b2.z, c2.x, c2.y, c2.z);
    for (let i = 0; i < 3; i++) {
      this.col.push(k1.r * jitter, k1.g * jitter, k1.b * jitter);
      this.col2.push(k2.r * jitter, k2.g * jitter, k2.b * jitter);
    }
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('position2', new BufferAttribute(new Float32Array(this.pos2), 3));
    const u8 = (a: number[]) => new BufferAttribute(Uint8Array.from(a, (v) => Math.max(0, Math.min(255, Math.round(v * 255)))), 3, true);
    g.setAttribute('color', u8(this.col)); // sRGB, converted in the shader
    g.setAttribute('color2', u8(this.col2));
    g.boundingSphere = new Sphere(new Vector3(), EARTH_RADIUS + RELIEF_KM + 5);
    return g;
  }
}

const k1: Rgb = { r: 0, g: 0, b: 0 }, k2: Rgb = { r: 0, g: 0, b: 0 }, centroid = new Vector3();

function addTriangle(out: Builder, dirs: Vector3[], imagined: Source, real: Source, beaches: boolean) {
  const a = dirs.map((d) => surfaceVertex(d, imagined));
  const b = dirs.map((d) => surfaceVertex(d, real));
  centroid.copy(dirs[0]).add(dirs[1]).add(dirs[2]);
  const ll = vec3ToLatLon(centroid);
  biomeColor(ll, imagined, a.map((v) => v.h), beaches, k1);
  biomeColor(ll, real, b.map((v) => v.h), false, k2);
  const jitter = 0.96 + hash(centroid.x, centroid.y, centroid.z) * 0.08;
  out.push(a[0].p, a[1].p, a[2].p, b[0].p, b[1].p, b[2].p, k1, k2, jitter);
}

// Cube faces: [normal axis, u axis, v axis].
const FACES: [Vector3, Vector3, Vector3][] = [
  [new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, 1, 0)],
  [new Vector3(-1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 1, 0)],
  [new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, -1)],
  [new Vector3(0, -1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1)],
  [new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0)],
  [new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0)],
];

/** The whole-globe terrain: a cube-sphere with `n` × `n` cells per face (equal-angle, so cells are even). */
export function buildGlobeTerrain(n: number, imagined: DataMap, real: DataMap): BufferGeometry {
  const out = new Builder();
  const grid: Vector3[] = new Array((n + 1) * (n + 1));
  for (const [N, U, V] of FACES) {
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const u = Math.tan(((i / n) * 2 - 1) * (Math.PI / 4)), v = Math.tan(((j / n) * 2 - 1) * (Math.PI / 4));
        grid[j * (n + 1) + i] = N.clone().addScaledVector(U, u).addScaledVector(V, v).normalize();
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = grid[j * (n + 1) + i], b = grid[j * (n + 1) + i + 1], c = grid[(j + 1) * (n + 1) + i + 1], d = grid[(j + 1) * (n + 1) + i];
        // Alternate the diagonal so facets don't all lean one way.
        if ((i + j) % 2) {
          addTriangle(out, [a, b, c], { map: imagined }, { map: real }, false);
          addTriangle(out, [a, c, d], { map: imagined }, { map: real }, false);
        } else {
          addTriangle(out, [a, b, d], { map: imagined }, { map: real }, false);
          addTriangle(out, [b, c, d], { map: imagined }, { map: real }, false);
        }
      }
  }
  return out.geometry();
}

/**
 * The New World detail patch: a lat/lon grid over the detail map's box with `cellKm`-sized cells. Its
 * second position set is the real Americas (from the real globe map), so it can join in the morph.
 */
export function buildDetailTerrain(cellKm: number, detail: DataMap, imagined: DataMap, real: DataMap): BufferGeometry {
  const out = new Builder();
  const { lat0, lat1, lon0, lon1 } = detail.box;
  const kmPerDeg = (EARTH_RADIUS * Math.PI) / 180;
  const rows = Math.ceil(((lat1 - lat0) * kmPerDeg) / cellKm);
  const midCos = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180);
  const cols = Math.ceil(((lon1 - lon0) * kmPerDeg * midCos) / cellKm);
  const dir = (r: number, c: number) => latLonToVec3({ lat: lat0 + ((lat1 - lat0) * r) / rows, lon: lon0 + ((lon1 - lon0) * c) / cols }, 1);
  const grid: Vector3[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) grid.push(dir(r, c));
  const at = (r: number, c: number) => grid[r * (cols + 1) + c];
  const im = { map: imagined, detail };
  const re = { map: real };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = at(r, c), b = at(r, c + 1), cc = at(r + 1, c + 1), d = at(r + 1, c);
      if ((r + c) % 2) {
        addTriangle(out, [a, b, cc], im, re, true);
        addTriangle(out, [a, cc, d], im, re, true);
      } else {
        addTriangle(out, [a, b, d], im, re, true);
        addTriangle(out, [b, cc, d], im, re, true);
      }
    }
  return out.geometry();
}

/** Height above sea level (km) of the imagined world's terrain at a point, using the finest map. */
export function terrainHeightKm(ll: LatLon, globe: DataMap, detail?: DataMap): number {
  const map = detail?.contains(ll) ? detail : globe;
  return reliefToKm(map.relief(ll));
}
