// Terrain tiles: a quadtree on the six faces of a cube-sphere. Each tile is a TILE_N × TILE_N grid of flat,
// biome-colored facets, baked on the CPU from the shared Surface (src/globe/surface.ts). Finer tiles sample
// finer detail, so as the camera comes down the land gains hills, coves and trees while its facets stay
// about the same size on screen: always low-poly, never blurry (docs/decisions.md: "Terrain refines with zoom").
//
// Every vertex carries two positions and two colors (the imagined world and the real Americas), so the
// coda's morph is one uniform, and two signed heights, so the shader can draw the sea inside the same mesh.
// Positions are stored relative to the tile's center for precision at stage scale.
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { BIOME } from './biomes';
import { BIOME_COLORS, hexToRgb, PALETTE } from '../style/palette';
import { EARTH_RADIUS, latLonToVec3, vec3ToLatLon, type LatLon } from './geo';
import { hash3, noise3 } from './noise';
import type { Surface } from './surface';

/** Cells per tile edge. */
export const TILE_N = 64;
/** The deepest level (cells of about 25 m). */
export const MAX_LEVEL = 13;
/** Tiles from this level on carry scattered trees (cells of about 800 m and smaller). */
const TREE_LEVEL = 8;

export type TileKey = { face: number; level: number; x: number; y: number };
export const keyOf = (t: TileKey) => `${t.face}/${t.level}/${t.x}/${t.y}`;

// Cube faces: [normal axis, u axis, v axis].
const FACES: [Vector3, Vector3, Vector3][] = [
  [new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, 1, 0)],
  [new Vector3(-1, 0, 0), new Vector3(0, 0, 1), new Vector3(0, 1, 0)],
  [new Vector3(0, 1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, -1)],
  [new Vector3(0, -1, 0), new Vector3(1, 0, 0), new Vector3(0, 0, 1)],
  [new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0)],
  [new Vector3(0, 0, -1), new Vector3(-1, 0, 0), new Vector3(0, 1, 0)],
];

/** Unit direction of a point on a face, with s, t in -1..1 (equal-angle, so cells are nearly even). */
export function faceDir(face: number, s: number, t: number, out = new Vector3()): Vector3 {
  const [N, U, V] = FACES[face];
  const u = Math.tan(s * (Math.PI / 4)), v = Math.tan(t * (Math.PI / 4));
  return out.copy(N).addScaledVector(U, u).addScaledVector(V, v).normalize();
}

/** A face edge is a quarter of a great circle. */
const FACE_KM = (EARTH_RADIUS * Math.PI) / 2;
export const cellKmAt = (level: number) => FACE_KM / 2 ** level / TILE_N;

/** Where a tile is and how big, before it is built (for choosing tiles). */
export function tileBounds(t: TileKey) {
  const size = 2 / 2 ** t.level;
  const s0 = -1 + t.x * size, t0 = -1 + t.y * size;
  const center = faceDir(t.face, s0 + size / 2, t0 + size / 2);
  let ang = 0;
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) ang = Math.max(ang, center.angleTo(faceDir(t.face, s0 + a * size, t0 + b * size)));
  return { center, angle: ang, s0, t0, size };
}

export const children = (t: TileKey): TileKey[] =>
  [0, 1].flatMap((j) => [0, 1].map((i) => ({ face: t.face, level: t.level + 1, x: t.x * 2 + i, y: t.y * 2 + j })));

// ------------------------------------------------------------------------------------------- colors

