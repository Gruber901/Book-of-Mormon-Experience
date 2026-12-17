// The camera is described by a View: the point it looks at, how far away it is, its tilt from straight
// down and its heading. Everything else (position, near/far, zoom tier) is derived here.
import { Vector3 } from 'three';
import { distanceKm, EARTH_RADIUS, latLonToVec3, slerpLatLon, tangentFrame, type LatLon } from '../globe/geo';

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

export const MIN_DISTANCE_KM = 0.15;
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
export function flight(from: View, to: View) {
  const arc = distanceKm(from.focus, to.focus);
  // Flights take longer for longer hops and bigger zoom changes, within 0.6..3.2 s.
  const zoom = Math.abs(Math.log(to.distanceKm / from.distanceKm));
  const duration = Math.min(3.2, Math.max(0.6, 0.6 + arc / 2500 + zoom * 0.25));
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
