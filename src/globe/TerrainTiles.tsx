// Chooses and draws the terrain tiles (src/globe/tiles.ts) each frame. A tile splits into its four
// children when its cells would cover more than TARGET_PX pixels on screen, so the facets stay the same
// low-poly size at every zoom. Tiles are baked by a small pool of workers (src/globe/tileWorker.ts); until
// all four children of a tile are ready, the parent keeps drawing, so there are never holes.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Frustum, Group, Matrix4, Mesh, PerspectiveCamera, Sphere, Vector3, type Material } from 'three';
import { EARTH_RADIUS, vec3ToLatLon } from './geo';
import { buildTile, cellKmAt, children, keyOf, MAX_LEVEL, tileBounds, tileGeometry, type TileArrays, type TileKey } from './tiles';
import type { Surface } from './surface';
import type { WorkerBuild, WorkerInit } from './tileWorker';
import { useStore } from '../state/store';

/** On-screen size a facet may reach before its tile splits, by quality. */
const TARGET_PX = { high: 14, low: 20 } as const;
/** Requests each worker may have in flight. */
const PER_WORKER = 2;
/** A split tile merges back once its cells shrink below this share of the target. */
const MERGE_AT = 0.8;
const CACHE_MAX = 500;

type Entry = { key: string; mesh: Mesh; used: number; level: number };
type Node = { t: TileKey; key: string; center: Vector3; radius: number; angle: number; maxLevel: number };

/** Exposed for tests and the perf overlay. */
export const terrainStats = { tiles: 0, built: 0, wanted: 0, inFlight: 0, levels: [] as number[], record: false, keys: [] as string[] };

/**
 * Full detail is only built where the story happens (a user decision, docs/decisions.md): the Old World
 * from the tower to Bountiful, the New World, and around every stage. Elsewhere the globe stays low-poly.
 */
const OLD_WORLD_STORY = { lat0: 10, lat1: 42, lon0: 26, lon1: 64 };
/** Deepest level outside the story lands (about 5 km facets). */
const OUTSIDE_MAX_LEVEL = 5;
/** How far around a stage anchor (km) full detail reaches. */
const STAGE_DETAIL_KM = 250;

type Box = { lat0: number; lat1: number; lon0: number; lon1: number };
function nearBox(ll: { lat: number; lon: number }, angleDeg: number, b: Box) {
  const dLon = angleDeg / Math.max(0.1, Math.cos((Math.min(80, Math.abs(ll.lat)) * Math.PI) / 180));
  return ll.lat >= b.lat0 - angleDeg && ll.lat <= b.lat1 + angleDeg && ll.lon >= b.lon0 - dLon && ll.lon <= b.lon1 + dLon;
}
function storyMaxLevel(dir: Vector3, ll: { lat: number; lon: number }, angle: number, surface: Surface) {
  const deg = (angle * 180) / Math.PI;
  if (nearBox(ll, deg, OLD_WORLD_STORY) || nearBox(ll, deg, surface.maps.detail.box)) return MAX_LEVEL;
  for (const p of surface.pads) if (dir.angleTo(p.dir) < angle + STAGE_DETAIL_KM / EARTH_RADIUS) return MAX_LEVEL;
  return OUTSIDE_MAX_LEVEL;
}

function node(t: TileKey, surface: Surface): Node {
  const b = tileBounds(t);
  // A tight bounding sphere around the ground: centered at the land's height there, wide enough for the
  // corners and for hills of about the tile's own scale (big tiles allow for whole mountain ranges).
  const ll = vec3ToLatLon(b.center);
  // `height`, not `natural`: on a stage pad the ground is flattened, and a sphere at the natural height
  // culled pad tiles that were in view (milestone 3 review, the hole behind the river in N2).
  const ground = Math.max(0, surface.height(b.center, ll, false, Math.max(2, cellKmAt(t.level) * 4)));
  const span = b.angle * EARTH_RADIUS;
  const radius = span * 1.05 + Math.min(36, 1 + span * 0.15);
  return { t, key: keyOf(t), center: b.center.clone().multiplyScalar(EARTH_RADIUS + ground), radius, angle: b.angle, maxLevel: storyMaxLevel(b.center, ll, b.angle, surface) };
}

