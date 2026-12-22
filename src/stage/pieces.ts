// The architecture kit, built in code after the style board's "Architecture kit" and "Buildings" sheets
// (docs/art/): chunky mud-brick houses with flat roofs, parapets, beams, ladders and jars; stone walls
// with merlons; towers with corbels and arrow slits; an arched gate with plank doors; a temple on a
// stepped platform; striped tents; olive trees and palms. Sizes are in metres before PIECE_SCALE. Every
// piece takes a seed so a city of the same piece never repeats itself exactly.
import { Builder, PAT, type Pattern } from './builder';
import type { KitPiece } from '../data/kit-pieces';
import { PALETTE } from '../style/palette';

type V3 = [number, number, number];
export type PieceOpts = { color?: string; seed: number; variant?: string; path?: [number, number][]; width?: number };

/** A smooth curve (Catmull-Rom) through `path` ([east, north] metres), as [x, z] points about `step` m apart. */
function smoothPath(path: [number, number][], step = 6): [number, number][] {
  const p = path.map(([e, n]) => [e, -n] as [number, number]);
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [p0, p1, p2, p3] = [p[Math.max(i - 1, 0)], p[i], p[i + 1], p[Math.min(i + 2, p.length - 1)]];
    const k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** A band beside a curve, from `a` to `b` metres to its right (negative is left), at height `y`. */
function band(b: Builder, pts: [number, number][], a: number, c: number, y: number, color: string, pattern: Pattern) {
  let s = 0;
  const side = pts.map((q, i) => {
    const [x0, z0] = pts[Math.max(i - 1, 0)], [x1, z1] = pts[Math.min(i + 1, pts.length - 1)];
    const l = Math.hypot(x1 - x0, z1 - z0) || 1;
    return [-(z1 - z0) / l, (x1 - x0) / l];
  });
  for (let i = 0; i + 1 < pts.length; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const at = (k: number, o: number) => [pts[k][0] + side[k][0] * o, y, pts[k][1] + side[k][1] * o] as [number, number, number];
    b.poly([at(i, a), at(i, c), at(i + 1, c), at(i + 1, a)], color, pattern, [[s, a], [s, c], [s + d, c], [s + d, a]]);
    s += d;
  }
}

/** A river along `path`, `width` metres of water between earthen banks, with reeds. */
function riverAlong(b: Builder, o: PieceOpts) {
  const pts = smoothPath(o.path!), w = (o.width ?? 30) / 2, r = rng(o.seed);
  band(b, pts, -w - 7, w + 7, 0.2, '#b39a6a', PAT.earth);
  band(b, pts, -w, w, 0.3, o.color ?? '#5fb3b3', PAT.water);
  for (let i = 0; i < pts.length; i += 2)
    for (const sx of [-1, 1]) {
      if (r() < 0.4) continue;
      const [x, z] = pts[i], [x1, z1] = pts[Math.min(i + 1, pts.length - 1)], l = Math.hypot(x1 - x, z1 - z) || 1;
      const off = sx * (w + 1 + r() * 4);
      b.cylinder(0.2, 0.04, 3 + r() * 2.5, 4, [x - ((z1 - z) / l) * off, 0.2, z + ((x1 - x) / l) * off], '#6f8a3a', PAT.plain);
    }
}

/** The sea along a shoreline `path`, the water to its right (walk the shore with the sea on your right hand), reaching `width` metres from the stage's centre. */
function shoreAlong(b: Builder, o: PieceOpts) {
  const pts = smoothPath(o.path!), w = o.width ?? 400;
  band(b, pts, -35, 0, 0.25, '#d6c08e', PAT.earth);
  band(b, pts, 0, 10, 0.4, '#f3f8f2', PAT.plain);
  band(b, pts, 10, 150, 0.35, '#8fd6cc', PAT.water);
  // Open water out to `w` m from the stage's centre, filled radially so wide curves never fold; lit, this matches the globe's shallows.
  const inner = pts.map((q, i) => { const [x1, z1] = pts[Math.min(i + 1, pts.length - 1)], [x0, z0] = pts[Math.max(i - 1, 0)], l = Math.hypot(x1 - x0, z1 - z0) || 1; return [q[0] - ((z1 - z0) / l) * 150, q[1] + ((x1 - x0) / l) * 150]; });
  const at = (q: number[], r = 1) => [q[0] * r, 0.3, q[1] * r] as [number, number, number], far = (q: number[]) => at(q, w / (Math.hypot(q[0], q[1]) || 1));
  for (let i = 0; i + 1 < inner.length; i++) b.poly([at(inner[i]), far(inner[i]), far(inner[i + 1]), at(inner[i + 1])], o.color ?? '#99e1c8', PAT.plain, [[0, 0], [0, 0], [0, 0], [0, 0]]);
}

/** A small seeded random stream. */
export function rng(seed: number) {
  let s = (Math.floor(Math.abs(seed) * 9973) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length) % xs.length];

const C = {
  mud: ['#e4c38f', '#e9cf9f', '#dcb680', '#e6c89a'],
  roof: '#d8b47c',
  stone: '#d8ccb0',
  stoneDark: '#b9ab8e',
  templeStone: '#efe5cc',
  wood: '#8c6040',
  door: '#7a4f2e',
  open: '#3b2a1e',
  jar: '#c06a45',
  gold: PALETTE.warmGold,
  olive: ['#8d9f55', '#7f9350', '#97a85e'],
  palm: '#5f9a48',
  cloth: '#efe3c4',
  stripe: '#d98a4e',
  slate: '#9a9a94',
  earth: '#a88a5c',
  thatch: '#d6b05a',
};

/** An arch-topped opening (dark) drawn on a face at z, w wide and h tall to the crown. */
function arch(b: Builder, w: number, h: number, z: number, color: string, pattern: Pattern = PAT.plain, y0 = 0) {
  const r = w / 2;
  const pts: V3[] = [[-r, y0, z], [r, y0, z]];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    pts.push([Math.cos(a) * r, y0 + h - r + Math.sin(a) * r, z]);
  }
  b.poly(pts, color, pattern, pts.map((p) => [p[0] + r, p[1] - y0] as [number, number]));
}

function ladder(b: Builder, h: number, at: V3, rotY = 0) {
  b.with({ at, rotY }, () =>
    b.with({ rotX: -0.22 }, () => {
      b.box([0.12, h, 0.12], [-0.3, 0, 0], C.wood, PAT.wood);
      b.box([0.12, h, 0.12], [0.3, 0, 0], C.wood, PAT.wood);
      for (let y = 0.4; y < h - 0.1; y += 0.45) b.box([0.62, 0.08, 0.08], [0, y, 0], C.wood, PAT.plain, { ink: false });
    }),
  );
}

function jars(b: Builder, r: () => number, at: V3) {
  const n = 1 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const s = 0.7 + r() * 0.5;
    const x = at[0] + i * 0.55, z = at[2] + (r() - 0.5) * 0.4;
    b.cylinder(0.18 * s, 0.26 * s, 0.35 * s, 7, [x, at[1], z], C.jar);
    b.cylinder(0.26 * s, 0.12 * s, 0.3 * s, 7, [x, at[1] + 0.35 * s, z], C.jar);
  }
}

