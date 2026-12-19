// Pure timeline logic shared by the scrubber, the tour and the map: no React, no Three.js.
import type { EraT, JourneyT, StageT } from '../data/schema';
import type { Step } from '../data/content';
import { slerpLatLon, type LatLon } from '../globe/geo';

/**
 * A continuous time value for drawing journeys: year + fraction of that year. Waypoints carry `t`
 * (0..1 within their year); a step pins time to the end of its year, so its journey shows complete.
 */
export const timeOf = (year: number, t = 0) => year + t;
export const stepTime = (s: { year: number; until?: number }) => timeOf(s.until ?? s.year, 0.999);

// ---------------------------------------------------------------- scrubber layout

export type ScrubberLayout = {
  /** Left edge (0..1) of each step's slot, in chronological order; slots are equal width. */
  x: (index: number) => number;
  slot: number;
  bands: { era: EraT; from: number; to: number }[];
  /** Index of the step nearest a position 0..1. */
  indexAt: (pos: number) => number;
};

/** Every step gets the same width, so busy years get room and quiet centuries shrink (storyboard §3). */
export function scrubberLayout(steps: readonly Step[], eras: readonly EraT[]): ScrubberLayout {
  const n = Math.max(1, steps.length);
  const slot = 1 / n;
  const bands: ScrubberLayout['bands'] = [];
  steps.forEach((s, i) => {
    const era = eras.find((e) => e.id === s.era);
    if (!era) return;
    const last = bands[bands.length - 1];
    if (last && last.era.id === era.id) last.to = (i + 1) * slot;
    else bands.push({ era, from: i * slot, to: (i + 1) * slot });
  });
  return {
    slot,
    x: (i) => i * slot,
    bands,
    indexAt: (pos) => Math.min(n - 1, Math.max(0, Math.floor(pos / slot))),
  };
}

// ---------------------------------------------------------------- tour order

export function orderedIds(order: 'reading' | 'chronological', steps: readonly Step[], readingOrder: readonly string[]): string[] {
  return order === 'reading' ? [...readingOrder] : steps.map((s) => s.id);
}

/** The next (+1) or previous (-1) step id in the given order, or null at either end. */
export function neighbour(ids: readonly string[], current: string | null, dir: 1 | -1): string | null {
  if (!ids.length) return null;
  if (current === null) return dir === 1 ? ids[0] : null;
  const i = ids.indexOf(current);
  const j = i + dir;
  return j >= 0 && j < ids.length ? ids[j] : null;
}

/** Seconds Play waits on a step: longer with a teaching (storyboard §4: about 3 s more). */
export const playDwell = (s: Step) => 6 + (s.teachings.length ? 3 : 0);

/** How many beats a step has (a step without beats is one scene: 1). */
export const beatCount = (s: Step | undefined) => Math.max(1, s && s.kind === 'moment' ? s.beats.length : 0);

/** Play's dwell on one beat: shorter than a whole step, and the step's teachings add time to its last beat. */
export const beatDwell = (s: Step, beat: number) => (beatCount(s) === 1 ? playDwell(s) : 5 + (beat === beatCount(s) - 1 && s.teachings.length ? 3 : 0));

export type TourPos = { id: string; beat: number };

/**
 * The tour's next (+1) or previous (-1) position: through the current step's beats first, then on to the
 * neighbouring step (going back lands on its last beat). Null at either end.
 */
export function tourNeighbour(ids: readonly string[], steps: readonly Step[], current: string | null, beat: number, dir: 1 | -1): TourPos | null {
  const byId = (id: string | null) => (id ? steps.find((s) => s.id === id) : undefined);
  const n = beatCount(byId(current));
  if (current !== null && ids.includes(current)) {
    if (dir === 1 && beat < n - 1) return { id: current, beat: beat + 1 };
    if (dir === -1 && beat > 0) return { id: current, beat: Math.min(beat, n) - 1 };
  }
  const next = neighbour(ids, current, dir);
  if (!next) return null;
  return { id: next, beat: dir === 1 ? 0 : beatCount(byId(next)) - 1 };
}

// ---------------------------------------------------------------- world state at a time

/** The stage's appearance state active in a year, if any. */
export function stageStateAt(stage: Pick<StageT, 'states'>, year: number) {
  let found: StageT['states'][number] | undefined;
  for (const st of stage.states) if (year >= st.range.from && year <= st.range.to) found = st;
  return found;
}

/** How long a finished journey's trail stays on the map, in years (it fades over that time). */
export const TRAIL_MEMORY_YEARS = 15;

export type JourneyAt = {
  journey: JourneyT;
  /** Points along the route drawn so far (the last one is the token's position). */
  drawn: LatLon[];
  /** 0..1 */
  opacity: number;
  done: boolean;
};

/** Resolves a waypoint to a point. */
export type Resolve = (at: string | LatLon) => LatLon | undefined;

/** A journey's state at time T: the part of the route travelled so far, or null if not on the map. */
export function journeyAt(j: JourneyT, T: number, resolve: Resolve): JourneyAt | null {
  const pts = j.waypoints.map((w) => ({ p: resolve(w.at), time: timeOf(w.year, w.t ?? 0) }));
  if (pts.some((x) => !x.p)) return null;
  const start = pts[0].time, end = pts[pts.length - 1].time;
  if (T < start) return null;
  const done = T >= end;
  const since = T - end;
  if (done && (j.fadesOut ? since > 1 : since > TRAIL_MEMORY_YEARS)) return null;
  const drawn: LatLon[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].time <= T) drawn.push(pts[i].p!);
    else {
      // Partway along this leg, on the great circle the trail is drawn on (and the travelling camera follows).
      const a = pts[i - 1], b = pts[i];
      const f = b.time > a.time ? (T - a.time) / (b.time - a.time) : 1;
      drawn.push(slerpLatLon(a.p!, b.p!, f));
      break;
    }
  }
  const opacity = done ? Math.max(0.25, 1 - since / TRAIL_MEMORY_YEARS) * 0.7 : 1;
  return { journey: j, drawn, opacity, done };
}