type Rgb = [number, number, number];
const biomeRgb: Rgb[] = BIOME_COLORS.map(hexToRgb);
const SAND = biomeRgb[BIOME.sand];
const CLIFF_EARTH = hexToRgb('#b08d68');
const CLIFF_STONE = hexToRgb('#9a9590');
const TRUNK = hexToRgb(PALETTE.woolBrown);
const TREE_COLORS: Record<number, Rgb[]> = {
  [BIOME.forest]: [hexToRgb('#4f8a43'), hexToRgb('#5e9a4a'), hexToRgb('#467a3d')],
  [BIOME.jungle]: [hexToRgb('#3f8a46'), hexToRgb('#2f7a44'), hexToRgb('#4f9a4c')],
  [BIOME.jungleHighland]: [hexToRgb('#3a7a50'), hexToRgb('#2f6e47')],
  [BIOME.hills]: [hexToRgb('#8a9c52'), hexToRgb('#7c9150')], // olive groves
  [BIOME.valley]: [hexToRgb('#6a9a4a'), hexToRgb('#7aa852')],
  [BIOME.mountain]: [hexToRgb('#3e6b4c')],
  [BIOME.steppe]: [hexToRgb('#8f9a5a')],
  [BIOME.fields]: [hexToRgb('#7a9a4a')],
  [BIOME.desert]: [hexToRgb('#6f9a4a')], // the odd palm
};
/** Chance of a tree in a cell, by biome. */
const TREE_DENSITY: Record<number, number> = {
  [BIOME.forest]: 0.34,
  [BIOME.jungle]: 0.42,
  [BIOME.jungleHighland]: 0.38,
  [BIOME.hills]: 0.1,
  [BIOME.valley]: 0.07,
  [BIOME.mountain]: 0.07,
  [BIOME.steppe]: 0.025,
  [BIOME.fields]: 0.02,
  [BIOME.desert]: 0.004,
};
/** Biomes whose trees are pointed (pines) rather than round. */
const PINES = new Set<number>([BIOME.mountain, BIOME.jungleHighland]);

/** Offsets (in blend radii) of the biome samples blended into a fine facet's colour. */
const BLEND_TAPS = [[0.7, 0.2], [-0.2, 0.7], [-0.7, -0.2], [0.2, -0.7], [0, 0]] as const;
const tapDir = new Vector3();

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ------------------------------------------------------------------------------------------- building

class Out {
  pos: number[] = [];
  pos2: number[] = [];
  col: number[] = [];
  col2: number[] = [];
  hh: number[] = [];
  nrm: number[] = [];
  nrm2: number[] = [];
  /** `n`, `n2`: smooth ground normals (world space); leave out for pieces lit by their own facets (trees, skirts). */
  vert(p: Vector3, p2: Vector3, c: Rgb, c2: Rgb, h: number, h2: number, n: Vector3 = ZERO, n2: Vector3 = ZERO) {
    this.nrm.push(n.x, n.y, n.z);
    this.nrm2.push(n2.x, n2.y, n2.z);
    this.pos.push(p.x, p.y, p.z);
    this.pos2.push(p2.x, p2.y, p2.z);
    this.col.push(c[0], c[1], c[2]);
    this.col2.push(c2[0], c2[1], c2[2]);
    this.hh.push(h, h2);
  }
  arrays(): TileArrays {
    const u8 = (a: number[]) => Uint8Array.from(a, (v) => Math.max(0, Math.min(255, Math.round(v * 255))));
    const i8 = (a: number[]) => Int8Array.from(a, (v) => Math.round(v * 127));
    return { pos: new Float32Array(this.pos), pos2: new Float32Array(this.pos2), col: u8(this.col), col2: u8(this.col2), hh: new Float32Array(this.hh), nrm: i8(this.nrm), nrm2: i8(this.nrm2) };
  }
}

/** A baked tile as plain arrays, so a worker can transfer it. Colors are sRGB bytes (converted in the shader). */
export type TileArrays = { pos: Float32Array; pos2: Float32Array; col: Uint8Array; col2: Uint8Array; hh: Float32Array; nrm: Int8Array; nrm2: Int8Array };

const ZERO = new Vector3();

export function tileGeometry(a: TileArrays): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(a.pos, 3));
  g.setAttribute('position2', new BufferAttribute(a.pos2, 3));
  g.setAttribute('color', new BufferAttribute(a.col, 3, true));
  g.setAttribute('color2', new BufferAttribute(a.col2, 3, true));
  g.setAttribute('heights', new BufferAttribute(a.hh, 2));
  g.setAttribute('normal', new BufferAttribute(a.nrm, 3, true));
  g.setAttribute('normal2', new BufferAttribute(a.nrm2, 3, true));
  g.computeBoundingSphere();
  return g;
}

type GridVertex = { dir: Vector3; ll: LatLon; h: number; h2: number; p: Vector3; p2: Vector3; n: Vector3; n2: Vector3; cav: number };

const e1 = new Vector3(), e2 = new Vector3(), fn = new Vector3(), cen = new Vector3();