/** A flat-roofed mud-brick house with a parapet, beam ends, a plank door, windows, and sometimes a ladder, an upper room or an awning. */
function house(b: Builder, o: PieceOpts, size?: { w: number; d: number; h: number }) {
  const r = rng(o.seed);
  const w = size?.w ?? 5 + r() * 2.5, d = size?.d ?? 4.4 + r() * 2, h = size?.h ?? 3.8 + r() * 0.9;
  const wall = o.color ?? pick(r, C.mud);
  b.box([w, h, d], [0, 0, 0], wall, PAT.plaster, { top: C.roof, topPattern: PAT.earth });
  // Parapet around the roof.
  const t = 0.28, ph = 0.42;
  b.box([w, ph, t], [0, h, d / 2 - t / 2], wall, PAT.plaster);
  b.box([w, ph, t], [0, h, -d / 2 + t / 2], wall, PAT.plaster);
  b.box([t, ph, d - 2 * t], [w / 2 - t / 2, h, 0], wall, PAT.plaster);
  b.box([t, ph, d - 2 * t], [-w / 2 + t / 2, h, 0], wall, PAT.plaster);
  // Roof beams poking through the walls.
  const beams = Math.max(3, Math.round(w / 1.3));
  for (let i = 0; i < beams; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / beams;
    b.box([0.2, 0.2, 0.55], [x, h - 0.5, d / 2 + 0.27], C.wood, PAT.wood);
  }
  // Door with a lintel, tall enough for a figure to walk in (figures are 7 m before PIECE_SCALE), and windows.
  const dx = (r() - 0.5) * (w - 2.6);
  b.box([1.4, 3.0, 0.1], [dx, 0, d / 2 + 0.05], C.door, PAT.wood);
  b.box([1.85, 0.24, 0.24], [dx, 3.0, d / 2 + 0.1], C.wood, PAT.wood);
  const wx = dx > 0 ? dx - 1.9 : dx + 1.9;
  if (Math.abs(wx) < w / 2 - 0.5) b.box([0.55, 0.55, 0.06], [wx, h * 0.6, d / 2 + 0.03], C.open, PAT.window);
  b.box([0.5, 0.5, 0.06], [0, h * 0.6, -d / 2 - 0.03], C.open, PAT.window);
  b.with({ rotY: Math.PI / 2 }, () => b.box([0.5, 0.5, 0.06], [(r() - 0.5) * (d - 1.5), h * 0.6, w / 2 + 0.03], C.open));
  // An upper room on part of the roof.
  if (r() < 0.4) {
    const uw = w * (0.4 + r() * 0.2), ud = d * 0.55, uh = 2.2;
    const ux = (r() - 0.5) * (w - uw), uz = -d / 2 + ud / 2 + 0.3;
    b.box([uw, uh, ud], [ux, h, uz], wall, PAT.plaster, { top: C.roof, topPattern: PAT.earth });
    b.box([0.8, 1.5, 0.08], [ux, h, uz + ud / 2 + 0.04], C.door, PAT.wood);
    for (let i = 0; i < 3; i++) b.box([0.18, 0.18, 0.45], [ux - uw / 2 + ((i + 0.5) * uw) / 3, h + uh - 0.4, uz + ud / 2 + 0.22], C.wood, PAT.wood);
  }
  if (r() < 0.55) ladder(b, h + 0.5, [w / 2 + 0.45, 0, (r() - 0.5) * (d - 1.4)], Math.PI / 2);
  if (r() < 0.3) {
    // A cloth awning on poles over the door.
    const ax = dx, az = d / 2 + 1.1;
    for (const sx of [-1.1, 1.1]) b.box([0.12, 3.3, 0.12], [ax + sx, 0, az + 0.7], C.wood, PAT.wood);
    b.box([2.5, 0.08, 1.8], [ax, 3.3, az], pick(r, [C.cloth, C.stripe]), PAT.cloth);
  }
  jars(b, r, [dx + (dx > 0 ? -1.1 : 1.1), 0, d / 2 + 0.45]);
}

/** A larger two-storey house with a walled courtyard: the house of a rich man. */
function houseLarge(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const wall = o.color ?? '#ead2a4';
  // The main block, an upper storey with a loggia, and the courtyard wall in front.
  b.box([10, 5, 7], [0, 0, -1.5], wall, PAT.plaster, { top: C.roof, topPattern: PAT.earth });
  b.box([6, 3, 5], [-1.5, 5, -2.5], wall, PAT.plaster, { top: C.roof, topPattern: PAT.earth });
  for (let i = 0; i < 3; i++) b.cylinder(0.25, 0.22, 2.4, 8, [1.9 + i * 1.3, 5, 0.6], C.stone, PAT.stone);
  b.box([4.4, 0.4, 3], [2.8, 7.4, -0.6], C.wood, PAT.wood);
  for (let i = 0; i < 7; i++) b.box([0.22, 0.22, 0.55], [-4.3 + i * 1.45, 4.4, 2.25], C.wood, PAT.wood);
  b.box([1.2, 2.3, 0.1], [0, 0, 2.05], C.door, PAT.wood);
  for (const x of [-3, 3]) b.box([0.7, 0.8, 0.06], [x, 3, 2.03], C.open, PAT.window);
  // Courtyard: low walls, a gate, a well-head and a tree.
  b.box([10.4, 2, 0.5], [0, 0, 6], wall, PAT.plaster);
  b.box([0.5, 2, 4], [-4.95, 0, 4], wall, PAT.plaster);
  b.box([0.5, 2, 4], [4.95, 0, 4], wall, PAT.plaster);
  arch(b, 1.6, 2.6, 6.26, C.door, PAT.wood);
  b.box([2.4, 0.6, 0.7], [0, 2.4, 6], C.stone, PAT.stone);
  b.box([8.8, 0.05, 3.6], [0, 0, 4.1], C.stone, PAT.flag, { ink: false });
  b.cylinder(0.6, 0.6, 0.7, 8, [-2.6, 0, 4.2], C.stone, PAT.stone);
  tree(b, { seed: o.seed + 3 }, [2.8, 0, 4.4], 0.7);
  jars(b, r, [-4, 0, 2.6]);
}

/** A block of houses with alleys between them, so a city can be dense without authoring every house. */
function houses(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const n = 5 + Math.floor(r() * 3);
  const slots: V3[] = [[-8, 0, -6], [0, 0, -7], [8, 0, -6], [-8, 0, 3], [0, 0, 2], [8, 0, 3], [-3, 0, 10], [5, 0, 10]];
  for (let i = 0; i < n; i++) {
    const [x, , z] = slots[i];
    b.with({ at: [x + (r() - 0.5) * 1.5, 0, z + (r() - 0.5) * 1.5], rotY: (r() - 0.5) * 0.25 + (r() < 0.25 ? Math.PI : 0) }, () => house(b, { color: o.color, seed: o.seed * 7 + i * 13 }));
  }
}

function wall(b: Builder, o: PieceOpts) {
  const s = o.color ?? C.stone;
  b.box([10, 0.9, 1.9], [0, 0, 0], C.stoneDark, PAT.stone);
  b.box([10, 4.2, 1.4], [0, 0, 0], s, PAT.stone, { top: C.stoneDark, topPattern: PAT.flag });
  for (let i = 0; i < 5; i++) {
    b.box([1.1, 0.9, 0.5], [-4 + i * 2, 4.2, 0.45], s, PAT.stone);
    b.box([1.1, 0.5, 0.4], [-4 + i * 2, 4.2, -0.5], s, PAT.stone);
  }
}

/** A plastered courtyard wall with a stone coping, lower than a city wall. */
function wallLow(b: Builder, o: PieceOpts) {
  const s = o.color ?? '#e6cc9c';
  b.box([10, 2.6, 0.7], [0, 0, 0], s, PAT.plaster, { top: C.stoneDark, topPattern: PAT.flag });
  b.box([10.2, 0.3, 0.95], [0, 2.6, 0], C.stone, PAT.stone);
}

/**
 * A rich man's treasury (1 Ne 4:20): a squat stone strongroom on a plinth, with a heavy double door banded in
 * bronze, small barred windows high up, and a lamp either side of the door.
 */
