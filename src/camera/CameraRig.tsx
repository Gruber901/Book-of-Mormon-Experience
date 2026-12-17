// The camera rig: drag to pan the focus across the globe, wheel or pinch to zoom, right-drag (or
// shift-drag) to turn and tilt. store.flyTo() starts a flight. The live view is exported for the
// renderer (labels, stage loading) to read each frame without React re-renders.
import { use, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import { cameraPose, clipPlanes, flight, MAX_DISTANCE_KM, MIN_DISTANCE_KM, tierOf, type View } from './view';
import { useStore } from '../state/store';
import { loadWorld } from '../globe/worldData';
import { terrainHeightKm } from '../globe/terrain';
import { distanceKm } from '../globe/geo';
import { openTile } from '../stage/openTile';

/** The view as of the last frame. Read it in useFrame; never mutate it. */
export const liveView: View & { groundKm: number; tier: ReturnType<typeof tierOf> } = {
  focus: { lat: 22, lon: 20 },
  distanceKm: 14000,
  tilt: 45,
  heading: 0,
  groundKm: 0,
  tier: 'globe',
};

const KM_PER_DEG = 111.2;

export function CameraRig({ initial }: { initial?: Partial<View> }) {
  const world = use(loadWorld());
  const { camera, gl } = useThree();
  const view = useRef<View>({ ...liveView, ...initial });
  const fly = useRef<{ f: ReturnType<typeof flight>; t: number } | null>(null);
  const ground = useRef<number | null>(null);

  // Start a flight whenever the store asks for one.
  const target = useStore((s) => s.cameraTarget);
  useEffect(() => {
    if (!target) return;
    const to: View = {
      focus: target.at,
      distanceKm: target.distanceKm,
      tilt: target.tilt ?? view.current.tilt,
      heading: target.heading ?? 0,
    };
    if (target.instant) {
      view.current = to;
      fly.current = null;
    } else fly.current = { f: flight(view.current, to), t: 0 };
  }, [target]);

  // Pointer and wheel input.
  useEffect(() => {
    const el = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    let mode: 'pan' | 'turn' | null = null;
    let pinch = 0;

    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      mode = e.button === 2 || e.shiftKey ? 'turn' : 'pan';
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
      fly.current = null;
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev || !mode) return;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const v = view.current;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0) zoomBy(pinch / d);
        pinch = d;
        return;
      }
      if (mode === 'turn') {
        v.heading = (v.heading - dx * 0.3 + 360) % 360;
        v.tilt = Math.min(72, Math.max(0, v.tilt + dy * 0.25));
        return;
      }
      // Pan: move the focus so the ground under the cursor follows it (roughly).
      const kmPerPx = (v.distanceKm * 2 * Math.tan(((camera as PerspectiveCamera).fov * Math.PI) / 360)) / el.clientHeight;
      const h = (v.heading * Math.PI) / 180;
      const east = -dx * Math.cos(h) - dy * Math.sin(h);
      const north = dy * Math.cos(h) - dx * Math.sin(h);
      v.focus = {
        lat: Math.min(85, Math.max(-85, v.focus.lat + (north * kmPerPx) / KM_PER_DEG)),
        lon: ((v.focus.lon + (east * kmPerPx) / (KM_PER_DEG * Math.max(0.1, Math.cos((v.focus.lat * Math.PI) / 180))) + 540) % 360) - 180,
      };
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size === 0) mode = null;
      pinch = 0;
    };
    const zoomBy = (k: number) => {
      const v = view.current;
      v.distanceKm = Math.min(MAX_DISTANCE_KM, Math.max(MIN_DISTANCE_KM, v.distanceKm * k));
      fly.current = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(Math.exp(e.deltaY * 0.0015));
    };
    const menu = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('contextmenu', menu);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('contextmenu', menu);
    };
  }, [gl, camera]);

  useFrame((_, dt) => {
    if (fly.current) {
      fly.current.t += dt / fly.current.f.duration;
      view.current = fly.current.f.at(fly.current.t);
      if (fly.current.t >= 1) fly.current = null;
    }
    const v = view.current;
    // Follow the terrain under the focus, smoothed so hills don't jolt the camera.
    // On an open stage, rest on its tile; elsewhere on the terrain.
    const onTile = openTile.id && distanceKm(v.focus, openTile.anchor) < openTile.radiusKm * 3;
    const g = onTile ? openTile.heightKm : Math.max(0, terrainHeightKm(v.focus, world.globe, world.detail));
    ground.current = ground.current === null ? g : ground.current + (g - ground.current) * Math.min(1, dt * 4);
    const pose = cameraPose(v, ground.current);
    camera.position.copy(pose.position);
    camera.up.copy(pose.up);
    camera.lookAt(pose.target);
    const { near, far } = clipPlanes(pose.position);
    const cam = camera as PerspectiveCamera;
    if (cam.near !== near || cam.far !== far) {
      cam.near = near;
      cam.far = far;
      cam.updateProjectionMatrix();
    }
    Object.assign(liveView, v, { groundKm: ground.current, tier: tierOf(v.distanceKm) });
  }, -1);

  return null;
}
