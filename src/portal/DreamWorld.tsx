// A vision world in place of the globe (milestone 4): the portal's beats on the diorama, on an island drawn
// in code, with the dream's painted tree, building and spring (docs/art/prompts-batch-4.md).
// Positions are the stage frame's metres (x east, y up, z south), matching the layout in
// content/portals/tree-of-life.yaml. Each symbol with an `id` is a piece here, clickable once it stands.
import { use, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, type Intersection, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, type Raycaster, RepeatWrapping, Shape, SphereGeometry, Sprite, SRGBColorSpace, Vector3 } from 'three';
import { loadIndex } from '../data/content';
import type { VisionPortalT } from '../data/schema';
import { useArtManifest } from '../stage/art';
import { Diorama, elementObjects } from '../stage/Diorama';
import { glowTexture, PaintedFlat, Tag, tagSprite } from '../stage/Cutout';
import { portalBundle, portalOf } from '../state/portal';
import { useStore } from '../state/store';
import { PALETTE } from '../style/palette';

const GLOW = new Color(PALETTE.softWhite);

/** [east, north] metres → the stage frame. */
const at = (e: number, n: number, y = 0) => new Vector3(e, y, -n);

/** A flat strip from a to b (a path, a river, a strange road), lying just above the island. */
function Strip({ from, to, width, color, y = 0.4, emissive }: { from: [number, number]; to: [number, number]; width: number; color: string; y?: number; emissive?: string }) {
  const a = at(...from, y), b = at(...to, y);
  const len = a.distanceTo(b);
  return (
    <mesh position={a.clone().lerp(b, 0.5)} rotation={[0, Math.atan2(b.x - a.x, b.z - a.z), 0]}>
      <boxGeometry args={[width, 0.6, len]} />
      <meshStandardMaterial color={color} emissive={emissive ?? '#000'} />
    </mesh>
  );
}

/** A painted set-piece (art-src batch 4), turned to the camera, standing at `pos`. */
function Painted({ name, pos, width, fade }: { name: string; pos: Vector3; width: number; fade?: boolean }) {
  const img = useArtManifest().scenery[name];
  return img ? <group position={pos}><PaintedFlat art={img} width={width} billboard base={false} fade={fade} /></group> : null;
}

/** A symbol of the dream: shown from its beat on, glowing and named on hover, opening its card on click. */
function Symbol({ p, id, beat, children }: { p: VisionPortalT; id: string; beat: number; children: ReactNode }) {
  const sym = p.symbols.find((s) => s.id === id);
  const from = sym?.from ? p.beats.findIndex((b) => b.id === sym.from) : 0;
  const [hot, setHot] = useState(false);
  const g = useRef<Group>(null);
  const tag = useMemo(() => tagSprite(sym?.label ?? id, { px: 12, bold: true }), [sym, id]);
  useFrame(() => {
    // Hover glow: every lit material in the piece brightens toward white.
    g.current?.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | MeshBasicMaterial | undefined;
      // A painting brightens instead (its colour multiplies the picture).
      if (m instanceof MeshBasicMaterial && m.map) return void m.color.setScalar(hot ? 1.35 : 1);
      if (!(m instanceof MeshStandardMaterial)) return;
      const base: Color = (m.userData.base ??= m.emissive.clone());
      m.emissive.copy(base).lerp(GLOW, hot ? 0.35 : 0);
    });
  });
  if (!sym || beat < from) return null;
  return (
    <group
      ref={(x) => {
        g.current = x;
        if (x) elementObjects.set(`symbol-${id}`, x);
        else elementObjects.delete(`symbol-${id}`);
      }}
      name={`symbol-${id}`}
      onPointerOver={(e) => (e.stopPropagation(), setHot(true), (document.body.style.cursor = 'pointer'))}
      onPointerOut={() => (setHot(false), (document.body.style.cursor = ''))}
      onClick={(e) => {
        if (e.delta > 4) return;
        e.stopPropagation();
        useStore.getState().select({ kind: 'hotspot', id: `symbol-${id}`, title: sym.label, text: sym.meaning ?? '', refs: sym.refs });
      }}
    >
      {children}
      {hot && <Tag sprite={tag} position={symbolTop[id] ?? [0, 30, 0]} />}
    </group>
  );
}