function treasury(b: Builder, o: PieceOpts) {
  const s = o.color ?? '#cbbd9c';
  b.box([7.4, 0.6, 6.2], [0, 0, 0], C.stoneDark, PAT.stone);
  b.box([6.6, 4.6, 5.4], [0, 0.6, 0], s, PAT.stone, { top: C.stoneDark, topPattern: PAT.flag });
  b.box([7, 0.5, 5.8], [0, 5.2, 0], C.stone, PAT.stone);
  for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) b.box([0.7, 0.6, 0.6], [x, 5.7, 2.6], C.stone, PAT.stone);
  // Steps up to the door.
  b.box([2.8, 0.3, 0.9], [0, 0, 3.4], C.stone, PAT.stone);
  // The double door, banded and studded in bronze.
  const bronze = '#b5833a';
  b.box([2.2, 2.9, 0.14], [0, 0.6, 2.75], C.door, PAT.wood);
  for (const y of [1.1, 2.0, 2.9]) b.box([2.3, 0.18, 0.1], [0, 0.6 + y - 0.5, 2.84], bronze);
  b.box([0.12, 2.9, 0.1], [0, 0.6, 2.84], bronze);
  b.box([3.0, 0.45, 0.5], [0, 3.5, 2.85], C.stoneDark, PAT.stone);
  // Barred windows, high up.
  for (const x of [-2.2, 2.2]) {
    b.box([0.7, 0.45, 0.06], [x, 3.9, 2.73], C.open, PAT.window);
    for (const dx of [-0.18, 0, 0.18]) b.box([0.05, 0.45, 0.05], [x + dx, 3.9, 2.78], bronze, PAT.plain, { ink: false });
  }
  // Lamps beside the door.
  for (const x of [-1.6, 1.6]) {
    b.box([0.12, 0.12, 0.4], [x, 2.6, 2.9], bronze, PAT.plain, { ink: false });
    b.cylinder(0.14, 0.02, 0.35, 6, [x, 2.72, 3.1], '#ffd27a', PAT.glow, { cap: false });
  }
}

function tower(b: Builder, o: PieceOpts, h = 9) {
  const s = o.color ?? C.stone;
  b.box([4.6, 1, 4.6], [0, 0, 0], C.stoneDark, PAT.stone);
  b.box([4, h, 4], [0, 0, 0], s, PAT.stone, { top: C.stoneDark, topPattern: PAT.flag });
  b.box([4.7, 0.6, 4.7], [0, h - 0.6, 0], s, PAT.stone);
  for (const [x, z] of [[-1.85, -1.85], [0, -1.85], [1.85, -1.85], [-1.85, 1.85], [0, 1.85], [1.85, 1.85], [-1.85, 0], [1.85, 0]])
    b.box([0.95, 1.0, 0.95], [x, h, z], s, PAT.stone);
  for (const y of [h * 0.35, h * 0.62]) {
    b.box([0.2, 1.1, 0.05], [0, y, 2.02], C.open, PAT.window);
    b.with({ rotY: Math.PI / 2 }, () => b.box([0.2, 1.1, 0.05], [0, y, 2.02], C.open));
    b.with({ rotY: -Math.PI / 2 }, () => b.box([0.2, 1.1, 0.05], [0, y, 2.02], C.open));
  }
  arch(b, 1.2, 2.1, 2.02, C.door, PAT.wood);
}

function gate(b: Builder, o: PieceOpts) {
  const s = o.color ?? C.stone;
  b.with({ at: [-3.6, 0, 0] }, () => tower(b, o, 8.5));
  b.with({ at: [3.6, 0, 0] }, () => tower(b, o, 8.5));
  b.box([3.4, 7.2, 3.2], [0, 0, 0], s, PAT.stone, { top: C.stoneDark, topPattern: PAT.flag });
  for (const x of [-1.1, 0, 1.1]) b.box([0.8, 0.9, 0.6], [x, 7.2, 1.3], s, PAT.stone);
  // The arched gateway with its plank doors, front and back.
  arch(b, 2.6, 4.6, 1.61, C.open);
  b.box([1.15, 3.2, 0.12], [-0.62, 0, 1.55], C.door, PAT.wood);
  b.box([1.15, 3.2, 0.12], [0.62, 0, 1.55], C.door, PAT.wood);
  b.box([3.4, 0.45, 0.3], [0, 4.7, 1.72], C.stoneDark, PAT.stone);
  b.with({ rotY: Math.PI }, () => arch(b, 2.6, 4.6, 1.61, C.open));
}

function temple(b: Builder, o: PieceOpts) {
  const s = C.templeStone;
  // A stepped platform with a broad stair on its east face (+z here), the court, and the house itself.
  b.box([24, 1.3, 18], [0, 0, 0], C.stoneDark, PAT.stone, { top: C.stone, topPattern: PAT.flag });
  b.box([19, 1.3, 14], [0, 1.3, -0.5], C.stone, PAT.stone, { top: s, topPattern: PAT.flag });
  for (let i = 0; i < 5; i++) b.box([6, 0.52 * (i + 1), 0.7], [0, 0, 9 + 2.6 - i * 0.65], C.stone, PAT.stone);
  b.box([10, 7, 9], [0, 2.6, -2.2], o.color ?? s, PAT.stone, { top: C.stoneDark });
  // Porch: two great pillars before the door, under a lintel.
  for (const x of [-2.2, 2.2]) {
    b.cylinder(0.65, 0.6, 6, 10, [x, 2.6, 3.2], '#c9a35a', PAT.plain);
    b.cylinder(0.85, 0.85, 0.7, 10, [x, 8.6, 3.2], C.gold);
  }
  b.box([10.6, 1.1, 2.6], [0, 8.4, 2.4], s, PAT.stone);
  b.box([2.2, 4.2, 0.1], [0, 2.6, 2.33], C.door, PAT.wood);
  b.box([10.8, 0.45, 9.8], [0, 9.6, -2.2], C.gold, PAT.plain);
  for (let i = 0; i < 6; i++) b.box([0.6, 0.6, 0.6], [-4.5 + i * 1.8, 10.05, 2.3], C.gold);
  // The altar of burnt offering in the court, and a laver.
  b.box([2.6, 1.2, 2.6], [5.5, 2.6, 4.2], C.stoneDark, PAT.stone);
  b.cylinder(0.25, 0.08, 0.9, 6, [5.5, 3.8, 4.2], '#ffd27a', PAT.glow, { cap: false });
  b.cylinder(1.0, 1.2, 0.9, 10, [-5.8, 2.6, 4.4], '#b08a4a');
}

/**
 * A Bedouin-style "house of hair": a long, low tent of goat-hair cloth woven in dark stripes, its roof sagging
 * between rows of poles and pulled out by guy ropes, the back and sides walled with cloth and the front open
 * on a rug, with jars and a rolled blanket. Seeds vary the size, the cloth and the props.
 */