/** One facet's color in one world (imagined or real). */
function facetColor(surface: Surface, a: GridVertex, b: GridVertex, c: GridVertex, real: boolean, cellKm: number, center: Vector3): Rgb {
  const ha = real ? a.h2 : a.h, hb = real ? b.h2 : b.h, hc = real ? c.h2 : c.h;
  const pa = real ? a.p2 : a.p, pb = real ? b.p2 : b.p, pc = real ? c.p2 : c.p;
  cen.copy(a.dir).add(b.dir).add(c.dir).normalize();
  const ll = vec3ToLatLon(cen);
  const mean = (ha + hb + hc) / 3, lo = Math.min(ha, hb, hc), hi = Math.max(ha, hb, hc);
  let biome = surface.biome(cen, ll, real, cellKm);
  if (hi < 0) return biomeRgb[BIOME.water] ?? SAND; // under the sea: the shader paints it as water
  if (biome === BIOME.water) biome = BIOME.sand; // any part above the sea is shore, never sea
  let k: Rgb = biomeRgb[biome] ?? biomeRgb[BIOME.hills];
  // Once facets are smaller than the biome map's pixels, blend the biome colours around the facet, so
  // the map's pixels never show as hard-edged blocks: borders read as soft, brushed transitions.
  const pxKm = surface.biomePxDeg(ll, real) * 111.2;
  if (cellKm < pxKm * 0.7) {
    const r = pxKm * 0.9;
    const sum: Rgb = [0, 0, 0];
    for (const [dx, dy] of BLEND_TAPS) {
      const q = { lat: ll.lat + (dy * r) / 111.2, lon: ll.lon + (dx * r) / (111.2 * Math.cos((ll.lat * Math.PI) / 180)) };
      let bq = surface.biome(latLonToVec3(q, 1, tapDir), q, real, cellKm);
      if (bq === BIOME.water) bq = BIOME.sand;
      const kq = biomeRgb[bq] ?? k;
      sum[0] += kq[0]; sum[1] += kq[1]; sum[2] += kq[2];
    }
    const n = BLEND_TAPS.length;
    k = mixRgb(k, [sum[0] / n, sum[1] / n, sum[2] / n], 0.6);
  }
  // Beaches where the land meets the sea (at every tile size, so neighbouring tiles agree).
  // The sand fades out up the slope rather than stopping at a line.
  if (mean > 0 && lo < 0.3 && biome !== BIOME.snow) k = mixRgb(k, SAND, 1 - Math.min(1, Math.max(0, (mean - 0.08) / 0.25)));
  // Steep faces show their earth or stone: cliffs, bluffs and canyon walls.
  e1.subVectors(pb, pa);
  e2.subVectors(pc, pa);
  fn.crossVectors(e1, e2).normalize();
  const tilt = Math.abs(fn.dot(cen));
  if (tilt < 0.88 && mean > 0.3) {
    const rock = biome === BIOME.mountain || biome === BIOME.snow || biome === BIOME.jungleHighland ? CLIFF_STONE : CLIFF_EARTH;
    k = mixRgb(k, rock, Math.min(0.75, (0.88 - tilt) * 5));
  }
  // Hollows (valleys, wadis, the foot of a slope) a little darker and ridges a little lighter, like a
  // painter's shading; the shader adds the colour drift and the warm light and cool shadow.
  if (!real && hi > 0) {
    const cav = (a.cav + b.cav + c.cav) / 3;
    const f = cav > 0 ? 1 - Math.min(0.16, cav * 0.55) : 1 + Math.min(0.07, -cav * 0.3);
    k = [k[0] * f, k[1] * f, k[2] * f];
  }
  // Painted variety: broad patches, then a small per-facet jitter (style bible: ±4%).
  const x = cen.x * EARTH_RADIUS, y = cen.y * EARTH_RADIUS, z = cen.z * EARTH_RADIUS;
  const patch = 1 + 0.06 * noise3(x / (cellKm * 9), y / (cellKm * 9), z / (cellKm * 9));
  const j = (0.96 + hash3(x, y, z) * 0.08) * patch;
  void center;
  return [k[0] * j, k[1] * j, k[2] * j];
}

// A unit icosahedron for round tree crowns.
const ICO: Vector3[] = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(([a, b, c]) => new Vector3(a, b, c).normalize());
  const f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  return f.map((i) => v[i]);
})();

const tE = new Vector3(), tN = new Vector3(), tU = new Vector3(), tp = new Vector3();