/** The layout, [east, north] metres: the path runs from the near edge up to the tree; the rod beside it on
 * the gulf's bank; the gulf heads just behind the tree, its bed sloping down from the spring to the depths;
 * the building across the gulf. */
const TREE: [number, number] = [-6, 205];
const BUILDING: [number, number] = [205, 110];
const DEPTH = 40;
/** The gulf's middle from its head to past the south rim: [east, north, half-width, floor height]. */
const GULF: [number, number, number, number][] = [
  [64, 262, 6, -3],
  [80, 228, 13, -9],
  [90, 186, 19, -22],
  [93, 140, 24, -36],
  [100, 40, 30, -DEPTH],
  [118, -120, 36, -DEPTH],
  [134, -280, 40, -DEPTH],
  [144, -440, 44, -DEPTH],
];
const ROD = { from: [80, -330] as [number, number], to: [24, 183] as [number, number], y: 12 };
const PATH_START: [number, number] = [64, -340];
const pathX = (n: number) => PATH_START[0] - ((n - PATH_START[1]) * (PATH_START[0] + 2)) / 529;
/** Gentle swells in the open field, clear of the path, the gulf and where people stand: [east, north, radius, height]. */
const HILLS: [number, number, number, number][] = [
  [-250, 20, 70, 14],
  [-260, -170, 60, 12],
  [-170, 250, 60, 14],
  [250, -170, 60, 12],
  [270, 60, 55, 12],
  [140, 290, 50, 12],
  [-60, -300, 45, 8],
];

/** Where each symbol's name shows on hover. */
const symbolTop: Record<string, [number, number, number]> = {
  tree: [TREE[0], 80, -TREE[1]],
  river: [113, 10, 60],
  rod: [50, 22, 60],
  mist: [-30, 44, 150],
  building: [BUILDING[0], 215, -BUILDING[1]],
};

/** A repeatable 0–1 hash. */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const mix = (a: string, b: string, t: number) => `#${new Color(a).lerp(new Color(b), t).getHexString()}`;
/** The spring painting's dark water (1 Ne 12:16), so the river runs on from it. */
const WATER = mix(PALETTE.slate, PALETTE.ink, 0.5);
const IRON = mix(PALETTE.slate, PALETTE.ink, 0.55);

const textures = new Map<string, CanvasTexture>();
/** A painted canvas texture, made once, repeating every `every` [u, v] world units (UVs in metres). */
function canvasTex(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, every?: [number, number]) {
  let t = textures.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d')!, size);
    t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    textures.set(key, t);
  }
  if (every) t.repeat.set(1 / every[0], 1 / every[1]);
  return t;
}
/** Soft blotches of `spots` colours over `base`, stretched `sx` times wider than tall. */
function blotches(g: CanvasRenderingContext2D, s: number, base: string, spots: [string, number][], n: number, sx = 1) {
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const [col, a] = spots[i % spots.length];
    const r = s * (0.01 + rnd(i * 3 + 1) * 0.06);
    // Drawn 3×3 so the blotches wrap across the tile's edges.
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      g.save();
      g.translate(rnd(i * 3) * s + dx, rnd(i * 3 + 2) * s + dy);
      g.scale(sx, 1);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, `${col}${Math.round(a * 255).toString(16).padStart(2, '0')}`);
      grad.addColorStop(1, `${col}00`);
      g.fillStyle = grad;
      g.fillRect(-r, -r, 2 * r, 2 * r);
      g.restore();
    }
  }
}
const grassTex = () =>
  canvasTex('grass', 512, (g, s) => {
    blotches(g, s, PALETTE.olive, [[PALETTE.jungle, 0.45], [PALETTE.sand, 0.3], [PALETTE.warmGold, 0.25], [PALETTE.jungle, 0.3]], 260);
    // Fine grass strokes.
    for (let i = 0; i < 2600; i++) {
      const x = rnd(i + 9000) * s, y = rnd(i + 19000) * s;
      g.strokeStyle = i % 3 ? `${PALETTE.jungle}55` : `${PALETTE.sand}44`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd(i + 29000) - 0.5) * 4, y - 3 - rnd(i + 39000) * 5);
      g.stroke();
    }
  });