function tent(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const L = 7 + r() * 2.5, D = 4.6 + r() * 0.8;
  const front = 1.9, ridge = 2.5, back = 1.3;
  const light = o.color !== undefined || r() < 0.2;
  const stripes = light ? [o.color ?? '#d9c6a0', '#c8b088', '#e3d3b0', '#b0563a'] : ['#4a3a2e', '#5e4a3a', '#3e3128', '#6e5a44'];
  const under = light ? '#a8926e' : '#2e241d';
  const bays = 3;
  const sag = 0.28;
  // Roof height across the tent (z: +D/2 front, 0 ridge, -D/2 back) and along it (sagging between pole rows).
  const y = (x: number, z: number) => {
    const t = z >= 0 ? z / (D / 2) : -z / (D / 2);
    const base = z >= 0 ? ridge + (front - ridge) * t : ridge + (back - ridge) * t;
    const u = ((x + L / 2) / L) * bays;
    return base - sag * Math.pow(Math.sin(Math.PI * u), 2) * (1 - 0.5 * t);
  };
  const nx = bays * 4, nz = 6;
  for (let iz = 0; iz < nz; iz++) {
    const z0 = D / 2 - (iz * D) / nz, z1 = D / 2 - ((iz + 1) * D) / nz;
    const color = stripes[iz % stripes.length];
    for (let ix = 0; ix < nx; ix++) {
      const x0 = -L / 2 + (ix * L) / nx, x1 = -L / 2 + ((ix + 1) * L) / nx;
      const p: V3[] = [[x0, y(x0, z0), z0], [x1, y(x1, z0), z0], [x1, y(x1, z1), z1], [x0, y(x0, z1), z1]];
      b.quad(p[0], p[1], p[2], p[3], color, PAT.cloth, false);
      b.quad(p[3], p[2], p[1], p[0], under, PAT.cloth, false); // the underside, seen through the open front
    }
  }
  // Cloth walls: the back, and each side from the back to the ridge; the front half of the sides is open.
  const wall = light ? '#cbb68e' : '#46372b';
  for (let ix = 0; ix < nx; ix++) {
    const x0 = -L / 2 + (ix * L) / nx, x1 = -L / 2 + ((ix + 1) * L) / nx;
    const q: V3[] = [[x1, 0, -D / 2], [x0, 0, -D / 2], [x0, y(x0, -D / 2), -D / 2], [x1, y(x1, -D / 2), -D / 2]];
    b.quad(q[0], q[1], q[2], q[3], wall, PAT.cloth, false);
    b.quad(q[3], q[2], q[1], q[0], under, PAT.cloth, false); // its inside, seen through the open front
    // A short valance hanging from the front edge, both faces.
    const f0: V3 = [x0, y(x0, D / 2), D / 2], f1: V3 = [x1, y(x1, D / 2), D / 2];
    const v: V3[] = [[x0, f0[1] - 0.45, D / 2], [x1, f1[1] - 0.45, D / 2], f1, f0];
    b.quad(v[0], v[1], v[2], v[3], stripes[0], PAT.cloth, false);
    b.quad(v[3], v[2], v[1], v[0], under, PAT.cloth, false);
  }
  for (const sx of [-1, 1]) {
    const x = (sx * L) / 2;
    const pts: V3[] = [[x, 0, -D / 2], [x, 0, 0.3], [x, y(x, 0.3), 0.3], [x, y(x, 0), 0], [x, y(x, -D / 2), -D / 2]];
    b.poly(sx > 0 ? pts : [...pts].reverse(), wall, PAT.cloth, pts.map((q) => [q[2], q[1]] as [number, number]));
    b.poly(sx > 0 ? [...pts].reverse() : pts, under, PAT.cloth, pts.map((q) => [q[2], q[1]] as [number, number]));
  }
  // Poles under each row, a rug on the floor inside, and the guy ropes and pegs in front and behind.
  for (let k = 0; k <= bays; k++) {
    const x = -L / 2 + (k * L) / bays;
    for (const z of [D / 2, 0]) b.box([0.12, y(x, z), 0.12], [x, 0, z], C.wood, PAT.wood);
    for (const [z, dir] of [[D / 2, 1], [-D / 2, -1]] as const)
      b.with({ at: [x, y(x, z) * 0.98, z], rotX: -dir * 0.95 }, () => {
        const len = (y(x, z) * 0.98) / Math.cos(0.95);
        b.box([0.03, len, 0.03], [0, -len, 0], '#b9a682', PAT.plain, { ink: false });
        b.box([0.1, 0.3, 0.1], [0, -len - 0.1, 0], C.wood, PAT.wood, { ink: false });
      });
  }
  b.box([L * 0.7, 0.04, D * 0.55], [0, 0, D * 0.12], pick(r, ['#9e3b2c', '#8a4a2a', '#7a3a3a']), PAT.cloth, { ink: false });
  // A rolled blanket and a few jars by the door.
  b.with({ at: [-L * 0.28, 0.25, D / 2 + 0.4], rotZ: Math.PI / 2 }, () => b.cylinder(0.25, 0.25, 1.2, 8, [0, -0.6, 0], '#c9b48e', PAT.cloth));
  jars(b, r, [L * 0.25, 0, D / 2 + 0.6]);
  if (r() < 0.6) jars(b, r, [-L / 2 - 0.5, 0, D * 0.1]);
}

function tree(b: Builder, o: PieceOpts, at: V3 = [0, 0, 0], k = 1) {
  const r = rng(o.seed);
  b.with({ at, scale: k }, () => {
    // A gnarled olive trunk in two crooked pieces.
    const lean = (r() - 0.5) * 0.5;
    b.with({ rotZ: lean }, () => b.cylinder(0.42, 0.3, 1.8, 6, [0, 0, 0], C.wood, PAT.wood));
    b.with({ at: [-Math.sin(lean) * 1.8, 1.7, 0], rotZ: -lean * 1.2, rotX: (r() - 0.5) * 0.4 }, () => b.cylinder(0.3, 0.22, 1.5, 6, [0, 0, 0], C.wood, PAT.wood));
    const g = o.color ?? pick(r, C.olive);
    b.blob(1.7, [0, 3.7, 0], g, PAT.foliage, [1.2, 0.8, 1.1], 0.3, o.seed);
    b.blob(1.2, [1.2, 3.3, 0.5], pick(r, C.olive), PAT.foliage, [1, 0.8, 1], 0.3, o.seed + 1);
    b.blob(1.1, [-1.1, 3.4, -0.4], pick(r, C.olive), PAT.foliage, [1, 0.8, 1], 0.3, o.seed + 2);
  });
}

function palm(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  // A curved, ringed trunk.
  const bend = 0.12 + r() * 0.1;
  let x = 0, y = 0;
  for (let i = 0; i < 5; i++) {
    b.with({ at: [x, y, 0], rotZ: -bend * i }, () => b.cylinder(0.32 - i * 0.03, 0.29 - i * 0.03, 1.25, 6, [0, 0, 0], '#9a7550', PAT.wood));
    x += Math.sin(bend * i) * 1.2;
    y += Math.cos(bend * i) * 1.2;
  }
  const g = o.color ?? C.palm;
  // Fronds: drooping blades, both faces.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + r();
    const cx = Math.cos(a), cz = -Math.sin(a);
    const tip: V3 = [x + cx * 3.2, y - 1.1, cz * 3.2];
    const mid: V3 = [x + cx * 1.6, y + 0.45, cz * 1.6];
    const side: V3 = [-cz * 0.45, 0, cx * 0.45];
    const p0: V3 = [x, y + 0.2, 0];
    const m1: V3 = [mid[0] + side[0], mid[1], mid[2] + side[2]], m2: V3 = [mid[0] - side[0], mid[1], mid[2] - side[2]];
    b.poly([p0, m2, tip, m1], g, PAT.foliage, [[0, 0], [1.6, -0.4], [3.2, 0], [1.6, 0.4]]);
    b.poly([p0, m1, tip, m2], '#4f8a40', PAT.foliage, [[0, 0], [1.6, 0.4], [3.2, 0], [1.6, -0.4]]);
  }
  b.blob(0.4, [x, y - 0.2, 0], '#b07a3a', PAT.plain);
}

const rock = (b: Builder, o: PieceOpts) => {
  const r = rng(o.seed);
  b.blob(1.9, [0, 0.9, 0], o.color ?? C.slate, PAT.plain, [1.4, 0.85, 1.1], 0.45, o.seed);
  if (r() < 0.6) b.blob(1.0, [1.8, 0.4, 0.6], o.color ?? '#a6a49c', PAT.plain, [1.2, 0.8, 1], 0.4, o.seed + 1);
};

function cave(b: Builder, o: PieceOpts) {
  const c = o.color ?? C.slate;
  b.blob(4.2, [0, 1.6, -1], c, PAT.plain, [1.5, 0.9, 1.1], 0.35, o.seed);
  b.blob(2.6, [3.6, 0.9, 0.2], '#a19f96', PAT.plain, [1.2, 0.9, 1], 0.4, o.seed + 1);
  b.blob(2.2, [-3.8, 0.8, 0.4], '#8f8e88', PAT.plain, [1.2, 0.9, 1], 0.4, o.seed + 2);
  arch(b, 2.6, 2.6, 3.05, C.open, PAT.plain, 0);
}

const altar = (b: Builder, o: PieceOpts) => {
  b.box([3.4, 0.4, 2.6], [0, 0, 0], C.stoneDark, PAT.stone);
  b.box([2.4, 1.1, 1.6], [0, 0.4, 0], o.color ?? C.stone, PAT.stone, { top: C.slate });
  for (const x of [-1.6, 1.6]) {
    b.cylinder(0.25, 0.3, 0.7, 7, [x, 0, 1.2], '#8a6a3a');
    b.cylinder(0.18, 0.02, 0.6, 6, [x, 0.7, 1.2], '#ffd27a', PAT.glow, { cap: false });
  }
};

const well = (b: Builder, o: PieceOpts) => {
  b.cylinder(1.4, 1.4, 1.1, 10, [0, 0, 0], o.color ?? C.stone, PAT.stone, { top: '#3f7f8a' });
  for (const x of [-1.2, 1.2]) b.box([0.18, 2.6, 0.18], [x, 1.1, 0], C.wood, PAT.wood);
  b.box([2.8, 0.18, 0.18], [0, 3.5, 0], C.wood, PAT.wood);
  b.cylinder(0.25, 0.3, 0.4, 7, [0.3, 2.2, 0], C.wood, PAT.wood);
};

