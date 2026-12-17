// window.__app: a small, stable surface for the Playwright smoke test and the screenshot tool, so tests
// never have to guess at WebGL pixels. Not a public API.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Box3, Vector3, type Mesh } from 'three';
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
  /** Terrain tiles drawn, baked so far, wanted and in flight. */
  terrain: () => typeof terrainStats;
  /** Start or stop recording the drawn tile keys each frame (terrainStats.keys). */
  recordTerrain: (on: boolean) => void;
};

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
    };
  }, [camera, gl]);
  return null;
}
