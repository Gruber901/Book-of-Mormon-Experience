// Journey travel (milestone 3 feedback): when the tour moves from one place to another along a drawn
// journey, the camera follows the trail instead of jumping, and time runs with it. Pure logic: which
// stretch of which journey links two places. The flight itself is routeFlight() in src/camera/view.ts.
import type { JourneyT } from '../data/schema';
import { distanceKm, type LatLon } from '../globe/geo';
import { timeOf, type Resolve } from './timeline';

/** A place counts as on a route when it lies this close to one of the route's waypoints. */
export const NEAR_ROUTE_KM = 120;
/** Shorter stretches than this are not worth travelling: the camera just flies. */
export const MIN_TRAVEL_KM = 60;

/** A stretch of a journey to travel: its points (as the trail draws them) and the time at each. */
export type TravelRoute = { journey: string; points: LatLon[]; times: number[] };

function nearestIndex(points: LatLon[], p: LatLon): { i: number; d: number } {
  let best = { i: -1, d: Infinity };
  points.forEach((q, i) => {
    const d = distanceKm(p, q);
    if (d < best.d) best = { i, d };
  });
  return best;
}

/**
 * The stretch of a journey that leads from `from` to `to`, trying the candidates in order. Both places must
 * lie on the route, `to` after `from`. Null when no journey links them (the camera then flies as before).
 */
export function travelRoute(from: LatLon, to: LatLon, candidates: readonly JourneyT[], resolve: Resolve): TravelRoute | null {
  for (const j of candidates) {
    const pts = j.waypoints.map((w) => resolve(w.at));
    if (pts.some((p) => !p)) continue;
    const points = pts as LatLon[];
    const a = nearestIndex(points, from), b = nearestIndex(points, to);
    if (a.d > NEAR_ROUTE_KM || b.d > NEAR_ROUTE_KM || b.i <= a.i) continue;
    const slice = points.slice(a.i, b.i + 1);
    const len = slice.slice(1).reduce((s, p, k) => s + distanceKm(slice[k], p), 0);
    if (len < MIN_TRAVEL_KM) continue;
    return { journey: j.id, points: slice, times: j.waypoints.slice(a.i, b.i + 1).map((w) => timeOf(w.year, w.t ?? 0)) };
  }
  return null;
}

/**
 * Journeys worth trying between two steps: the new step's, the old step's, then any on the move between
 * their years. Within one step (a beat changing stage) only its own journey; never backwards in time.
 */
export function travelCandidates(
  journeys: readonly JourneyT[],
  fromStep: { id: string; journey?: string; year: number },
  toStep: { id: string; journey?: string; year: number; until?: number },
): JourneyT[] {
  const byId = (id?: string) => (id ? journeys.find((j) => j.id === id) : undefined);
  if (fromStep.id === toStep.id) return [byId(toStep.journey)].filter((j): j is JourneyT => !!j);
  if (toStep.year < fromStep.year) return [];
  const until = toStep.until ?? toStep.year;
  const during = journeys.filter((j) => j.waypoints[0].year <= until && j.waypoints[j.waypoints.length - 1].year >= fromStep.year);
  const list = [byId(toStep.journey), byId(fromStep.journey), ...during].filter((j): j is JourneyT => !!j);
  return [...new Set(list)];
}