/** A boat hull from a deck outline, tapering to its keel. */
/**
 * A planked hull: a keel, then STRAKES planks a side laid from the keel up, each running bow to stern, then
 * the deck. With `build`, each goes on as a build step (Builder.part); returns the seconds that takes.
 */
function hull(b: Builder, len: number, beam: number, depth: number, color: string, build = false) {
  const n = 9, STRAKES = 5;
  const deck: V3[] = [], keel: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = -len / 2 + t * len;
    const w = beam / 2 * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * t)), 0.7);
    deck.push([x, depth + Math.pow(Math.abs(t - 0.5) * 2, 3) * 0.8, w]);
    keel.push([x * 0.92, Math.pow(Math.abs(t - 0.5) * 2, 3) * depth * 0.7, w * 0.35]);
  }
  const m = (p: V3): V3 => [p[0], p[1], -p[2]];
  const bow: V3 = [-len / 2, 0, 0];
  const step = (after: number, f: () => void) => (build ? b.part(after, bow, 0, f) : f());
  // Between keel and deck the side bellies out a little.
  const side = (i: number, f: number): V3 => {
    const [k, d] = [keel[i], deck[i]];
    return [k[0] + (d[0] - k[0]) * f, k[1] + (d[1] - k[1]) * f, k[2] + (d[2] - k[2]) * f + Math.sin(Math.PI * f) * d[2] * 0.15];
  };
  step(0, () => {
    for (let i = 0; i < n; i++) b.quad(m(keel[i]), m(keel[i + 1]), keel[i + 1], keel[i], '#6e4a30', PAT.wood, false);
    // The floor inside, with the keel: the sea never shows through the bottom while the planks go on.
    for (let i = 0; i < n; i++) b.quad(m(side(i, 0.3)), m(side(i + 1, 0.3)), side(i + 1, 0.3), side(i, 0.3), '#5e3e28', PAT.wood, false);
  });
  for (let s = 0; s < STRAKES; s++)
    step(0.25 + s * 0.3, () => {
      const c = s % 2 ? color : '#9a6c48';
      for (let i = 0; i < n; i++) {
        const [a0, a1, d1, d0] = [side(i, s / STRAKES), side(i + 1, s / STRAKES), side(i + 1, (s + 1) / STRAKES), side(i, (s + 1) / STRAKES)];
        b.quad(a0, a1, d1, d0, c, PAT.wood);
        b.quad(m(a1), m(a0), m(d0), m(d1), c, PAT.wood);
      }
    });
  const t = 0.25 + STRAKES * 0.3;
  step(t, () => {
    for (let i = 0; i < n; i++) {
      const a = deck[i], c = deck[i + 1];
      b.quad(m(a), m(c), c, a, '#a8784c', PAT.wood, false);
    }
  });
  return build ? t + 0.2 : 0;
}

/**
 * Nephi's ship, finished (1 Ne 18:4). The text says only that it was not built "after the manner of men"
 * (18:2), so it follows no real ship: a deep, rounded hull whose stem and stern sweep up and curl inward, a
 * deckhouse, and one mast with a striped sail.
 */
function ship(b: Builder, o: PieceOpts) {
  // It builds itself as the scene appears (Builder.part): the keel and the planks laid bow to stern from the
  // bottom up, the deck, the curled posts, the deckhouse, the mast and yard, and the sail unrolls.
  const t = hull(b, 12, 4, 1.8, o.color ?? '#8c6040', true);
  for (const sx of [-1, 1]) postCurl(b, [sx * 5.7, 1.6, 0], sx, 3.6, '#7a5434', t);
  // The deckhouse narrows toward the stern with the hull, so its corners stay on the deck.
  b.part(t + 0.7, [0, 1.8, 0], 1, () => {
    const [x0, x1, z0, z1, y0, y1] = [-5.1, -2.7, 0.85, 1.42, 1.8, 3.1], c = '#9a6c44';
    b.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], c, PAT.wood);
    b.quad([x1, y0, -z1], [x0, y0, -z0], [x0, y1, -z0], [x1, y1, -z1], c, PAT.wood);
    b.quad([x1, y0, z1], [x1, y0, -z1], [x1, y1, -z1], [x1, y1, z1], c, PAT.wood);
    b.quad([x0, y0, -z0], [x0, y0, z0], [x0, y1, z0], [x0, y1, -z0], c, PAT.wood);
    b.quad([x0, y1, z0], [x1, y1, z1], [x1, y1, -z1], [x0, y1, -z0], c, PAT.wood);
  });
  b.part(t + 1.0, [0, 1.8, 0], 1, () => b.cylinder(0.18, 0.14, 9.5, 6, [0.5, 1.8, 0], C.wood, PAT.wood));
  b.part(t + 1.3, [0.5, 9.6, 0], 2, () => b.box([0.16, 0.16, 5.4], [0.5, 9.6, 0], C.wood, PAT.wood));
  // A bellied sail, unrolling down from the yard.
  const s: V3[][] = [];
  for (let j = 0; j <= 2; j++) s.push([-2.6, 0, 2.6].map((z, i) => [0.75 + (i === 1 ? 0.6 : 0.2) * (j === 1 ? 1.3 : 1), 9.4 - j * 2.7, z] as V3));
  b.part(t + 1.6, [0, 9.4, 0], 1, () => {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        b.quad(s[j + 1][i], s[j + 1][i + 1], s[j][i + 1], s[j][i], C.cloth, PAT.cloth, false);
        b.quad(s[j][i], s[j][i + 1], s[j + 1][i + 1], s[j + 1][i], '#ddd0b0', PAT.cloth, false);
      }
  });
  b.part(t + 1.9, [0.5, 0, 0], 0, () => b.poly([[0.5, 11.2, 0], [0.5, 10.5, 0], [-1.2, 10.85, 0]], C.stripe, PAT.plain, [[0, 0], [0, 0.7], [1.7, 0.35]]));
}

function barge(b: Builder, o: PieceOpts) {
  hull(b, 9, 3.4, 1.4, o.color ?? '#8c6040');
  // A tight cover over the whole boat, like the style board's covered barge.
  const n = 7, L = 7;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI;
    const p = (a: number, x: number): V3 => [x, 1.4 + Math.sin(a) * 1.6, Math.cos(a) * 1.55];
    b.quad(p(a0, -L / 2), p(a0, L / 2), p(a1, L / 2), p(a1, -L / 2), C.thatch, PAT.thatch);
  }
  for (const x of [-L / 2, L / 2]) {
    const pts = Array.from({ length: n + 1 }, (_, i) => [x, 1.4 + Math.sin((i / n) * Math.PI) * 1.6, Math.cos((i / n) * Math.PI) * 1.55] as V3);
    b.poly(x > 0 ? pts : pts.slice().reverse(), '#a8784c', PAT.wood, pts.map((q) => [q[2], q[1]] as [number, number]));
  }
}

function palisade(b: Builder, o: PieceOpts) {
  const c = o.color ?? C.wood;
  for (let i = 0; i < 12; i++) {
    const h = 3.6 + Math.sin(i * 2.3 + o.seed) * 0.3;
    b.cylinder(0.42, 0.42, h, 6, [-5.5 + i, 0, 0], c, PAT.wood, { cap: false });
    b.cylinder(0.42, 0, 0.8, 6, [-5.5 + i, h, 0], '#a27a52', PAT.wood);
  }
  for (const y of [1.0, 2.6]) b.box([12, 0.22, 0.2], [0, y, 0.45], '#6e4a30', PAT.wood);
}

function earthwork(b: Builder, o: PieceOpts) {
  b.blob(2.4, [0, 0.2, 0], o.color ?? C.earth, PAT.earth, [4.2, 0.75, 1.1], 0.2, o.seed);
  for (let i = 0; i < 6; i++) b.with({ at: [-4.5 + i * 1.8, 1.6, 0], rotZ: (i % 2 ? 0.15 : -0.15) }, () => b.cylinder(0.12, 0, 1.6, 5, [0, 0, 0], '#7a5a3a', PAT.wood));
}

