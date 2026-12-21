// The camera is described by a View: the point it looks at, how far away it is, its tilt from straight
// down and its heading. Everything else (position, near/far, zoom tier) is derived here.
import { Vector3 } from 'three';
import { distanceKm, EARTH_RADIUS, STAGE_SCALE, latLonToVec3, slerpLatLon, tangentFrame, type LatLon } from '../globe/geo';

export type View = {
  focus: LatLon;
  /** Distance from the focus point to the camera, km. */
  distanceKm: number;
  /** Degrees from looking straight down (0) toward the horizon (90). */
  tilt: number;
  /** Degrees clockwise from north. */
  heading: number;
};

export type Tier = 'globe' | 'region' | 'stage';
/** Zoom tiers by camera distance (plan §5). */
export const TIER_KM = { region: 3000, stage: 150 } as const;
export const tierOf = (distance: number): Tier => (distance > TIER_KM.region ? 'globe' : distance > TIER_KM.stage ? 'region' : 'stage');

export const MIN_DISTANCE_KM = 0.5;
export const MAX_DISTANCE_KM = 32000;

/** Tilt actually used: far out the globe is seen straight on; tilt grows as the camera comes down. */
export function effectiveTilt(v: View): number {
  const t = Math.min(1, Math.max(0, (4500 - v.distanceKm) / 3500));
  return v.tilt * t;
}

/** Camera position and up vector for a view. `groundKm` is the terrain height under the focus. */
export function cameraPose(v: View, groundKm = 0) {
  const { east, north, up } = tangentFrame(v.focus);
  const target = latLonToVec3(v.focus, EARTH_RADIUS + groundKm);
  const tilt = (effectiveTilt(v) * Math.PI) / 180, h = (v.heading * Math.PI) / 180;
  const forward = north.clone().multiplyScalar(Math.cos(h)).addScaledVector(east, Math.sin(h)); // ground direction the camera faces
  const back = up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(forward, -Math.sin(tilt));
  const position = target.clone().addScaledVector(back, v.distanceKm);
  const camUp = forward.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up, Math.sin(tilt));
  return { position, target, up: camUp };
}

/** Near and far planes that keep depth precision from a stage close-up to the whole globe. */
export function clipPlanes(position: Vector3) {
  const alt = Math.max(0.01, position.length() - EARTH_RADIUS);
  const near = Math.max(0.002, alt * 0.02);
  const horizon = Math.sqrt(2 * EARTH_RADIUS * alt + alt * alt);
  const far = horizon + 800 + alt;
  return { near, far: Math.max(far, near * 10) };
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpAngle = (a: number, b: number, t: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;

/** A flight from one view to another, rising over long hops so the viewer keeps their bearings. */
export function flight(from: View, to: View, walking = false) {
  const arc = distanceKm(from.focus, to.focus);
  // Flights take longer for longer hops and bigger zoom changes, within 0.6..3.2 s. A hop within a stage is
  // no faster than the figures walk (150 m/s, Diorama), so the camera keeps pace with them (Lehi to the tree).
  const zoom = Math.abs(Math.log(to.distanceKm / from.distanceKm));
  const walk = walking && arc < 5 ? (arc * 1000) / STAGE_SCALE / 150 : 0;
  const duration = Math.min(3.2, Math.max(0.6, 0.6 + arc / 2500 + zoom * 0.25, walk));
  const peak = Math.max(from.distanceKm, to.distanceKm, arc * 0.9);
  return {
    duration,
    at(t: number): View {
      const s = smooth(Math.min(1, Math.max(0, t)));
      // Distance: log-interpolate, plus a hump that peaks mid-flight on long hops.
      const base = Math.exp(lerp(Math.log(from.distanceKm), Math.log(to.distanceKm), s));
      const hump = Math.sin(Math.PI * s);
      const d = base + Math.max(0, peak - base) * hump;
      return {
        focus: slerpLatLon(from.focus, to.focus, s),
        distanceKm: d,
        tilt: lerp(from.tilt, to.tilt, s),
        heading: lerpAngle(from.heading, to.heading, s),
      };
    },
  };
}

/** Seconds the camera takes to follow a route of this length (km): a steady pace, longer for longer journeys. */
export const routeSeconds = (km: number) => Math.min(12, Math.max(3.5, 3 + Math.sqrt(km) / 15));
/** Height the camera travels at over a route of this length (km): high enough to see where it is going. */
export const routeHeightKm = (km: number) => Math.min(7000, Math.max(350, km * 0.6));
/** Share of the route spent speeding up (and again slowing down); the rest is at a steady pace. */
const RAMP = 0.12;

/** 0..1 along the route at time 0..1: steady in the middle, easing in and out at the ends. */
function steady(t: number) {
  const v = 1 / (1 - RAMP);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < RAMP) return (v * t * t) / (2 * RAMP);
  if (t > 1 - RAMP) return 1 - (v * (1 - t) ** 2) / (2 * RAMP);
  return v * (t - RAMP / 2);
}

/**
 * A journey flight: up to the start of a route, along it (great circles between its points, as the trail is
 * drawn) at a steady pace, then down to the destination view. `times` gives the story time at each point, so
 * `timeAt` can run the year along with the camera.
 */
export function routeFlight(from: View, route: { points: LatLon[]; times: number[] }, to: View) {
  const { points, times } = route;
  const legs = points.slice(1).map((p, i) => distanceKm(points[i], p));
  const total = legs.reduce((a, b) => a + b, 0);
  const height = routeHeightKm(total);
  const cruise = (focus: LatLon): View => ({ focus, distanceKm: height, tilt: 25, heading: 0 });
  const up = flight(from, cruise(points[0]));
  const down = flight(cruise(points[points.length - 1]), to);
  const along = routeSeconds(total);
  const duration = up.duration + along + down.duration;
  const a = up.duration / duration, b = (up.duration + along) / duration;

  /** Leg index and fraction at a distance along the route. */
  const legAt = (km: number) => {
    let k = 0;
    while (k < legs.length - 1 && km > legs[k]) km -= legs[k++];
    return { k, f: legs[k] > 0 ? Math.min(1, km / legs[k]) : 1 };
  };
  const routeU = (t: number) => steady((t - a) / (b - a));

  return {
    duration,
    at(t: number): View {
      if (t < a) return up.at(t / a);
      if (t >= b) return down.at((t - b) / (1 - b));
      const { k, f } = legAt(routeU(t) * total);
      return cruise(slerpLatLon(points[k], points[k + 1], f));
    },
    /** Story time at flight time t: the route's start until it moves, then along it, then its end. */
    timeAt(t: number): number {
      if (t < a) return times[0];
      if (t >= b) return times[times.length - 1];
      const { k, f } = legAt(routeU(t) * total);
      return times[k] + (times[k + 1] - times[k]) * f;
    },
    /** True while the camera is still on its way (before the descent). */
    moving: (t: number) => t < b,
  };
}
