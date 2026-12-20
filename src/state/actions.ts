// User-level actions that touch several parts of the store: going to a step (sets time, lighting and
// the camera in one move, storyboard §3), the tour, and opening a teaching.
import type { ContentIndex, Step } from '../data/content';
import type { LatLon } from '../globe/geo';
import { distanceKm, latLonToVec3, STAGE_SCALE, vec3ToLatLon } from '../globe/geo';
import { useStore, type CameraTarget } from './store';
import { orderedIds, stepTime, tourNeighbour } from './timeline';
import { travelCandidates, travelRoute } from './travel';
import { portalTourStep } from './portal';

/** A point `[east, north]` metres from an anchor, as the diorama draws it (STAGE_SCALE larger). */
export function offsetLatLon(at: LatLon, [e, n]: [number, number]): LatLon {
  const m = STAGE_SCALE / 111_200;
  return { lat: at.lat + n * m, lon: at.lon + (e * m) / Math.max(0.1, Math.cos((at.lat * Math.PI) / 180)) };
}

/** The stage a step's beat plays on. */
export function beatStage(step: Step, beat: number): string | undefined {
  if (step.kind !== 'moment') return undefined;
  return step.beats[beat]?.stage ?? step.stage;
}

/** Where the camera frames a step (and, for a diorama with beats, one of its beats). */
/**
 * Every diorama camera lands this much closer than its authored distance (user feedback, Phase 2: landing on
 * a scene should be a little more zoomed in). One knob, so content distances keep their proportions.
 */
export const LANDING_ZOOM = 0.82;

export function cameraFor(index: ContentIndex, step: Step, beat = 0): CameraTarget {
  const loc = (id?: string) => (id ? index.locations.find((l) => l.id === id)?.position : undefined);
  if (step.kind === 'moment') {
    const b = step.beats[beat];
    const stageId = beatStage(step, beat);
    const stage = stageId ? index.stages.find((s) => s.id === stageId) : undefined;
    if (stage && step.tier === 'diorama') {
      // Dioramas open at the stage's own camera (content metres, drawn STAGE_SCALE larger → km); a beat may
      // move it.
      const c = { ...stage.camera, ...b?.camera };
      const at = b?.camera?.at ? offsetLatLon(stage.anchor, b.camera.at) : stage.anchor;
      return { at, distanceKm: (c.distance * STAGE_SCALE * LANDING_ZOOM) / 1000, tilt: c.tilt, heading: c.heading };
    }
    const journey = step.journey ? index.journeys.find((j) => j.id === step.journey) : undefined;
    if (journey && !stage) return frame(journey.waypoints.map((w) => (typeof w.at === 'string' ? loc(w.at) : w.at)).filter((p): p is LatLon => !!p));
    if (stage) return { at: stage.anchor, distanceKm: 260, tilt: 40, heading: 0 };
    if (step.focus) return { at: step.focus, distanceKm: 1800, tilt: 20, heading: 0 };
  } else {
    const region = step.region ? index.regions.find((r) => r.id === step.region) : undefined;
    const at = step.focus ?? loc(step.location);
    if (at) return { at, distanceKm: step.location ? 420 : 1800, tilt: 35, heading: 0 };
    if (region) return { at: region.center, distanceKm: region.viewKm, tilt: 25, heading: 0 };
  }
  return { at: { lat: 20, lon: -30 }, distanceKm: 16000, tilt: 0, heading: 0 };
}

/** A view that shows all the points. */
export function frame(points: LatLon[]): CameraTarget {
  if (!points.length) return { at: { lat: 20, lon: 0 }, distanceKm: 14000 };
  // Average on the sphere, so a route across the date line (Lehi's crossing) centres on the Pacific.
  const sum = points.reduce((v, p) => v.add(latLonToVec3(p, 1)), latLonToVec3({ lat: 0, lon: 0 }, 0));
  const at = vec3ToLatLon(sum);
  const span = Math.max(...points.map((p) => distanceKm(at, p)));
  return { at, distanceKm: Math.min(16000, Math.max(300, span * 2.6)), tilt: 15, heading: 0 };
}

const lightingOf = (step: Step, beat: number) => (step.kind === 'moment' ? (step.beats[beat]?.lighting ?? step.lighting) : undefined);

const resolverOf = (index: ContentIndex) => (at: string | LatLon) => (typeof at === 'string' ? index.locations.find((l) => l.id === at)?.position : at);