/** The pillar of fire that "dwelt upon a rock" before Lehi (1 Ne 1:6): light, not flame, resting on its rock. */
const pillarOfFire = (b: Builder, o: PieceOpts) => {
  b.blob(2.2, [0, 0.9, 0], C.slate, PAT.plain, [1.3, 0.75, 1.1], 0.4, o.seed);
  b.blob(1.2, [2.0, 0.4, 0.8], '#a6a49c', PAT.plain, [1.2, 0.8, 1], 0.4, o.seed + 1);
  const top = 2.3;
  b.cylinder(2.0, 1.7, 1.2, 12, [0, top - 0.4, 0], '#fff2c8', PAT.glow, { cap: false });
  b.cylinder(1.7, 1.1, 13, 12, [0, top + 0.8, 0], '#ffe6a6', PAT.glow, { cap: false });
  b.cylinder(1.1, 0.15, 3.5, 12, [0, top + 13.8, 0], '#fff2c8', PAT.glow, { cap: false });
};

function rameumptom(b: Builder, o: PieceOpts) {
  const s = o.color ?? C.stone;
  b.box([6, 2.5, 6], [0, 0, 0], C.stoneDark, PAT.stone);
  b.box([4.4, 4, 4.4], [0, 2.5, 0], s, PAT.stone);
  b.box([3, 3, 3], [0, 6.5, 0], s, PAT.stone, { top: C.gold });
  for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) b.box([0.15, 1, 0.15], [x, 9.5, z], C.gold);
  for (let i = 0; i < 6; i++) b.box([1.4, 0.45, 0.6], [0, i * 0.45, 3.3 + 2.4 - i * 0.45], C.stoneDark, PAT.stone);
}


/** A low bed: a wooden frame, a mattress, a blanket and a bolster (1 Ne 1:7). */
function bed(b: Builder, o: PieceOpts) {
  b.box([7.4, 0.3, 2.8], [0, 0, 0], C.wood, PAT.wood);
  b.box([7.2, 0.28, 2.6], [0, 0.3, 0], '#efe3c4', PAT.cloth, { ink: false });
  b.box([4.4, 0.08, 2.7], [0.9, 0.58, 0], o.color ?? '#9e3b2c', PAT.cloth);
  b.box([1.1, 0.35, 2.2], [-3.0, 0.58, 0], '#e3d3b0', PAT.cloth);
}

/**
 * A house opened like a doll's house so the room inside shows (1 Ne 1:7, "he returned to his own house at
 * Jerusalem; and he cast himself upon his bed"): a plastered floor, the back and side walls, a low front wall
 * either side of the doorway, a strip of roof at the back on beams, and inside a bed, a lamp, a chest and jars.
 */
function houseOpen(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const W = 12, D = 9, H = 3.6, t = 0.4, f = 0.35;
  const wall = o.color ?? '#ead2a4';
  b.box([W + 0.6, f, D + 0.6], [0, 0, 0], C.stoneDark, PAT.stone, { top: '#e2cfa6', topPattern: PAT.plaster });
  b.box([W, H, t], [0, f, -D / 2 + t / 2], wall, PAT.plaster, { top: C.roof });
  for (const sx of [-1, 1]) {
    // Side walls step down toward the front, as if cut away.
    b.box([t, H, D * 0.55], [sx * (W / 2 - t / 2), f, -D / 2 + (D * 0.55) / 2], wall, PAT.plaster, { top: C.roof });
    b.box([t, H * 0.45, D * 0.45], [sx * (W / 2 - t / 2), f, D / 2 - (D * 0.45) / 2], wall, PAT.plaster, { top: C.roof });
    b.box([W * 0.32, 0.9, t], [sx * (W / 2 - W * 0.16), f, D / 2 - t / 2], wall, PAT.plaster, { top: C.roof });
  }
  // A strip of roof over the back of the room, on beams that run out over the open part.
  b.box([W + 0.4, 0.35, 2.4], [0, f + H, -D / 2 + 1.2], C.roof, PAT.earth);
  for (let i = 0; i < 6; i++) b.box([0.22, 0.22, D * 0.62], [-W / 2 + 1 + i * ((W - 2) / 5), f + H - 0.1, -D / 2 + D * 0.31], C.wood, PAT.wood);
  // A window high in the back wall, a rug, the bed against the back wall, a lamp on a stand, a chest, jars.
  b.box([0.7, 0.7, 0.06], [2.5, f + 2.2, -D / 2 + t + 0.03], C.open, PAT.window);
  b.box([6.5, 0.04, 3.4], [0.8, f, 1.2], pick(r, ['#9e3b2c', '#7a3a3a', '#8a4a2a']), PAT.cloth, { ink: false });
  b.with({ at: [-0.6, f, -1.7] }, () => bed(b, { seed: o.seed + 1, color: '#6e5a44' }));
  b.cylinder(0.12, 0.12, 1.5, 6, [3.9, f, -2.6], C.wood, PAT.wood);
  b.cylinder(0.3, 0.2, 0.2, 7, [3.9, f + 1.5, -2.6], '#c06a45');
  b.cylinder(0.1, 0.02, 0.3, 6, [3.9, f + 1.7, -2.6], '#ffd27a', PAT.glow, { cap: false });
  b.box([1.6, 0.9, 1.0], [-4.9, f, 1.6], C.wood, PAT.wood, { top: '#7a4f2e' });
  jars(b, r, [3.6, f, 2.6]);
}

/** A stretch of river, 40 m, running north and south (rotate it): water between earthen banks, with reeds. */
function stream(b: Builder, o: PieceOpts) {
  if (o.path) return riverAlong(b, o);
  const r = rng(o.seed);
  // A little longer than 40 m so consecutive pieces overlap where a river bends.
  const L = 11, w = 3.6;
  b.box([w, 0.06, L], [0, 0.03, 0], o.color ?? '#5fb3b3', PAT.water, { ink: false });
  for (const sx of [-1, 1]) {
    b.box([0.9, 0.22, L], [sx * (w / 2 + 0.35), 0, 0], '#b39a6a', PAT.earth, { ink: false });
    for (let i = 0; i < 5; i++) {
      const z = -L / 2 + r() * L, x = sx * (w / 2 + 0.2 + r() * 0.4);
      for (let k = 0; k < 3; k++) b.cylinder(0.05, 0.01, 0.9 + r() * 0.6, 4, [x + (r() - 0.5) * 0.4, 0.2, z + (r() - 0.5) * 0.4], '#6f8a3a', PAT.plain);
    }
    if (r() < 0.7) b.blob(0.3, [sx * (w / 2 + 0.5), 0.2, -L / 2 + r() * L], C.slate, PAT.plain, [1.2, 0.6, 1], 0.4, o.seed + 7);
  }
}

/** The sea's edge along 30 m of shore (120 m drawn): wet sand, a line of foam, the shallows and the deeper water, which lie to the piece's south (+z). */
function sea(b: Builder, o: PieceOpts) {
  if (o.path) return shoreAlong(b, o);
  const L = 30;
  b.box([L, 0.05, 2.4], [0, 0.02, -1.2], '#d6c08e', PAT.earth, { ink: false });
  b.box([L, 0.07, 0.7], [0, 0.03, 0.35], '#f3f8f2', PAT.plain, { ink: false });
  b.box([L, 0.06, 5], [0, 0.025, 3.2], '#8fd6cc', PAT.water, { ink: false });
  b.box([L, 0.05, 12], [0, 0.02, 11.7], o.color ?? '#3fb0b0', PAT.water, { ink: false });
}

/**
 * The open sea round a ship lying east and west at the middle: crests of foam over lighter water, drawn flat on
 * the globe's sea, and the wash along the hull. `width` is the ship's length.
 */
