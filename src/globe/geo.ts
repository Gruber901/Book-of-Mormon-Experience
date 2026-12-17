// Story-world coordinates. One unit = one kilometre; the globe's sea level has radius EARTH_RADIUS.
// Axes: +y is north, lon 0 lies on +x, and east turns toward -z, so the Americas face +z.
//   x = cos(lat) cos(lon), y = sin(lat), z = -cos(lat) sin(lon)
// Data maps are equirectangular: u = (lon + 180) / 360, v = (lat + 90) / 180, image row 0 = north.
import { Matrix4, Vector3 } from 'three';

export const EARTH_RADIUS = 6371;
/** Height of a 1.0 relief value, in km. Exaggerated (about 4×) for the storybook look. */
export const RELIEF_KM = 34;
/** Lowest land sits a little above the sea so coasts read cleanly. */
export const LAND_BASE_KM = 0.5;
/** The sea floor under the toon ocean. */
export const SEABED_KM = -3;
/**
 * How much larger than life a stage is drawn on the globe. A diorama's content is authored in true metres,
 * but the world draws it ten times larger, so a city reads as a place on the map rather than a speck
 * (docs/decisions.md: "Cities are drawn ten times larger than life").
 */
export const STAGE_SCALE = 10;

export type LatLon = { lat: number; lon: number };
const D = Math.PI / 180;

export function latLonToVec3({ lat, lon }: LatLon, radius = EARTH_RADIUS, out = new Vector3()): Vector3 {
  const cl = Math.cos(lat * D);
  return out.set(cl * Math.cos(lon * D) * radius, Math.sin(lat * D) * radius, -cl * Math.sin(lon * D) * radius);
}

export function vec3ToLatLon(v: Vector3): LatLon {
  const r = v.length();
  return { lat: Math.asin(Math.max(-1, Math.min(1, v.y / r))) / D, lon: Math.atan2(-v.z, v.x) / D };
}

/** Unit vectors pointing east, north and up at a point on the sphere. */
export function tangentFrame({ lat, lon }: LatLon) {
  const sl = Math.sin(lat * D), cl = Math.cos(lat * D), so = Math.sin(lon * D), co = Math.cos(lon * D);
  return {
    east: new Vector3(-so, 0, -co),
    north: new Vector3(-sl * co, cl, sl * so),
    up: new Vector3(cl * co, sl, -cl * so),
  };
}

/**
 * The local frame of a stage: a matrix whose x axis points east, y axis up and z axis south, in metres,
 * with its origin on the sphere at `anchor` raised by `heightKm`. Three.js objects placed inside it use
 * ordinary y-up coordinates, so kit pieces and cutouts need no globe math. `scale` enlarges the frame
 * (the app passes STAGE_SCALE); offsets stay in the content's metres.
 */
export function stageMatrix(anchor: LatLon, heightKm = 0, out = new Matrix4(), scale = 1): Matrix4 {
  const { east, north, up } = tangentFrame(anchor);
  const origin = latLonToVec3(anchor, EARTH_RADIUS + heightKm);
  const s = scale / 1000; // metres → km
  const south = north.clone().negate();
  return out.makeBasis(east.multiplyScalar(s), up.multiplyScalar(s), south.multiplyScalar(s)).setPosition(origin);
}

/** World position of an element offset [east, north] in metres from a stage anchor, at a height in metres. */
export function offsetToWorld(anchor: LatLon, [e, n]: [number, number], heightM = 0, anchorHeightKm = 0, scale = 1): Vector3 {
  return new Vector3(e, heightM, -n).applyMatrix4(stageMatrix(anchor, anchorHeightKm, undefined, scale));
}

/** The [east, north] offset in metres of a world point from a stage anchor (inverse of offsetToWorld, ignoring height). */
export function worldToOffset(anchor: LatLon, p: Vector3, anchorHeightKm = 0, scale = 1): [number, number] {
  const local = p.clone().applyMatrix4(stageMatrix(anchor, anchorHeightKm, undefined, scale).invert());
  return [local.x, -local.z];
}

/** Great-circle distance in km at sea level. */
export function distanceKm(a: LatLon, b: LatLon): number {
  const h = Math.sin(((b.lat - a.lat) * D) / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin(((b.lon - a.lon) * D) / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Point along the great circle from a to b, t in 0..1. */
export function slerpLatLon(a: LatLon, b: LatLon, t: number): LatLon {
  const va = latLonToVec3(a, 1), vb = latLonToVec3(b, 1);
  const angle = va.angleTo(vb);
  if (angle < 1e-9) return { ...a };
  const s = Math.sin(angle);
  const v = va.multiplyScalar(Math.sin((1 - t) * angle) / s).add(vb.multiplyScalar(Math.sin(t * angle) / s));
  return vec3ToLatLon(v);
}