/** Where a step happens, for travel: its camera's point, or for a step that frames a whole journey, where it ends. */
function placeOf(index: ContentIndex, step: Step, beat: number): LatLon | undefined {
  if (step.kind === 'moment' && step.journey && !beatStage(step, beat)) {
    const j = index.journeys.find((x) => x.id === step.journey);
    if (j) return resolverOf(index)(j.waypoints[j.waypoints.length - 1].at);
  }
  return cameraFor(index, step, beat).at;
}

/**
 * The camera move from one step to another: along the journey that links their places when there is one
 * (the move then reads as travelling, with time running along), else a plain flight.
 */
export function cameraBetween(index: ContentIndex, from: { step: Step; beat: number } | undefined, step: Step, beat: number): CameraTarget {
  const target = cameraFor(index, step, beat);
  if (!from) return target;
  const a = placeOf(index, from.step, from.beat), b = placeOf(index, step, beat);
  if (!a || !b || distanceKm(a, b) < 1) return target;
  const journeyOf = (s: Step) => (s.kind === 'moment' ? s.journey : undefined);
  const candidates = travelCandidates(
    index.journeys,
    { id: from.step.id, journey: journeyOf(from.step), year: from.step.year },
    { id: step.id, journey: journeyOf(step), year: step.year, until: step.until },
  );
  const route = travelRoute(a, b, candidates, resolverOf(index));
  if (!route) return target;
  return { ...target, route: { points: route.points, times: route.times, holdTime: Math.max(route.times[route.times.length - 1], stepTime(step)) } };
}

export function goToStep(index: ContentIndex, id: string, opts: { fly?: boolean; beat?: number } = {}) {
  const step = index.steps.find((s) => s.id === id);
  if (!step) return;
  const beat = step.kind === 'moment' ? Math.max(0, Math.min(opts.beat ?? 0, step.beats.length - 1)) : 0;
  const s = useStore.getState();
  const prev = index.steps.find((x) => x.id === s.stepId);
  const from = prev ? { step: prev, beat: s.beat } : undefined;
  s.setStep(step.id, step.year, lightingOf(step, beat), beat);
  s.select(null);
  if (opts.fly !== false) s.flyTo(withOverview(index, from, step, beat, cameraBetween(index, from, step, beat)));
}

/**
 * Arriving on a big stage whose scene is framed much closer than the stage's own view: first show the whole
 * stage being built from its own camera, then fly in to the scene (user feedback, milestone 3 review).
 */
function withOverview(index: ContentIndex, from: { step: Step; beat: number } | undefined, step: Step, beat: number, target: CameraTarget): CameraTarget {
  const id = beatStage(step, beat);
  const stage = index.stages.find((x) => x.id === id);
  const b = step.kind === 'moment' ? step.beats[beat] : undefined;
  if (!stage || step.kind !== 'moment' || step.tier !== 'diorama' || !b?.camera || (from && beatStage(from.step, from.beat) === id)) return target;
  const c = stage.camera, wide = Math.max(c.distance, stage.radius * 1.5);
  if ((b.camera.distance ?? c.distance) * 1.5 > wide) return target;
  const { route, ...scene } = target;
  return { at: stage.anchor, distanceKm: (wide * STAGE_SCALE * LANDING_ZOOM) / 1000, tilt: c.tilt, heading: c.heading, route, then: { stage: stage.id, target: scene } };
}

/** Moves to another beat of the current step. The camera moves only if the beat asks for it or changes stage. */
export function goToBeat(index: ContentIndex, beat: number) {
  const { stepId, beat: from } = useStore.getState();
  const step = index.steps.find((s) => s.id === stepId);
  if (!step || step.kind !== 'moment' || beat < 0 || beat >= step.beats.length) return;
  const s = useStore.getState();
  s.setBeat(beat, lightingOf(step, beat));
  s.select(null);
  const b = step.beats[beat];
  if (b.camera || beatStage(step, beat) !== beatStage(step, from) || step.beats[from]?.camera) s.flyTo(cameraBetween(index, { step, beat: from }, step, beat));
}

export function tourStep(index: ContentIndex, dir: 1 | -1) {
  if (portalTourStep(index, dir)) return;
  const { order, stepId, beat } = useStore.getState();
  const ids = orderedIds(order, index.steps, index.readingOrder);
  const next = tourNeighbour(ids, index.steps, stepId, beat, dir);
  if (!next) {
    if (dir === 1) useStore.getState().setPlaying(false);
  } else if (next.id === stepId) goToBeat(index, next.beat);
  else goToStep(index, next.id, { beat: next.beat });
}