/** Adds a little tree standing at `base` (tile-local), `h` km tall. Its real-world position collapses to its foot, so trees shrink away in the morph. */
function addTree(out: Out, base: Vector3, base2: Vector3, up: Vector3, h: number, crown: Rgb, pine: boolean, seed: number) {
  tE.set(0, 1, 0).cross(up);
  if (tE.lengthSq() < 1e-6) tE.set(1, 0, 0);
  tE.normalize();
  tN.crossVectors(up, tE);
  tU.copy(up);
  const at = (x: number, y: number, z: number) => tp.copy(base).addScaledVector(tE, x).addScaledVector(tU, y).addScaledVector(tN, z).clone();
  const tri = (a: Vector3, b: Vector3, c: Vector3, k: Rgb) => {
    out.vert(a, base2, k, k, 1, 1);
    out.vert(b, base2, k, k, 1, 1);
    out.vert(c, base2, k, k, 1, 1);
  };
  // Trunk: a three-sided post.
  const tr = h * 0.06, th = h * (pine ? 0.25 : 0.42);
  const ring = [0, 1, 2].map((i) => [Math.cos((i * 2 * Math.PI) / 3 + seed) * tr, Math.sin((i * 2 * Math.PI) / 3 + seed) * tr]);
  for (let i = 0; i < 3; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % 3];
    const a = at(x0, 0, z0), b = at(x1, 0, z1), c = at(x1, th, z1), d = at(x0, th, z0);
    tri(a, b, c, TRUNK);
    tri(a, c, d, TRUNK);
  }
  const shade = (k: Rgb, f: number): Rgb => [k[0] * f, k[1] * f, k[2] * f];
  if (pine) {
    // Two stacked cones, pointed like the style board's mountain pines.
    for (const [y0, y1, r] of [[0.2, 0.75, 0.32], [0.5, 1.0, 0.22]] as const) {
      const n = 6;
      const apex = at(0, h * y1, 0);
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + seed, a1 = ((i + 1) / n) * Math.PI * 2 + seed;
        const p0 = at(Math.cos(a0) * h * r, h * y0, Math.sin(a0) * h * r), p1 = at(Math.cos(a1) * h * r, h * y0, Math.sin(a1) * h * r);
        tri(p0, p1, apex, crown);
        tri(p1, p0, at(0, h * y0, 0), shade(crown, 0.8));
      }
    }
  } else {
    // A round crown, a little squashed.
    const r = h * 0.34, cy = h * 0.66;
    for (let i = 0; i < ICO.length; i += 3) {
      const v = [ICO[i], ICO[i + 1], ICO[i + 2]].map((q) => at(q.x * r, cy + q.y * r * 0.85, q.z * r));
      tri(v[0], v[1], v[2], crown);
    }
  }
}

/**
 * Bakes one tile. `minKm` (the finest wavelength of detail) is tied to the cell size, so a tile never
 * samples detail it is too coarse to draw.
 */