/** A pool of tile workers that share one copy of the surface's inputs. */
function makePool(surface: Surface, onTile: (key: string, arrays: TileArrays, center: [number, number, number]) => void) {
  const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1));
  const m = (d: Surface['maps']['globe']) => ({ box: d.box, w: d.w, h: d.h, data: d.data });
  const init: WorkerInit = { type: 'init', globe: m(surface.maps.globe), real: m(surface.maps.real), detail: m(surface.maps.detail), stages: surface.stages };
  const load = new Array(n).fill(0);
  const workers = Array.from({ length: n }, (_, i) => {
    const w = new Worker(new URL('./tileWorker.ts', import.meta.url), { type: 'module' });
    w.postMessage(init);
    w.onmessage = (e: MessageEvent<{ key: string; arrays: TileArrays; center: [number, number, number] }>) => {
      load[i]--;
      onTile(e.data.key, e.data.arrays, e.data.center);
    };
    return w;
  });
  return {
    free: () => load.reduce((a, l) => a + Math.max(0, PER_WORKER - l), 0),
    send(msg: WorkerBuild) {
      let best = 0;
      for (let i = 1; i < n; i++) if (load[i] < load[best]) best = i;
      load[best]++;
      workers[best].postMessage(msg);
    },
    dispose: () => workers.forEach((w) => w.terminate()),
  };
}