/** Bands of rock for the gulf walls and the island's rim (side UVs: u along the wall, v down it, metres). */
const strataTex = () =>
  canvasTex('strata', 256, (g, s) => {
    const cols = [PALETTE.ochre, PALETTE.terracotta, PALETTE.sand, PALETTE.woolBrown, PALETTE.ochre, PALETTE.sand];
    for (let y = 0, i = 0; y < s; i++) {
      const h = 8 + rnd(i + 500) * 30;
      g.fillStyle = cols[i % cols.length];
      g.fillRect(0, y, s, h);
      y += h;
    }
    blotches(g, s, '#00000000', [[PALETTE.ink, 0.35], [PALETTE.parchment, 0.25]], 140, 4);
    // Cracks running down the face.
    g.strokeStyle = `${PALETTE.ink}66`;
    for (let i = 0; i < 40; i++) {
      let x = rnd(i + 700) * s, y = rnd(i + 800) * s;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo((x += (rnd(i * 7 + k) - 0.5) * 10), (y += 6 + rnd(i * 5 + k) * 10));
      g.stroke();
    }
  }, [60, 24]);
/** The dark and dreary waste (1 Ne 8:7): dim, blotched ground broken by cracks. */
const wasteTex = () =>
  canvasTex('waste', 512, (g, s) => {
    blotches(g, s, mix(PALETTE.ink, PALETTE.slate, 0.25), [[PALETTE.slate, 0.35], [PALETTE.woolBrown, 0.3], [PALETTE.ink, 0.6]], 220);
    g.strokeStyle = `${PALETTE.ink}cc`;
    g.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      let x = rnd(i + 1700) * s, y = rnd(i + 1800) * s;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) g.lineTo((x += (rnd(i * 11 + k) - 0.5) * 40), (y += (rnd(i * 13 + k) - 0.5) * 40));
      g.stroke();
    }
  });
const bedTex = () => canvasTex('bed', 256, (g, s) => blotches(g, s, PALETTE.woolBrown, [[PALETTE.ink, 0.5], [PALETTE.ochre, 0.4], [PALETTE.slate, 0.4]], 160));
/** The river's surface: streaks along it (v runs downstream). */
const waterTex = () => canvasTex('water', 256, (g, s) => blotches(g, s, WATER, [[PALETTE.softWhite, 0.22], [PALETTE.ink, 0.35], [PALETTE.slate, 0.3]], 220, 0.15));
const cloudTex = () =>
  canvasTex('cloud', 128, (g, s) => {
    g.clearRect(0, 0, s, s);
    for (let i = 0; i < 9; i++) {
      const x = s * (0.4 + rnd(i + 60) * 0.2), y = s * (0.42 + rnd(i + 70) * 0.16), r = s * (0.14 + rnd(i + 80) * 0.2);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    }
  });
/** An alpha ramp: opaque at v = 0, gone at v = 1. */
const fadeAlongTex = () =>
  canvasTex('fade-along', 64, (g, s) => {
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#000');
    grad.addColorStop(0.6, '#fff');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });

/** A point of a ribbon: [east, north] metres, height, and its width to the left and right of the way it runs. */
type Pt = { e: number; n: number; y: number; l: number; r: number };
/** A flat ribbon along `pts` (a river, a riverbed, a winding path); v counts metres along it × `vScale`. */
function ribbon(pts: Pt[], vScale: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let len = 0;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const de = b.e - a.e, dn = b.n - a.n, d = Math.hypot(de, dn) || 1;
    const we = dn / d, wn = -de / d; // to the left of the way it runs
    if (i) len += Math.hypot(p.e - pts[i - 1].e, p.n - pts[i - 1].n);
    pos.push(p.e + we * p.l, p.y, -(p.n + wn * p.l), p.e - we * p.r, p.y, -(p.n - wn * p.r));
    uv.push(0, len * vScale, 1, len * vScale);
    if (i) {
      const k = 2 * i;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** The gulf sampled smoothly from head to south, its two rims ragged: half-widths `l` (west) and `r` (east). */
const gulfPts: Pt[] = (() => {
  const v = (f: (g: (typeof GULF)[number]) => [number, number]) => new CatmullRomCurve3(GULF.map((g) => new Vector3(...f(g), 0))).getPoints(110);
  const mid = v(([e, n]) => [e, n]), wy = v(([, , w, y]) => [w, y]);
  return mid.map((m, i) => ({
    e: m.x,
    n: m.y,
    y: wy[i].y,
    l: wy[i].x * (1 + 0.14 * Math.sin(i * 0.45) + 0.07 * Math.sin(i * 1.3 + 1) + 0.05 * rnd(i)),
    r: wy[i].x * (1 + 0.14 * Math.sin(i * 0.5 + 2) + 0.07 * Math.sin(i * 1.1 + 3) + 0.05 * rnd(i + 50)),
  }));
})();

/** One rim of the gulf, [east, north] from its head, cut off where it leaves the island's circle. */
function rim(side: 1 | -1, r: number) {
  const out: [number, number][] = [];
  gulfPts.forEach((p, i) => {
    const a = gulfPts[Math.max(0, i - 1)], b = gulfPts[Math.min(gulfPts.length - 1, i + 1)];
    const de = b.e - a.e, dn = b.n - a.n, d = Math.hypot(de, dn) || 1;
    const w = side === 1 ? p.l : -p.r;
    out.push([p.e + (dn / d) * w, p.n - (de / d) * w]);
  });
  const k = out.findIndex(([e, n]) => Math.hypot(e, n) > r);
  const [ae, an] = out[k - 1], [be, bn] = out[k];
  // Where the segment a→b meets the circle.
  const de = be - ae, dn = bn - an, A = de * de + dn * dn, B = 2 * (ae * de + an * dn), C = ae * ae + an * an - r * r;
  const t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  return [...out.slice(0, k), [ae + de * t, an + dn * t] as [number, number]];
}

/**
 * The field, a slab with the gulf cut out of it (1 Ne 12:18): the circle's rim, then in along the gulf's
 * west rim to its head behind the tree and back out along its east rim. Shape points are [east, north].
 */
function fieldShape(r: number) {
  const west = rim(1, r), east = rim(-1, r);
  const s = new Shape();
  const [ee, en] = east[east.length - 1], [we, wn] = west[west.length - 1];
  const a0 = Math.atan2(en, ee), a1 = Math.atan2(wn, we) + Math.PI * 2;
  s.moveTo(ee, en);
  for (let i = 1; i <= 96; i++) {
    const a = a0 + ((a1 - a0) * i) / 96;
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  for (const p of west.slice(0, -1).reverse()) s.lineTo(...p);
  for (const p of east.slice(0, -1)) s.lineTo(...p);
  return s;
}

/** The river and its bed, sloping down from the spring behind the tree into the depths; its water flows. */
function Bed({ dark }: { dark: boolean }) {
  const bed = useMemo(() => ribbon(gulfPts.map((p) => ({ ...p, l: p.l + 2, r: p.r + 2 })), 1 / 40), []);
  return <mesh geometry={bed}>{dark ? <meshBasicMaterial color={PALETTE.ink} /> : <meshStandardMaterial map={bedTex()} />}</mesh>;
}

function River() {
  // Wall to wall, and high in the gulf (8 m below its rim) so it doesn't read as a deep gorge.
  const water = useMemo(() => ribbon(gulfPts.map((p) => ({ ...p, y: Math.max(p.y + 0.4, -8), l: p.l + 1, r: p.r + 1 })), 1 / 60), []);
  const tex = useMemo(() => waterTex().clone(), []);
  useFrame((_, dt) => void (tex.offset.y -= dt * 0.08));
  return (
    <mesh geometry={water}>
      <meshStandardMaterial map={tex} roughness={0.35} />
    </mesh>
  );
}

/** A puff is hit only in its dense middle, not its faded corners, which would steal clicks from what shows through. */
function puffRaycast(this: Sprite, rc: Raycaster, hits: Intersection[]) {
  const n = hits.length;
  Sprite.prototype.raycast.call(this, rc, hits);
  const uv = hits[n]?.uv;
  if (uv && Math.hypot(uv.x - 0.5, uv.y - 0.5) > 0.3) hits.length = n;
}

/** Soft cloud puffs as sprites: `puffs` gives each one's [x, y, z] (stage frame) and size. */
function Clouds({ puffs, color, opacity, drift = 0 }: { puffs: [number, number, number, number][]; color: string; opacity: number; drift?: number }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (drift) g.current?.children.forEach((c, i) => void (c.position.x = puffs[i][0] + Math.sin(clock.elapsedTime * 0.2 + i * 1.3) * drift));
  });
  return (
    <group ref={g}>
      {puffs.map(([x, y, z, s], i) => (
        <sprite key={i} position={[x, y, z]} scale={[s, s * 0.6, 1]} raycast={puffRaycast}>
          <spriteMaterial map={cloudTex()} color={color} transparent opacity={opacity} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

/** The mist of darkness: a dark bank of cloud rolling across the near half of the path (1 Ne 8:23). */
const MIST_PUFFS = Array.from({ length: 96 }, (_, i): [number, number, number, number] => {
  // A jittered grid, so the bank is even inside; the puffs' own soft edges keep its rim cloudy.
  const s = 80 + rnd(i + 400) * 30;
  return [-180 + (i % 12) * 29 + rnd(i + 100) * 14, s * 0.3 + rnd(i + 200) * 10, 60 + Math.floor(i / 12) * 25 + rnd(i + 300) * 12, s];
});
/** Low gloom drifting over the waste while it is dark. */
const GLOOM_PUFFS = Array.from({ length: 40 }, (_, i): [number, number, number, number] => {
  const a = rnd(i + 900) * Math.PI * 2, d = 40 + rnd(i + 910) * 320;
  return [Math.cos(a) * d, 8 + rnd(i + 920) * 20, Math.sin(a) * d, 90 + rnd(i + 930) * 80];
});
/** The cloud sea the island floats in, and more under it. */
const SEA_PUFFS = Array.from({ length: 90 }, (_, i): [number, number, number, number] => {
  const a = (i / 90) * Math.PI * 2 + rnd(i + 500) * 0.2, under = i % 3 === 0;
  const d = under ? 150 + rnd(i + 600) * 200 : 560 + rnd(i + 600) * 400;
  return [Math.cos(a) * d, under ? -110 - rnd(i + 700) * 60 : -130 + rnd(i + 700) * 110, Math.sin(a) * d, 240 + rnd(i + 800) * 200];
});

/** A sky dome shading from mist at the horizon to a deeper colour overhead. */
function Sky({ dark }: { dark: boolean }) {
  const geo = useMemo(() => {
    const g = new SphereGeometry(6000, 32, 16);
    const horizon = new Color(dark ? mix(PALETTE.slate, PALETTE.ink, 0.6) : PALETTE.parchment);
    const zenith = new Color(dark ? PALETTE.ink : mix(PALETTE.deepSea, PALETTE.softWhite, 0.45));
    const p = g.attributes.position, c: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const k = new Color().copy(horizon).lerp(zenith, Math.min(1, Math.max(0, p.getY(i) / 6000) * 1.6));
      c.push(k.r, k.g, k.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(c, 3));
    return g;
  }, [dark]);
  return (
    <mesh geometry={geo} renderOrder={-10}>
      <meshBasicMaterial vertexColors side={BackSide} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** A gentle swell, its grass lined up with the field's (UVs in [east, north] metres, like the field's top). */
function hill([e, n, r, h]: (typeof HILLS)[number]) {
  const g = new SphereGeometry(1, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    // A smooth bell rather than a dome, so its foot melts into the field.
    const x = p.getX(i) * r, z = p.getZ(i) * r, d = Math.hypot(x, z) / r;
    p.setXYZ(i, e + x, h * (Math.cos(Math.min(1, d) * Math.PI) + 1) / 2 - 0.3, -n + z);
    uv.setXY(i, e + x, n - z);
  }
  g.computeVertexNormals();
  return g;
}

/** Tufts of grass and stones scattered over the open field. */
function Scatter({ r, dark }: { r: number; dark?: boolean }) {
  const spots = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; out.length < 320 && i < 4000; i++) {
      const e = (rnd(i + 1000) * 2 - 1) * r, n = (rnd(i + 2000) * 2 - 1) * r;
      if (Math.hypot(e, n) > r - 8 || Math.abs(e - pathX(n)) < 16 || Math.hypot(e - TREE[0], n - TREE[1]) < 40) continue;
      if (gulfPts.some((p) => Math.hypot(e - p.e, n - p.n) < Math.max(p.l, p.r) + 8)) continue;
      if (HILLS.some(([he, hn, hr]) => Math.hypot(e - he, n - hn) < hr)) continue;
      out.push([e, n]);
    }
    return out;
  }, [r]);
  const tufts = useRef<InstancedMesh>(null), stones = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3();
    let nt = 0, ns = 0;
    spots.forEach(([e, n], i) => {
      const k = 0.7 + rnd(i + 3000) * 0.8;
      const stone = i % 5 === 0;
      q.setFromAxisAngle(new Vector3(0, 1, 0), rnd(i + 4000) * 6);
      m.compose(at(e, n, stone ? 0.5 : 2 * k), q, s.set(k, stone ? k * 0.6 : k, k));
      if (stone) stones.current!.setMatrixAt(ns++, m);
      else tufts.current!.setMatrixAt(nt++, m);
    });
    tufts.current!.instanceMatrix.needsUpdate = stones.current!.instanceMatrix.needsUpdate = true;
  }, [spots]);
  const nStones = Math.ceil(spots.length / 5);
  return (
    <>
      <instancedMesh ref={tufts} args={[undefined, undefined, spots.length - nStones]}>
        <coneGeometry args={dark ? [1.2, 6, 4] : [2, 4, 5]} />
        {dark ? <meshBasicMaterial color={mix(PALETTE.woolBrown, PALETTE.ink, 0.6)} /> : <meshStandardMaterial color={PALETTE.jungle} flatShading />}
      </instancedMesh>
      <instancedMesh ref={stones} args={[undefined, undefined, nStones]}>
        <dodecahedronGeometry args={[2.2, 0]} />
        {dark ? <meshBasicMaterial color={mix(PALETTE.slate, PALETTE.ink, 0.55)} /> : <meshStandardMaterial color={PALETTE.slate} flatShading />}
      </instancedMesh>
    </>
  );
}

/** Strange roads and forbidden paths (1 Ne 8:28, 32): winding off the path and fading into the mist. */
const FORBIDDEN: [[number, number], [number, number]][] = [
  [[pathX(-120), -120], [-230, -60]],
  [[pathX(-200), -200], [-250, -260]],
  [[pathX(70), 70], [-220, 120]],
];
function ForbiddenPaths() {
  const geos = useMemo(
    () =>
      FORBIDDEN.map(([[e0, n0], [e1, n1]], k) => {
        const len = Math.hypot(e1 - e0, n1 - n0), pe = -(n1 - n0) / len, pn = (e1 - e0) / len;
        const pts = Array.from({ length: 40 }, (_, i): Pt => {
          const t = i / 39, w = Math.sin(t * Math.PI * 2.5 + k) * 18 * t;
          return { e: e0 + (e1 - e0) * t + pe * w, n: n0 + (n1 - n0) * t + pn * w, y: 0.35, l: 4.5, r: 4.5 };
        });
        return ribbon(pts, 1 / len);
      }),
    [],
  );
  return geos.map((g, i) => (
    <mesh key={i} geometry={g}>
      <meshStandardMaterial color={mix(PALETTE.sand, PALETTE.woolBrown, 0.45)} alphaMap={fadeAlongTex()} transparent depthWrite={false} />
    </mesh>
  ));
}

/** The rod of iron along the bank of the river, at a pilgrim's waist on its posts (1 Ne 8:19). */
function Rod() {
  const [a, b] = [at(...ROD.from, ROD.y), at(...ROD.to, ROD.y)];
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()), [a, b]);
  return (
    <>
      <mesh position={a.clone().lerp(b, 0.5)} quaternion={q}>
        <cylinderGeometry args={[1, 1, a.distanceTo(b), 8]} />
        <meshStandardMaterial color={IRON} metalness={0.6} roughness={0.35} />
      </mesh>
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
        <mesh key={t} position={a.clone().lerp(b, t).setY(ROD.y / 2)}>
          <cylinderGeometry args={[0.7, 0.9, ROD.y, 6]} />
          <meshStandardMaterial color={IRON} metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
    </>
  );
}