export function buildTile(surface: Surface, t: TileKey): { arrays: TileArrays; center: [number, number, number] } {
  const { center, s0, t0, size } = tileBounds(t);
  const cellKm = cellKmAt(t.level);
  const minKm = Math.max(0.03, cellKm * 2.2);
  const origin = center.clone().multiplyScalar(EARTH_RADIUS);
  const N = TILE_N;
  const grid: GridVertex[] = [];
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const dir = faceDir(t.face, s0 + (size * i) / N, t0 + (size * j) / N);
      const ll = vec3ToLatLon(dir);
      const h = surface.height(dir, ll, false, minKm);
      // The real Americas only show in the coda's morph; coarser detail is plenty there.
      const h2 = surface.height(dir, ll, true, Math.max(minKm, 3));
      const p = dir.clone().multiplyScalar(EARTH_RADIUS + Math.max(0, h)).sub(origin);
      const p2 = dir.clone().multiplyScalar(EARTH_RADIUS + Math.max(0, h2)).sub(origin);
      grid.push({ dir, ll, h, h2, p, p2, n: new Vector3(), n2: new Vector3(), cav: 0 });
    }
  const at = (i: number, j: number) => grid[j * (N + 1) + i];
  // Smooth ground normals (central differences across the grid, one-sided at the edges), so light rolls
  // over hills instead of breaking on every facet, and each vertex's hollowness for the shading above.
  const cl = (v: number) => Math.max(0, Math.min(N, v));
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const v = at(i, j);
      const L = at(cl(i - 1), j), R = at(cl(i + 1), j), D = at(i, cl(j - 1)), U = at(i, cl(j + 1));
      v.n.crossVectors(e1.subVectors(R.p, L.p), e2.subVectors(U.p, D.p)).normalize();
      if (v.n.dot(v.dir) < 0) v.n.negate();
      v.n2.crossVectors(e1.subVectors(R.p2, L.p2), e2.subVectors(U.p2, D.p2)).normalize();
      if (v.n2.dot(v.dir) < 0) v.n2.negate();
      // How far the ground two cells around sits above this point, in cells (positive in a hollow).
      let sum = 0;
      for (const [di, dj] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]) sum += Math.max(0, at(cl(i + di), cl(j + dj)).h);
      v.cav = (sum / 8 - Math.max(0, v.h)) / cellKm;
    }
  const out = new Out();
  const tri = (a: GridVertex, b: GridVertex, c: GridVertex) => {
    const k1 = facetColor(surface, a, b, c, false, cellKm, center);
    const k2 = facetColor(surface, a, b, c, true, cellKm, center);
    for (const v of [a, b, c]) out.vert(v.p, v.p2, k1, k2, v.h, v.h2, v.n, v.n2);
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      // Alternate the diagonal so facets don't all lean one way.
      if ((i + j) % 2) {
        tri(a, b, c);
        tri(a, c, d);
      } else {
        tri(a, b, d);
        tri(b, c, d);
      }
    }

  // Skirts: a short curtain hanging from each edge hides cracks against coarser neighbours.
  const drop = cellKm * 1.5 + 0.3;
  const down = (v: GridVertex) => ({ ...v, p: v.p.clone().addScaledVector(v.dir, -drop), p2: v.p2.clone().addScaledVector(v.dir, -drop) });
  const edges: GridVertex[][] = [
    Array.from({ length: N + 1 }, (_, i) => at(i, 0)),
    Array.from({ length: N + 1 }, (_, j) => at(N, j)),
    Array.from({ length: N + 1 }, (_, i) => at(N - i, N)),
    Array.from({ length: N + 1 }, (_, j) => at(0, N - j)),
  ];
  for (const edge of edges)
    for (let k = 0; k < N; k++) {
      const a = edge[k], b = edge[k + 1], ad = down(a), bd = down(b);
      const k1 = facetColor(surface, a, b, at(N >> 1, N >> 1), false, cellKm, center);
      const k2 = facetColor(surface, a, b, at(N >> 1, N >> 1), true, cellKm, center);
      const dark = (k: Rgb): Rgb => [k[0] * 0.8, k[1] * 0.8, k[2] * 0.8];
      for (const v of [a, ad, b, b, ad, bd]) out.vert(v.p, v.p2, dark(k1), dark(k2), v.h, v.h2);
    }

  // Trees, scattered by a hash of the cell so they never shuffle, and kept off stage pads.
  if (t.level >= TREE_LEVEL) {
    // One chance per 2 × 2 cells keeps a forest tile to a few hundred trees.
    for (let j = 0; j < N; j += 2)
      for (let i = 0; i < N; i += 2) {
        const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1);
        const r = hash3(t.face * 131 + t.level * 7.3 + i * 0.731, t.x * 1.37 + j * 0.917, t.y * 1.11 + i * 0.37 + j * 0.53);
        if (a.h < 0.6 || b.h < 0.6 || d.h < 0.6) continue;
        const biome = surface.biome(a.dir, a.ll, false, cellKm);
        const density = TREE_DENSITY[biome] ?? 0;
        if (r >= density) continue;
        if (surface.padAt(a.dir)) continue;
        // A random point in the cell's first triangle.
        let u = hash3(r * 91.7, i, j), v = hash3(j, r * 53.3, i);
        if (u + v > 1) [u, v] = [1 - u, 1 - v];
        const base = a.p.clone().addScaledVector(e1.subVectors(b.p, a.p), u).addScaledVector(e2.subVectors(d.p, a.p), v);
        const base2 = a.p2.clone().addScaledVector(e1.subVectors(b.p2, a.p2), u).addScaledVector(e2.subVectors(d.p2, a.p2), v);
        const up = a.dir;
        const palette = TREE_COLORS[biome] ?? TREE_COLORS[BIOME.forest];
        const crown = palette[Math.floor(r * 97) % palette.length];
        // Sink the foot a little so trees on slopes don't float.
        base.addScaledVector(up, -cellKm * 0.08);
        addTree(out, base, base2, up, cellKm * (1.0 + 0.6 * hash3(i, j, r)), crown, PINES.has(biome), r * 40);
      }
  }
  return { arrays: out.arrays(), center: [origin.x, origin.y, origin.z] };
}