export function Terrain({ surface, material }: { surface: Surface; material: Material }) {
  const { camera, size } = useThree();
  const quality = useStore((s) => s.quality);
  const group = useRef<Group>(null);
  const cache = useMemo(() => new Map<string, Entry>(), []);
  const nodes = useMemo(() => new Map<string, Node>(), []);
  const inFlight = useMemo(() => new Set<string>(), []);
  // Tiles split last frame. A split tile merges again only once its cells are well under the target,
  // so a tile near the threshold doesn't flip between levels while the camera settles.
  const split = useRef(new Set<string>());
  const frame = useRef(0);

  const nodeOf = (t: TileKey) => {
    const k = keyOf(t);
    let n = nodes.get(k);
    if (!n) nodes.set(k, (n = node(t, surface)));
    return n;
  };
  const add = (key: string, arrays: TileArrays, center: [number, number, number]) => {
    inFlight.delete(key);
    const mesh = new Mesh(tileGeometry(arrays), material);
    mesh.name = 'terrain';
    mesh.position.set(...center);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    cache.set(key, { key, mesh, used: frame.current, level: nodes.get(key)?.t.level ?? 0 });
    terrainStats.built++;
  };

  // The pool lives with the effect (not a memo), so StrictMode's test unmount can't leave it terminated.
  const pool = useRef<ReturnType<typeof makePool> | null>(null);
  useEffect(() => {
    pool.current = makePool(surface, add);
    return () => {
      pool.current?.dispose();
      pool.current = null;
      for (const e of cache.values()) e.mesh.geometry.dispose();
      cache.clear();
      inFlight.clear();
    };
  }, [surface]); // eslint-disable-line react-hooks/exhaustive-deps

  const frustum = useMemo(() => new Frustum(), []);
  const pm = useMemo(() => new Matrix4(), []);
  const sphere = useMemo(() => new Sphere(), []);
  const camDir = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    frame.current++;
    const cam = camera as PerspectiveCamera;
    const focal = size.height / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const target = TARGET_PX[quality];
    // The camera rig has just moved the camera (useFrame priority -1), but three only refreshes its
    // matrices at render time. Culling with last frame's matrix dropped edge tiles for a frame on every
    // wheel tick.
    cam.updateMatrixWorld();
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pm);
    const camLen = cam.position.length();
    camDir.copy(cam.position).normalize();
    // The horizon, widened a little for mountains that rise above it.
    const horizon = Math.acos(Math.min(1, EARTH_RADIUS / Math.max(camLen, EARTH_RADIUS + 0.01))) + 0.03;

    const want: { n: Node; d: number }[] = [];
    const wasSplit = split.current;
    const nowSplit = new Set<string>();
    const culled = (n: Node) => {
      // Cull tiles past the horizon or outside the view.
      const ang = camDir.angleTo(sphere.center.copy(n.center).normalize());
      if (ang > horizon + n.angle) return true;
      sphere.center.copy(n.center);
      sphere.radius = n.radius;
      return !frustum.intersectsSphere(sphere);
    };
    const use = (e: Entry) => {
      e.used = frame.current;
      return [e];
    };
    // Cached tiles that cover a node completely: itself, or finer tiles already built (when zooming out
    // past a tile that was forgotten). Null when there is a gap.
    const cached = (n: Node, depth: number): Entry[] | null => {
      if (culled(n)) return [];
      const self = cache.get(n.key);
      if (self) return use(self);
      if (depth <= 0 || n.t.level >= n.maxLevel) return null;
      const out: Entry[] = [];
      for (const k of children(n.t)) {
        const r = cached(nodeOf(k), depth - 1);
        if (!r) return null;
        out.push(...r);
      }
      return out;
    };
    // The tiles to draw for a node, never leaving a hole: until finer tiles are ready, the coarser one
    // stays, and while a coarse one is missing, finer ones fill in. Null when nothing can cover it yet.
    const visit = (n: Node): Entry[] | null => {
      if (culled(n)) return [];
      const dist = Math.max(1e-3, cam.position.distanceTo(n.center) - n.radius);
      const px = (cellKmAt(n.t.level) / dist) * focal;
      const self = cache.get(n.key);
      if (px > (wasSplit.has(n.key) ? target * MERGE_AT : target) && n.t.level < n.maxLevel) {
        nowSplit.add(n.key);
        const kids = children(n.t).map(nodeOf);
        for (const k of kids) if (!cache.has(k.key)) want.push({ n: k, d: dist });
        const out: Entry[] = [];
        let ok = true;
        for (const k of kids) {
          const r = cache.has(k.key) ? visit(k) : cached(k, 2);
          if (!r) {
            ok = false;
            break;
          }
          out.push(...r);
        }
        if (ok) return out;
        return self ? use(self) : null;
      }
      if (self) return use(self);
      want.push({ n, d: dist });
      return cached(n, 3);
    };

    const roots = [0, 1, 2, 3, 4, 5].map((face) => nodeOf({ face, level: 0, x: 0, y: 0 }));
    // First frame: bake the six root tiles here, so the globe is never empty.
    for (const r of roots)
      if (!cache.has(r.key)) {
        const { arrays, center } = buildTile(surface, r.t);
        add(r.key, arrays, center);
      }
    const draw: Entry[] = [];
    for (const r of roots) draw.push(...(visit(r) ?? use(cache.get(r.key)!)));
    split.current = nowSplit;

    // Ask the workers for what's wanted, coarse and near first.
    want.sort((a, b) => a.n.t.level - b.n.t.level || a.d - b.d);
    const workers = pool.current;
    let free = workers ? workers.free() : 0;
    for (const w of want) {
      if (free <= 0) break;
      if (inFlight.has(w.n.key) || cache.has(w.n.key)) continue;
      inFlight.add(w.n.key);
      workers!.send({ type: 'build', key: w.n.key, tile: w.n.t });
      free--;
    }
    terrainStats.wanted = want.length;
    terrainStats.inFlight = inFlight.size;

    // Swap the drawn set.
    const drawn = new Set(draw.map((e) => e.mesh));
    for (const m of [...g.children]) if (!drawn.has(m as Mesh)) g.remove(m);
    for (const m of drawn) if (m.parent !== g) g.add(m);
    terrainStats.tiles = drawn.size;
    // For the terrain regression test (tests/terrain.spec.ts): the drawn tiles, only while it records.
    if (terrainStats.record) terrainStats.keys = draw.map((e) => e.key);
    terrainStats.levels = draw.reduce((h, e) => ((h[e.level] = (h[e.level] ?? 0) + 1), h), [] as number[]);

    // Forget the least recently used tiles once the cache is full: never the roots, and never an ancestor
    // of a drawn tile. The ancestors are what fills in when one finer tile is missing; without them a
    // single gap fell back to a level-2 tile over the whole region for a few frames (the ground flicker).
    if (cache.size > CACHE_MAX) {
      const keep = new Set<string>();
      for (const e of draw) {
        const n = nodes.get(e.key);
        if (!n) continue;
        let { face, level, x, y } = n.t;
        while (level > 0) {
          level--;
          x >>= 1;
          y >>= 1;
          const k = keyOf({ face, level, x, y });
          if (keep.has(k)) break;
          keep.add(k);
        }
      }
      const old = [...cache.values()].filter((e) => !drawn.has(e.mesh) && e.level > 0 && !keep.has(e.key)).sort((a, b) => a.used - b.used);
      for (const e of old.slice(0, cache.size - CACHE_MAX)) {
        e.mesh.geometry.dispose();
        cache.delete(e.key);
      }
    }
  }, -0.5);

  return <group ref={group} name="terrain-tiles" />;
}
