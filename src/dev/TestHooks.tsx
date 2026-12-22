// window.__app: a small, stable surface for the Playwright smoke test and the screenshot tool, so tests
// never have to guess at WebGL pixels. Not a public API.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Box3, Vector3, type Mesh, type Object3D, type Sprite } from 'three';
import { useStore } from '../state/store';
import { useVisibleJourneys } from '../world/Journeys';
import { elementObjects } from '../stage/Diorama';
import { liveView } from '../camera/CameraRig';
import { terrainStats } from '../globe/TerrainTiles';

type AppHooks = {
  state: () => ReturnType<typeof useStore.getState>;
  visibleJourneys: () => string[];
  /** Screen position (CSS px) of a diorama element, or null if it isn't in the scene. */
  elementScreen: (id: string) => { x: number; y: number } | null;
  view: () => typeof liveView;
  /** Screen boxes (CSS px) of every shown diorama element and its name tags, for the layout test (tests/layout.spec.ts). */
  layout: () => LayoutItem[];
  /** Terrain tiles drawn, baked so far, wanted and in flight. */
  terrain: () => typeof terrainStats;
  /** Start or stop recording the drawn tile keys each frame (terrainStats.keys). */
  recordTerrain: (on: boolean) => void;
};

export type Rect = { x0: number; y0: number; x1: number; y1: number };
/** `looks`: which way each painted figure in it looks (true: right), the element itself and a crowd's people. */
export type LayoutItem = { id: string; type?: string; faces?: string; looks: boolean[]; box: Rect; tags: Rect[] };

const shown = (o: Object3D | null): boolean => !o || (o.visible && shown(o.parent));

declare global {
  interface Window {
    __app?: AppHooks;
  }
}

let journeys: string[] = [];

export function TestHooks() {
  const { camera, gl } = useThree();
  const visible = useVisibleJourneys();
  journeys = visible.map((j) => j.journey.id);
  useEffect(() => {
    window.__app = {
      state: () => useStore.getState(),
      visibleJourneys: () => journeys,
      terrain: () => ({ ...terrainStats }),
      recordTerrain: (on) => {
        terrainStats.record = on;
      },
      elementScreen: (id) => {
        const o = elementObjects.get(id);
        if (!o) return null;
        // Aim at the middle of the piece's meshes (sprites and tags excluded).
        const box = new Box3();
        o.traverse((m) => {
          if ((m as Mesh).isMesh) box.expandByObject(m);
        });
        if (box.isEmpty()) return null;
        const p = box.getCenter(new Vector3()).project(camera);
        const r = gl.domElement.getBoundingClientRect();
        return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
      },
      view: () => liveView,
      layout: () => {
        const r = gl.domElement.getBoundingClientRect();
        const px = (v: Vector3) => (v.project(camera), { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height });
        const rect = (pts: { x: number; y: number }[]) => ({ x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) });
        const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        const items: LayoutItem[] = [];
        for (const [id, o] of elementObjects) {
          if (!shown(o)) continue;
          const box = new Box3();
          const tags: Rect[] = [];
          const looks: boolean[] = [];
          o.traverse((m) => {
            if (!shown(m)) return;
            if (typeof m.userData.looksRight === 'boolean') looks.push(m.userData.looksRight);
            if ((m as Mesh).isMesh) box.expandByObject(m);
            if ((m as Sprite).isSprite && m.userData.tag) {
              const c = m.getWorldPosition(new Vector3()), sc = m.getWorldScale(new Vector3());
              tags.push(rect([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => px(c.clone().addScaledVector(right, (a * sc.x) / 2).addScaledVector(up, (b * sc.y) / 2)))));
            }
          });
          if (box.isEmpty()) continue;
          const points = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
          // Level with or behind the camera a projection comes out mirrored and huge, and a set piece off screen hides
          // nothing: give both an empty box (a figure with one still counts as out of frame).
          const behind = points.some((p) => p.clone().applyMatrix4(camera.matrixWorldInverse).z > 0);
          const b = rect(points.map(px));
          const off = b.x1 < r.left || b.x0 > r.right || b.y1 < r.top || b.y0 > r.bottom;
          const empty = behind || (off && o.userData.type === 'scenery');
          items.push({ id, type: o.userData.type, faces: o.userData.faces, looks, box: empty ? { x0: 0, y0: 0, x1: 0, y1: 0 } : b, tags });
        }
        return items;
      },
    };
  }, [camera, gl]);
  return null;
}