function swell(b: Builder, o: PieceOpts) {
  const r = rng(o.seed), foam = '#e6f2f0', light = o.color ?? '#4a8db0';
  /** A crest lying west to east: a crescent `L` long, bowed to the south, `d` deep at its middle. */
  const crest = (x: number, z: number, L: number, d: number, y: number, color: string) => {
    const at = (t: number, k: number): V3 => [x + (t - 0.5) * L, y, z + Math.sin(Math.PI * t) * k];
    for (let i = 0; i < 8; i++) b.quad(at(i / 8, d * 2), at((i + 1) / 8, d * 2), at((i + 1) / 8, d), at(i / 8, d), color, PAT.plain, false);
  };
  const half = (o.width ?? 320) / 2;
  for (let i = 0; i < 150; i++) {
    // Farther crests are longer, so they still read near the horizon.
    const z = 50 - 330 * Math.pow(r(), 1.5), x = (r() - 0.5) * (260 - z), L = 7 + r() * 7 + Math.max(0, -z) * 0.05;
    if (Math.abs(x) < half / 4 + 8 && Math.abs(z) < half / 8 + 4) continue; // under the ship
    crest(x, z, L, L * 0.12, 0.2, light);
    crest(x + L * 0.06, z + L * 0.1, L * 0.7, L * 0.05, 0.3, foam);
  }
  // The wash along the waterline: a ragged ring of foam.
  const [a, c] = [half / 4, half / 15], N = 48;
  const ring = (t: number, k: number): V3 => [Math.cos(t) * (a + k), 0.35, Math.sin(t) * (c + k)];
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2, w = (k: number) => 0.4 + 0.7 * Math.abs(Math.sin(k * 2.4));
    b.quad(ring(t1, -3), ring(t0, -3), ring(t0, w(i)), ring(t1, w(i + 1)), foam, PAT.plain, false);
  }
}

/** A smith's hearth (1 Ne 17:11): a ring of stones round a fire, a bellows of skins, an anvil stone, a hammer. */
function forge(b: Builder, o: PieceOpts) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    b.blob(0.32, [Math.cos(a) * 1.0, 0.2, Math.sin(a) * 1.0], i % 2 ? C.slate : C.stoneDark, PAT.plain, [1.1, 0.8, 1], 0.4, o.seed + i);
  }
  b.cylinder(0.75, 0.75, 0.1, 9, [0, 0, 0], '#3a2a20');
  b.cylinder(0.55, 0.05, 1.1, 7, [0, 0.1, 0], '#ff9a3a', PAT.glow, { cap: false });
  b.cylinder(0.3, 0.02, 0.8, 6, [0.1, 0.1, 0.1], '#ffe08a', PAT.glow, { cap: false });
  // The bellows: a skin bag with two wooden boards and a nozzle into the fire.
  b.blob(0.55, [2.0, 0.35, 0.4], '#9a6a44', PAT.plain, [1.3, 0.55, 0.9], 0.2, o.seed + 20);
  b.box([1.4, 0.08, 0.9], [2.1, 0.62, 0.4], C.wood, PAT.wood);
  b.box([0.12, 0.12, 0.9], [1.25, 0.2, 0.25], '#6e4a30', PAT.wood);
  // The anvil stone, with a hammer and tongs.
  b.box([0.9, 0.75, 0.7], [-2.0, 0, 0.3], '#8a8a84', PAT.stone, { top: '#a6a49c' });
  b.box([0.6, 0.12, 0.12], [-2.0, 0.75, 0.2], C.wood, PAT.wood);
  b.box([0.18, 0.18, 0.3], [-2.25, 0.75, 0.2], '#6a6a66');
  b.box([0.08, 0.06, 1.0], [-1.6, 0.76, 0.45], '#5a5a56');
}

/** An outcrop of ore with bright veins (1 Ne 17:16; 18:25): `gold` (gold and silver) or `copper`. */
function ore(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const copper = o.variant === 'copper';
  const veins = copper ? ['#3f9a7a', '#b5653a', '#5fb08a'] : ['#e2b84a', '#d8dce0', '#f0cf6a'];
  b.blob(1.7, [0, 0.8, 0], o.color ?? '#8f8a80', PAT.plain, [1.3, 0.85, 1.0], 0.45, o.seed);
  b.blob(1.0, [1.6, 0.4, 0.5], '#a19f96', PAT.plain, [1.1, 0.8, 1], 0.4, o.seed + 1);
  for (let i = 0; i < 5; i++)
    b.with({ at: [(r() - 0.5) * 1.8, 0.6 + r() * 1.2, 1.25 + r() * 0.2], rotZ: (r() - 0.5) * 1.6 }, () => b.box([0.9 + r() * 0.8, 0.14, 0.12], [0, 0, 0], veins[i % veins.length], PAT.plain, { ink: false }));
  for (let i = 0; i < 4; i++) b.blob(0.28, [-1.2 + i * 0.8, 0.15, 1.8 + r() * 0.4], i % 2 ? veins[0] : '#8f8a80', PAT.plain, [1, 0.7, 1], 0.5, o.seed + 9 + i);
}

/** A stack of hewn timbers with an adze beside it (1 Ne 18:1). */
function timber(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 4 - layer; i++) b.box([7 + r() * 0.6, 0.5, 0.5], [(r() - 0.5) * 0.3, layer * 0.5, -0.9 + i * 0.6 + layer * 0.3], pick(r, ['#a8784c', '#9a6c44', '#b0845a']), PAT.wood);
  b.box([0.8, 0.12, 0.12], [2.2, 0, 1.6], C.wood, PAT.wood);
  b.box([0.12, 0.08, 0.35], [2.6, 0.04, 1.6], '#6a6a66');
  for (let i = 0; i < 6; i++) b.box([0.25, 0.03, 0.12], [(r() - 0.5) * 6, 0, 1.2 + r() * 0.8], '#d9b98a', PAT.plain, { ink: false });
}

/** A tilled field of young shoots (1 Ne 18:24): ridged earth in rows. */
function field(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const W = 10, D = 7, rows = 6;
  b.box([W, 0.12, D], [0, 0, 0], '#8a6a44', PAT.earth, { ink: false });
  for (let i = 0; i < rows; i++) {
    const z = -D / 2 + ((i + 0.5) * D) / rows;
    b.box([W - 0.6, 0.16, 0.5], [0, 0.12, z], '#6e5034', PAT.earth, { ink: false });
    for (let k = 0; k < 12; k++) b.cylinder(0.14, 0, 0.45 + r() * 0.3, 4, [-W / 2 + 0.6 + (k + r() * 0.5) * ((W - 1.2) / 12), 0.28, z], pick(r, ['#7fae4a', '#8fbf55', '#6f9a3e']), PAT.plain);
  }
}