function Island({ p, beat }: { p: VisionPortalT; beat: number }) {
  const shown = (id: string) => {
    const from = p.symbols.find((s) => s.id === id)?.from;
    return beat >= (from ? p.beats.findIndex((b) => b.id === from) : 0);
  };
  const r = p.stage!.radius;
  const field = useMemo(() => new ExtrudeGeometry(fieldShape(r), { depth: DEPTH, bevelEnabled: false, curveSegments: 4 }), [r]);
  const hills = useMemo(() => HILLS.map(hill), []);
  const last = beat === p.beats.length - 1;
  const dark = beat === 0;
  return (
    <group name="dream-island">
      <Sky dark={dark} />
      <Clouds puffs={SEA_PUFFS} color={dark ? mix(PALETTE.slate, PALETTE.ink, 0.5) : PALETTE.softWhite} opacity={dark ? 0.5 : 0.75} drift={12} />
      {/* The field (a dark and dreary waste until the tree appears), its gulf walls of banded rock. */}
      <mesh geometry={field} rotation={[-Math.PI / 2, 0, 0]} position={[0, -DEPTH, 0]}>
        {/* Unlit while dark, so the man in white's light doesn't burn a hole in it. */}
        {dark ? <meshBasicMaterial attach="material-0" map={wasteTex()} map-repeat={[1 / 90, 1 / 90]} /> : <meshStandardMaterial attach="material-0" map={grassTex()} map-repeat={[1 / 90, 1 / 90]} />}
        {dark ? <meshBasicMaterial attach="material-1" color={PALETTE.ink} /> : <meshStandardMaterial attach="material-1" map={strataTex()} />}
      </mesh>
      <Bed dark={dark} />
      {hills.map((g, i) => (
        <mesh key={i} geometry={g}>
          {dark ? <meshBasicMaterial map={wasteTex()} /> : <meshStandardMaterial map={grassTex()} />}
        </mesh>
      ))}
      <Scatter key={String(dark)} r={r} dark={dark} />
      {dark && <Clouds puffs={GLOOM_PUFFS} color={mix(PALETTE.slate, PALETTE.ink, 0.35)} opacity={0.35} drift={25} />}
      <Symbol p={p} id="tree" beat={beat}>
        {/* Its beauty "far beyond, yea, exceeding of all beauty" (1 Ne 11:8), its fruit white to exceed all whiteness (8:11). */}
        <Painted name="dream-tree" pos={at(...TREE)} width={16} />
        {/* Drawn first, so the light shines around the painting rather than over it. */}
        {/* Not clickable: its wide glow would catch clicks meant for the river, rod and building. */}
        <sprite raycast={() => null} renderOrder={-1} position={at(...TREE, 40)} scale={[last ? 280 : 200, last ? 280 : 200, 1]}>
          <spriteMaterial map={glowTexture()} transparent depthWrite={false} depthTest={false} blending={AdditiveBlending} toneMapped={false} />
        </sprite>
        <pointLight position={at(...TREE, 50)} color={PALETTE.softWhite} intensity={last ? 8 : 4} distance={500} decay={1} />
      </Symbol>
      <Symbol p={p} id="river" beat={beat}>
        {/* Its head near the tree (1 Ne 8:13), its bed falling away into the depths of the gulf. */}
        <River />
        <Painted name="dream-spring" pos={at(GULF[0][0] + 4, GULF[0][1] - 10, GULF[0][3] - 2)} width={10} fade />
      </Symbol>
      {/* The strait and narrow path (1 Ne 8:20). */}
      {shown('rod') && <Strip from={PATH_START} to={[TREE[0] + 4, TREE[1] - 16]} width={14} color={PALETTE.sand} />}
      <Symbol p={p} id="rod" beat={beat}>
        <Rod />
      </Symbol>
      {shown('mist') && <ForbiddenPaths />}
      <Symbol p={p} id="mist" beat={beat}>
        <Clouds puffs={MIST_PUFFS} color={mix(PALETTE.slate, PALETTE.ink, 0.6)} opacity={0.55} drift={14} />
      </Symbol>
      <Symbol p={p} id="building" beat={beat}>
        {/* Across the gulf, standing "as it were in the air, high above the earth" (1 Ne 8:26). */}
        <Painted name="dream-building" pos={at(...BUILDING, 22)} width={38} />
      </Symbol>
    </group>
  );
}

export function DreamWorld({ id }: { id: string }) {
  const index = use(loadIndex());
  const p = portalOf(index, id);
  const beat = useStore((s) => s.beat);
  const bundle = useMemo(() => (p ? portalBundle(p) : null), [p]);
  if (!p || !bundle) return null;
  return (
    <Diorama key={p.id} bundle={bundle} anchorHeightKm={0} scene={{ momentId: p.id, beat }}>
      <Island p={p} beat={beat} />
    </Diorama>
  );
}
