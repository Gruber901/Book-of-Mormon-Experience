// Vision worlds (milestone 4): a portal with beats opens as a world of its own in place of the globe. Entering
// flies into the frame moment's cloud and through a white veil; leaving comes back to the frame moment's
// next beat. While a portal is open, the store's `beat` is the portal's beat.
import { Vector3 } from 'three';
import type { ContentIndex, StageBundle } from '../data/content';
import type { VisionPortalT } from '../data/schema';
import { STAGE_SCALE, vec3ToLatLon } from '../globe/geo';
import { liveView } from '../camera/CameraRig';
import { cameraFor, goToStep, LANDING_ZOOM, offsetLatLon } from './actions';
import { useStore, type CameraTarget } from './store';

/** Where vision worlds stand: open ocean far from every stage (no terrain, no pad). */
export const DREAM_AT = { lat: -50, lon: -140 };
/** The veil's fade (CSS, .veil in index.css) and the flight into the cloud before it. */
const FADE_MS = 400;
const FLY_MS = 450;

/** Each portal's cloud on the open stage, by portal id (set by the diorama), to fly into. */
export const portalClouds = new Map<string, { getWorldPosition(v: Vector3): Vector3 }>();

export const portalOf = (index: ContentIndex, id: string | null) => (id ? index.portals.find((p) => p.id === id) : undefined);

/** The camera for a portal's beat, in its world's stage frame like any diorama's. */
export function portalCamera(p: VisionPortalT, beat: number): CameraTarget {
  const b = p.beats[beat]?.camera;
  const c = { ...p.stage!.camera, ...b };
  return { at: b?.at ? offsetLatLon(DREAM_AT, b.at) : DREAM_AT, distanceKm: (c.distance * STAGE_SCALE * LANDING_ZOOM) / 1000, tilt: c.tilt, heading: c.heading };
}

/** A portal's world as a stage bundle, so the diorama draws its beats. */
export function portalBundle(p: VisionPortalT): StageBundle {
  const stage = { id: `portal-${p.id}`, name: p.title, location: p.id, anchor: DREAM_AT, radius: p.stage!.radius, region: '', terrain: 'hills', states: [], camera: p.stage!.camera, elements: [] };
  return { stage: stage as unknown as StageBundle['stage'], moments: { [p.id]: { elements: [], beats: p.beats.map((b) => b.elements) } } as StageBundle['moments'] };
}

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Through the white veil: `swap` runs while the screen is white. */
async function throughVeil(swap: () => void, flyFirst?: CameraTarget) {
  const s = useStore.getState();
  s.setPlaying(false);
  if (flyFirst && !reducedMotion()) {
    s.flyTo(flyFirst);
    await wait(FLY_MS);
  }
  s.setVeil(true);
  await wait(FADE_MS);
  swap();
  await wait(100);
  useStore.getState().setVeil(false);
}

/** Opens a portal's world, or for one not built yet, its card. */
export function enterPortal(index: ContentIndex, id: string, beat = 0) {
  const p = portalOf(index, id);
  const s = useStore.getState();
  if (!p) return;
  if (!p.beats.length) {
    s.select({ kind: 'hotspot', id: p.id, title: p.title, text: `${p.summary} This vision opens in a later release.`, refs: p.refs });
    return;
  }
  const cloud = portalClouds.get(id);
  const into = cloud ? { at: vec3ToLatLon(cloud.getWorldPosition(new Vector3())), distanceKm: 0.5, tilt: liveView.tilt, heading: liveView.heading } : undefined;
  return throughVeil(() => openPortal(index, p, beat), into);
}

/** Opens a portal's world at once (also from the URL). */
export function openPortal(index: ContentIndex, p: VisionPortalT, beat = 0) {
  const s = useStore.getState();
  const step = index.steps.find((x) => x.id === p.frameMoment);
  if (step && s.stepId !== step.id) goToStep(index, step.id, { fly: false });
  const b = Math.max(0, Math.min(beat, p.beats.length - 1));
  s.setPortal(p.id);
  s.setBeat(b, p.beats[b].lighting);
  s.select(null);
  s.flyTo({ ...portalCamera(p, b), instant: true });
}

export function goToPortalBeat(index: ContentIndex, beat: number) {
  const p = portalOf(index, useStore.getState().portal);
  if (!p || beat < 0 || beat >= p.beats.length) return;
  const s = useStore.getState();
  s.setBeat(beat, p.beats[beat].lighting);
  s.select(null);
  s.flyTo(portalCamera(p, beat));
}

/** Back to the frame moment: on to the beat after the entry, or (`back`) to the entry beat itself. */
export function leavePortal(index: ContentIndex, back = false) {
  const p = portalOf(index, useStore.getState().portal);
  if (!p) return;
  return throughVeil(() => {
    const step = index.steps.find((x) => x.id === p.frameMoment);
    useStore.getState().setPortal(null);
    if (step?.kind !== 'moment') return;
    const entry = Math.max(0, step.beats.findIndex((b) => b.id === p.enterAfter));
    const beat = Math.min(back ? entry : entry + 1, step.beats.length - 1);
    goToStep(index, step.id, { fly: false, beat });
    useStore.getState().flyTo({ ...cameraFor(index, step, beat), instant: true });
  });
}

/** The tour inside a portal; or, on the frame moment's entry beat, Next goes in. True if it handled the move. */
export function portalTourStep(index: ContentIndex, dir: 1 | -1): boolean {
  const { portal, stepId, beat } = useStore.getState();
  const p = portalOf(index, portal);
  if (p) {
    if (beat + dir < 0) leavePortal(index, true);
    else if (beat + dir >= p.beats.length) leavePortal(index);
    else goToPortalBeat(index, beat + dir);
    return true;
  }
  const step = index.steps.find((x) => x.id === stepId);
  const entry = dir === 1 && step?.kind === 'moment' ? index.portals.find((x) => x.frameMoment === step.id && x.beats.length && x.enterAfter === step.beats[beat]?.id) : undefined;
  if (!entry) return false;
  enterPortal(index, entry.id);
  return true;
}