/** One of the beasts found in the land (1 Ne 18:25), life size, from the side; `variant` picks the kind. */
function beast(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  const kinds = ['cow', 'ox', 'ass', 'horse', 'goat', 'wild-goat'];
  const kind = o.variant && kinds.includes(o.variant) ? o.variant : pick(r, kinds);
  const spec: Record<string, { L: number; H: number; leg: number; color: string; dark: string; horns?: number; ears?: number; mane?: boolean }> = {
    cow: { L: 2.0, H: 0.8, leg: 0.75, color: '#c9a27a', dark: '#6e4a30', horns: 0.15 },
    ox: { L: 2.3, H: 0.95, leg: 0.8, color: '#8a5a3a', dark: '#4a3020', horns: 0.35 },
    ass: { L: 1.5, H: 0.6, leg: 0.75, color: '#9a948a', dark: '#5a564e', ears: 0.4 },
    horse: { L: 2.0, H: 0.75, leg: 1.0, color: '#7a5034', dark: '#3a2618', mane: true },
    goat: { L: 1.1, H: 0.45, leg: 0.5, color: '#d8d0c0', dark: '#6a5a4a', horns: 0.2 },
    'wild-goat': { L: 1.2, H: 0.5, leg: 0.55, color: '#a8865a', dark: '#4a3828', horns: 0.6 },
  };
  const s = spec[kind];
  const y = s.leg;
  b.blob(s.H * 0.75, [0, y + s.H * 0.45, 0], o.color ?? s.color, PAT.plain, [s.L / (s.H * 1.5), 1, 0.75], 0.15, o.seed);
  for (const [x, z] of [[-s.L * 0.36, 0.22], [-s.L * 0.36, -0.22], [s.L * 0.34, 0.22], [s.L * 0.34, -0.22]])
    b.cylinder(0.09 * (s.H / 0.6), 0.07 * (s.H / 0.6), y + 0.1, 5, [x, 0, z * (s.H / 0.7)], s.dark, PAT.plain);
  // Neck and head, held forward and up; a tail behind.
  const hx = s.L * 0.55, hy = y + s.H * (kind === 'horse' ? 1.35 : 1.05);
  b.with({ at: [s.L * 0.42, y + s.H * 0.55, 0], rotZ: -0.7 }, () => b.box([s.H * 0.38, s.H * 0.75, s.H * 0.32], [0, 0, 0], o.color ?? s.color));
  b.box([s.H * 0.65, s.H * 0.36, s.H * 0.32], [hx, hy - s.H * 0.18, 0], o.color ?? s.color);
  b.box([s.H * 0.2, s.H * 0.18, s.H * 0.3], [hx + s.H * 0.38, hy - s.H * 0.18, 0], s.dark);
  b.with({ at: [-s.L * 0.5, y + s.H * 0.7, 0], rotZ: 0.4 }, () => b.box([0.06, s.H * 0.7, 0.06], [0, -s.H * 0.7, 0], s.dark));
  if (s.horns)
    for (const z of [-0.12, 0.12]) b.with({ at: [hx - s.H * 0.1, hy + s.H * 0.15, z * (s.H / 0.5)], rotZ: kind === 'wild-goat' ? 0.9 : 0.2, rotX: z > 0 ? -0.4 : 0.4 }, () => b.cylinder(0.04, 0.01, s.horns!, 4, [0, 0, 0], '#e8dcc0'));
  if (s.ears) for (const z of [-0.08, 0.08]) b.with({ at: [hx - s.H * 0.15, hy + s.H * 0.15, z], rotZ: 0.3 }, () => b.box([0.06, s.ears!, 0.12], [0, 0, 0], s.color));
  if (s.mane) b.with({ at: [s.L * 0.4, y + s.H * 0.9, 0], rotZ: -0.7 }, () => b.box([0.12, s.H * 0.8, 0.1], [-s.H * 0.2, 0, 0], s.dark));
}

/** Nephi's ship as it is built (1 Ne 18:1): the keel on blocks, the ribs, a few strakes of planking, a scaffold and a ladder. */
function shipFrame(b: Builder, o: PieceOpts) {
  const len = 14, beam = 4.6, depth = 2.4;
  const wood = '#a8784c', dark = '#7a5434';
  // It builds itself as the scene appears (Builder.part): blocks, the keel, the posts, then rib after rib.
  for (const x of [-5, -1.5, 2, 5.5]) b.box([0.8, 0.5, 1.6], [x, 0, 0], C.stoneDark, PAT.stone);
  b.part(0.3, [-len / 2, 0, 0], 0, () => b.box([len, 0.5, 0.5], [0, 0.5, 0], dark, PAT.wood));
  // The stem and stern posts sweep up and curl inward, as the finished ship's do.
  for (const sx of [-1, 1]) postCurl(b, [sx * (len / 2 - 0.3), 0.9, 0], sx, 4.2, dark, 0.7);
  const ribs = 11;
  for (let i = 1; i < ribs; i++) b.part(1.2 + i * 0.15, [0, 0.9, 0], 1, () => {
    const t = i / ribs, x = -len / 2 + t * len;
    const w = (beam / 2) * Math.pow(Math.sin(Math.PI * t), 0.6);
    const top = depth + Math.pow(Math.abs(t - 0.5) * 2, 3) * 1.4;
    for (const sz of [-1, 1]) {
      // Each rib in three straight pieces from the keel out and up.
      const p: V3[] = [[x, 0.9, 0], [x, 1.2, sz * w * 0.7], [x, 0.9 + top * 0.55, sz * w], [x, 0.9 + top, sz * w * 0.95]];
      for (let k = 0; k < 3; k++) {
        const a = p[k], c = p[k + 1];
        const mid: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
        const l = Math.hypot(c[1] - a[1], c[2] - a[2]);
        b.with({ at: [mid[0], mid[1], mid[2]], rotX: -Math.atan2(c[2] - a[2], c[1] - a[1]) }, () => b.box([0.22, l + 0.1, 0.22], [0, -l / 2 - 0.05, 0], wood, PAT.wood));
      }
    }
  });
  // Two strakes of planking along the lower hull, the rest still open.
  b.part(3.0, [-len / 2, 0, 0], 0, () => {
  for (const sz of [-1, 1])
    for (let i = 2; i < ribs - 1; i++) {
      const t0 = i / ribs, t1 = (i + 1) / ribs;
      const w0 = (beam / 2) * Math.pow(Math.sin(Math.PI * t0), 0.6) * 0.75, w1 = (beam / 2) * Math.pow(Math.sin(Math.PI * t1), 0.6) * 0.75;
      const x0 = -len / 2 + t0 * len, x1 = -len / 2 + t1 * len;
      const q: V3[] = [[x0, 1.0, sz * w0 * 0.85], [x1, 1.0, sz * w1 * 0.85], [x1, 1.9, sz * w1 * 1.12], [x0, 1.9, sz * w0 * 1.12]];
      if (sz > 0) b.quad(q[0], q[1], q[2], q[3], '#b0845a', PAT.wood, false);
      else b.quad(q[1], q[0], q[3], q[2], '#b0845a', PAT.wood, false);
    }
  });
  // A scaffold along one side, and a ladder.
  for (const x of [-4.5, 0, 4.5]) b.box([0.16, 3.6, 0.16], [x, 0, 3.4], C.wood, PAT.wood);
  b.box([10, 0.14, 0.7], [0, 2.4, 3.1], C.wood, PAT.wood);
  ladder(b, 2.6, [-5.6, 0, 3.6], 0);
}

/** A post that sweeps up and curls over at its top, for the ship's stem and stern. */
function postCurl(b: Builder, at: V3, dir: number, h: number, color: string, after = 0) {
  let x = at[0], y = at[1];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = dir * (0.15 + (i / n) * 1.9);
    const l = h / n;
    // Built a segment at a time, growing up and over.
    b.with({ at: [x, y, at[2]], rotZ: -a }, () => b.part(after + i * 0.07, [0, 0, 0], 1, () => b.cylinder(0.26 - i * 0.02, 0.24 - i * 0.02, l + 0.05, 6, [0, 0, 0], color, PAT.wood)));
    x += Math.sin(a) * l;
    y += Math.cos(a) * l;
  }
}

/** A fruit tree laden with fruit (Bountiful, "because of its much fruit", 1 Ne 17:6). */
function treeFruit(b: Builder, o: PieceOpts) {
  const r = rng(o.seed);
  tree(b, { seed: o.seed, color: o.color ?? pick(r, ['#6f9a48', '#7fa850', '#5f8f40']) });
  for (let i = 0; i < 12; i++) {
    const a = r() * Math.PI * 2, h = 2.9 + r() * 1.5, rad = 1.2 + r() * 0.9;
    b.blob(0.18, [Math.cos(a) * rad, h, Math.sin(a) * rad * 0.9], pick(r, ['#f0b43a', '#e8903a', '#f2c94a']), PAT.plain);
  }
}

const road = (b: Builder, o: PieceOpts) => b.box([3.2, 0.08, 10], [0, 0, 0], o.color ?? '#d9c08a', PAT.flag, { ink: false });

export const PIECE_BUILDERS: Record<KitPiece, (b: Builder, o: PieceOpts) => void> = {
  house: (b, o) => house(b, o),
  'house-large': houseLarge,
  houses,
  wall,
  'wall-low': wallLow,
  treasury,
  gate,
  tower: (b, o) => tower(b, o),
  tent,
  temple,
  palisade,
  earthwork,
  ship,
  barge,
  tree: (b, o) => tree(b, o),
  palm,
  rock,
  cave,
  altar,
  well,
  'pillar-of-fire': pillarOfFire,
  rameumptom,
  road,
  'house-open': houseOpen,
  stream,
  sea,
  swell,
  forge,
  ore,
  timber,
  field,
  beast,
  'ship-frame': shipFrame,
  'tree-fruit': treeFruit,
  bed,
};
