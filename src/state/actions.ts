// User-level actions that touch several parts of the store: going to a step (sets time, lighting and
// the camera in one move, storyboard §3), the tour, and opening a teaching.
import type { ContentIndex, Step } from '../data/content';
import type { LatLon } from '../globe/geo';
import { distanceKm, STAGE_SCALE } from '../globe/geo';
import { useStore, type CameraTarget } from './store';
import { neighbour, orderedIds } from './timeline';

/** Where the camera frames a step. */
export function cameraFor(index: ContentIndex, step: Step): CameraTarget {
  const loc = (id?: string) => (id ? index.locations.find((l) => l.id === id)?.position : undefined);
  if (step.kind === 'moment') {
    const stage = step.stage ? index.stages.find((s) => s.id === step.stage) : undefined;
    if (stage && step.tier === 'diorama') {
      // Dioramas open at the stage's own camera (content metres, drawn STAGE_SCALE larger → km).
      return { at: stage.anchor, distanceKm: (stage.camera.distance * STAGE_SCALE) / 1000, tilt: stage.camera.tilt, heading: stage.camera.heading };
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
  const lat = points.reduce((a, p) => a + p.lat, 0) / points.length;
  const lon = points.reduce((a, p) => a + p.lon, 0) / points.length;
  const at = { lat, lon };
  const span = Math.max(...points.map((p) => distanceKm(at, p)));
  return { at, distanceKm: Math.min(16000, Math.max(300, span * 2.6)), tilt: 15, heading: 0 };
}

export function goToStep(index: ContentIndex, id: string, opts: { fly?: boolean } = {}) {
  const step = index.steps.find((s) => s.id === id);
  if (!step) return;
  const s = useStore.getState();
  s.setStep(step.id, step.year, step.kind === 'moment' ? step.lighting : undefined);
  s.select(null);
  if (opts.fly !== false) s.flyTo(cameraFor(index, step));
}

export function tourStep(index: ContentIndex, dir: 1 | -1) {
  const { order, stepId } = useStore.getState();
  const ids = orderedIds(order, index.steps, index.readingOrder);
  const next = neighbour(ids, stepId, dir);
  if (next) goToStep(index, next);
  else if (dir === 1) useStore.getState().setPlaying(false);
}
