// A small geometry builder for the architecture kit. Pieces are built from flat-shaded faces in piece
// metres; every face carries its own 2D coordinates in metres (for painted patterns) and its size (so the
// shader can ink its edges), a color and a pattern. The result is one non-indexed BufferGeometry, so a
// whole city merges into a single draw call (src/stage/kitMaterial.ts draws it).
import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { hexToRgb } from '../style/palette';

/** Painted surface patterns (src/stage/kitMaterial.ts). */
export const PAT = { plain: 0, stone: 1, plaster: 2, wood: 3, thatch: 4, foliage: 5, cloth: 6, glow: 7, earth: 8, flag: 9, window: 10, water: 11 } as const;
export type Pattern = (typeof PAT)[keyof typeof PAT];

type V3 = [number, number, number];
const v = new Vector3(), n = new Vector3(), a = new Vector3(), b = new Vector3();

export class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  size: number[] = [];
  pat: number[] = [];
  extra: number[] = []; // per-vertex delay for the pop-up
  grows: number[] = []; // per-vertex [anchor x, y, z, axis]: axis 0 pops up from the ground, 1–3 grows along x, y or z out of the anchor
  private stack: Matrix4[] = [new Matrix4()];
  delay = 0;
  private grow = [0, 0, 0, 0];

  get m() {
    return this.stack[this.stack.length - 1];
  }
  /** Runs `f` with a transform applied (translation, rotation about y in radians, scale). */
  with(t: { at?: V3; rotY?: number; rotX?: number; rotZ?: number; scale?: number | V3 }, f: () => void) {
    const m = new Matrix4();
    if (t.at) m.makeTranslation(...t.at);
    if (t.rotY) m.multiply(new Matrix4().makeRotationY(t.rotY));
    if (t.rotX) m.multiply(new Matrix4().makeRotationX(t.rotX));
    if (t.rotZ) m.multiply(new Matrix4().makeRotationZ(t.rotZ));
    if (t.scale !== undefined) {
      const s = typeof t.scale === 'number' ? [t.scale, t.scale, t.scale] : t.scale;
      m.multiply(new Matrix4().makeScale(s[0], s[1], s[2]));
    }
    this.stack.push(this.m.clone().multiply(m));
    f();
    this.stack.pop();
  }

  /**
   * Runs `f` as one build step: its faces appear `after` seconds into the piece's own pop-up and grow out of
   * `from` along the piece's `axis` (0 x, 1 y, 2 z), as if fitted in place (src/stage/kitMaterial.ts).
   */
  part(after: number, from: V3, axis: 0 | 1 | 2, f: () => void) {
    const [delay, grow] = [this.delay, this.grow];
    const o = new Vector3(...from).applyMatrix4(this.m);
    const d = new Vector3(axis === 0 ? 1 : 0, axis === 1 ? 1 : 0, axis === 2 ? 1 : 0).transformDirection(this.m);
    const k = [Math.abs(d.x), Math.abs(d.y), Math.abs(d.z)];
    this.delay = delay + after * 0.75; // Built pieces finish in about 3 s, like the scene cap.
    this.grow = [o.x, o.y, o.z, k.indexOf(Math.max(...k)) + 1];
    f();
    [this.delay, this.grow] = [delay, grow];
  }

  /**
   * A flat polygon (convex, counter-clockwise seen from its front), with face coordinates: `u` runs along
   * `uAxis` and `v` along `vAxis` in metres, `w`×`h` is its size for inking (0 = no ink lines).
   */
  poly(pts: V3[], color: string, pattern: Pattern, uvs: [number, number][], size: [number, number] = [0, 0]) {
    const [r, g, bl] = hexToRgb(color);
    const world = pts.map((p) => v.set(...p).applyMatrix4(this.m).clone());
    a.subVectors(world[1], world[0]);
    b.subVectors(world[2], world[0]);
    n.crossVectors(a, b).normalize();
    for (let i = 1; i + 1 < world.length; i++)
      for (const k of [0, i, i + 1]) {
        const p = world[k];
        this.pos.push(p.x, p.y, p.z);
        this.nor.push(n.x, n.y, n.z);
        this.col.push(r, g, bl);
        this.uv.push(uvs[k][0], uvs[k][1]);
        this.size.push(size[0], size[1]);
        this.pat.push(pattern);
        this.extra.push(this.delay);
        this.grows.push(...this.grow);
      }
  }

  /** A quad from four corners (counter-clockwise from the front), mapped as a w × h face. */
  quad(p0: V3, p1: V3, p2: V3, p3: V3, color: string, pattern: Pattern, ink = true) {
    const w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const h = Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]);
    this.poly([p0, p1, p2, p3], color, pattern, [[0, 0], [w, 0], [w, h], [0, h]], ink ? [w, h] : [0, 0]);
  }

  /** An axis-aligned box: size [w, h, d], bottom center at `at`. `top` paints the top face differently. */
  box(s: V3, at: V3, color: string, pattern: Pattern = PAT.plain, opts: { top?: string; topPattern?: Pattern; ink?: boolean; noBottom?: boolean } = {}) {
    const [w, h, d] = s;
    const [x, y, z] = at;
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    const ink = opts.ink ?? true;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, pattern, ink); // front (+z)
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, pattern, ink); // back
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, pattern, ink); // right (+x)
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, pattern, ink); // left
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], opts.top ?? color, opts.topPattern ?? pattern, ink); // top
    if (!opts.noBottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, pattern, false);
  }

  /** A prism or cylinder around y: `seg` sides, radii at bottom and top, from `at` up `h`. */
  cylinder(rBot: number, rTop: number, h: number, seg: number, at: V3, color: string, pattern: Pattern = PAT.plain, opts: { cap?: boolean; ink?: boolean; top?: string; phase?: number } = {}) {
    const [x, y, z] = at;
    const ph = opts.phase ?? 0;
    const ring = (r: number, yy: number) => Array.from({ length: seg }, (_, i) => [x + Math.cos((i / seg) * Math.PI * 2 + ph) * r, yy, z - Math.sin((i / seg) * Math.PI * 2 + ph) * r] as V3);
    const lo = ring(rBot, y), hi = ring(rTop, y + h);
    const side = (2 * Math.PI * Math.max(rBot, rTop)) / seg;
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      if (rTop > 1e-6) this.poly([lo[i], lo[j], hi[j], hi[i]], color, pattern, [[i * side, 0], [(i + 1) * side, 0], [(i + 1) * side, h], [i * side, h]], opts.ink ? [side, h] : [0, 0]);
      else this.poly([lo[i], lo[j], hi[i]], color, pattern, [[i * side, 0], [(i + 1) * side, 0], [(i + 0.5) * side, h]]);
    }
    if (opts.cap !== false && rTop > 1e-6) this.poly([...hi], opts.top ?? color, pattern, hi.map((p) => [p[0] - x, p[2] - z]));
  }

  /** A faceted blob (icosahedron), for crowns, boulders and mounds; `jitter` roughens it by a seed. */
  blob(r: number, at: V3, color: string, pattern: Pattern, squash: V3 = [1, 1, 1], jitter = 0, seed = 1) {
    const t = (1 + Math.sqrt(5)) / 2;
    const raw: V3[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    const vs = raw.map((p, i) => {
      const l = Math.hypot(...p);
      const k = (r / l) * (1 + jitter * (Math.sin(i * 12.9898 + seed * 78.233) * 0.5));
      return [at[0] + p[0] * k * squash[0], at[1] + p[1] * k * squash[1], at[2] + p[2] * k * squash[2]] as V3;
    });
    const f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
    for (let i = 0; i < f.length; i += 3) {
      const p = [vs[f[i]], vs[f[i + 1]], vs[f[i + 2]]];
      this.poly(p, color, pattern, p.map((q) => [q[0] + q[2], q[1]] as [number, number]));
    }
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('faceSize', new BufferAttribute(new Float32Array(this.size), 2));
    g.setAttribute('pattern', new BufferAttribute(new Float32Array(this.pat), 1));
    g.setAttribute('delay', new BufferAttribute(new Float32Array(this.extra), 1));
    g.setAttribute('grow', new BufferAttribute(new Float32Array(this.grows), 4));
    g.computeBoundingSphere();
    return g;
  }
}
