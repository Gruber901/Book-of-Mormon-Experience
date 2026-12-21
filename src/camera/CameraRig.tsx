// The camera rig: drag to pan the focus across the globe, wheel or pinch to zoom, right-drag (or
// shift-drag) to turn and tilt. store.flyTo() starts a flight; one with a route travels along a journey
// and runs the story time with it (store.travel). The live view is exported for the
// renderer (labels, stage loading) to read each frame without React re-renders.
import { use, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import { cameraPose, clipPlanes, flight, MAX_DISTANCE_KM, MIN_DISTANCE_KM, routeFlight, tierOf, type View } from './view';
import { useStore } from '../state/store';
import { loadSurface } from '../globe/surface';
import { distanceKm } from '../globe/geo';
import { openTile } from '../stage/openTile';
import { revealDone } from '../stage/Diorama';
import type { CameraTarget } from '../state/store';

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
  const surface = use(loadSurface());
  const { camera, gl } = useThree();
  const view = useRef<View>({ ...liveView, ...initial });
  type Flight = { duration: number; at(t: number): View; timeAt?(t: number): number; moving?(t: number): boolean };
  // A journey flight belongs to the step it started on: it sets the travel time only while that step is current.
  const fly = useRef<{ f: Flight; t: number; holdTime?: number; step?: string | null } | null>(null);
  const ownsTime = (f: typeof fly.current) => f?.holdTime !== undefined && useStore.getState().stepId === f.step;
  /** Stops a flight; a journey flight cut short jumps to its end time, as if it had arrived. */
  const stop = () => {
    const f = fly.current;
    fly.current = null;
    if (ownsTime(f)) useStore.getState().setTravel({ time: f!.holdTime!, moving: false });
  };
  const ground = useRef<number | null>(null);
  // The flight to take once the camera has watched a stage's scene appear, and how long it has waited.
  const next = useRef<{ stage: string; target: CameraTarget; waited: number } | null>(null);
  const toView = (t: CameraTarget): View => ({ focus: t.at, distanceKm: t.distanceKm, tilt: t.tilt ?? view.current.tilt, heading: t.heading ?? 0 });

  // Start a flight whenever the store asks for one.
  const target = useStore((s) => s.cameraTarget);
  useEffect(() => {
    if (!target) return;
    if (ownsTime(fly.current)) stop(); // a beat's camera move ends the journey on the same step
    next.current = target.then ? { ...target.then, waited: 0 } : null;
    const to = toView(target);
    if (target.instant) {
      view.current = to;
      fly.current = null;
    } else if (target.route) {
      const f = routeFlight(view.current, target.route, to);
      fly.current = { f, t: 0, holdTime: target.route.holdTime, step: useStore.getState().stepId };
      useStore.getState().setTravel({ time: f.timeAt(0), moving: true });
    } else fly.current = { f: flight(view.current, to, !!useStore.getState().portal), t: 0 };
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
      next.current = null;
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
      stop();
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
      next.current = null;
      stop();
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
    const fl = fly.current;
    if (fl) {
      fl.t += dt / fl.f.duration;
      view.current = fl.f.at(fl.t);
      if (fl.f.timeAt && fl.t < 1 && ownsTime(fl)) {
        const moving = fl.f.moving?.(fl.t) ?? false;
        const time = moving ? fl.f.timeAt(fl.t) : fl.holdTime!;
        const cur = useStore.getState().travel;
        if (!cur || cur.time !== time || cur.moving !== moving) useStore.getState().setTravel({ time, moving });
      }
      if (fl.t >= 1) stop();
    } else if (next.current) {
      // Hold on the overview until the scene has appeared (at most 8 s), then fly in to the first scene.
      const n = next.current;
      n.waited += dt;
      if ((openTile.id === n.stage && revealDone() && n.waited > 1) || n.waited > 8) {
        next.current = null;
        fly.current = { f: flight(view.current, toView(n.target)), t: 0 };
      }
    }
    const v = view.current;
    // Follow the terrain under the focus, smoothed so hills don't jolt the camera.
    // Stage pads are part of the surface, so on a diorama the camera rests on its level ground.
    const g = surface.groundKm(v.focus);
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
