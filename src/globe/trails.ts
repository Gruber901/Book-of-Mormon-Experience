// Journey trails painted into the ground itself. The terrain shader (src/globe/materials.ts) reads the
// visible routes from a small data texture and draws each one as a brushed path with an ink edge, so a
// trail always lies exactly on the land and sea, over every hill and down every valley, at every zoom
// (docs/decisions.md: "Trails are painted on the ground").
//
// Each segment is a great-circle arc between two route points, stored as four texels:
//   0: start direction (unit vector) and the distance along the route where it starts (km)
//   1: end direction and the segment's length (km)
//   2: the arc's plane normal, worked out here in double precision (float32 in the shader is too coarse
//      for a path a few metres wide on a 6,371 km globe)
//   3: color (linear rgb) and opacity, negative for a dashed (sea) route
import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat, Vector3 } from 'three';
import { latLonToVec3, type LatLon } from './geo';

/** The most segments drawn at once (the routes on the map at one time use a few dozen). */
export const MAX_TRAIL_SEGMENTS = 256;

const TEXELS = 4;
const data = new Float32Array(MAX_TRAIL_SEGMENTS * TEXELS * 4);
const texture = new DataTexture(data, MAX_TRAIL_SEGMENTS * TEXELS, 1, RGBAFormat, FloatType);
texture.magFilter = texture.minFilter = NearestFilter;
texture.needsUpdate = true;

export const TRAIL_UNIFORMS = {
  uTrails: { value: texture },
  uTrailCount: { value: 0 },
  /** 0..1: trails fade out as the camera comes down into a diorama. */
  uTrailFade: { value: 1 },
};

export type TrailRoute = { points: LatLon[]; color: string; opacity: number; dashed: boolean };

const c = new Color();
const nrm = new Vector3();

/** Replaces the painted trails with these routes. */
export function setTrails(routes: TrailRoute[]) {
  let n = 0;
  for (const r of routes) {
    c.set(r.color); // three.js keeps colors linear
    let along = 0;
    for (let i = 1; i < r.points.length && n < MAX_TRAIL_SEGMENTS; i++) {
      const a = latLonToVec3(r.points[i - 1], 1), b = latLonToVec3(r.points[i], 1);
      const len = a.angleTo(b) * 6371;
      if (len < 1e-4) continue;
      nrm.crossVectors(a, b).normalize();
      data.set([a.x, a.y, a.z, along, b.x, b.y, b.z, len, nrm.x, nrm.y, nrm.z, 0, c.r, c.g, c.b, r.dashed ? -r.opacity : r.opacity], n * TEXELS * 4);
      along += len;
      n++;
    }
  }
  TRAIL_UNIFORMS.uTrailCount.value = n;
  texture.needsUpdate = true;
}

/** GLSL: `vec3 paintTrails(vec3 c, vec3 dir, float pxKm)` mixes the trails into a ground or sea color. */
export const TRAILS_GLSL = /* glsl */ `
  uniform sampler2D uTrails;
  uniform int uTrailCount;
  uniform float uTrailFade;
  vec4 trailTexel(int i) { return texelFetch(uTrails, ivec2(i, 0), 0); }
  float trailHash(float x) { return fract(sin(mod(x, 1000.0) * 12.9898) * 43758.5453); }
  float trailWobble(float x) {
    float i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(trailHash(i), trailHash(i + 1.0), f) * 2.0 - 1.0;
  }
  vec3 paintTrails(vec3 c, vec3 dir, float pxKm, vec3 ink) {
    if (uTrailCount == 0 || uTrailFade <= 0.0) return c;
    // The path is about 4 px wide from afar and never narrower than a 40 m track up close.
    float hw = max(2.0 * pxKm, 0.02);
    float edge = hw + 1.3 * pxKm;
    for (int s = 0; s < ${MAX_TRAIL_SEGMENTS}; s++) {
      if (s >= uTrailCount) break;
      vec4 A = trailTexel(s * 4), B = trailTexel(s * 4 + 1);
      vec3 a = A.xyz, b = B.xyz, n = trailTexel(s * 4 + 2).xyz;
      float lenKm = B.w;
      // Quick reject: farther from the segment's middle than half its length plus the brush. Distances
      // are chords (lengths of differences), which stay precise where dot products near 1 do not.
      if (length(dir - normalize(a + b)) * 6371.0 > lenKm * 0.5 + edge * 4.0) continue;
      float across = dot(dir, n) * 6371.0;
      float t = atan(dot(cross(a, dir), n), dot(a, dir)) * 6371.0; // km along from a
      float d;
      if (t < 0.0) d = length(dir - a) * 6371.0;
      else if (t > lenKm) d = length(dir - b) * 6371.0;
      else d = abs(across);
      float along = A.w + clamp(t, 0.0, lenKm);
      // A hand-drawn edge: the width breathes a little along the route.
      float w = 1.0 + 0.22 * trailWobble(along / max(hw * 9.0, 0.05));
      float h = hw * w, e = edge * w;
      if (d > e + pxKm) continue;
      vec4 C = trailTexel(s * 4 + 3);
      float op = abs(C.a) * uTrailFade;
      if (C.a < 0.0) {
        // Sea routes are dashed, with dashes about 10 px long from afar.
        float dash = max(pxKm * 16.0, 0.4);
        if (fract(along / dash) > 0.6) continue;
      }
      float inkA = 1.0 - smoothstep(e - pxKm * 0.8, e + pxKm * 0.4, d);
      float core = 1.0 - smoothstep(h - pxKm * 0.7, h + pxKm * 0.3, d);
      c = mix(c, ink, inkA * 0.45 * op);
      c = mix(c, C.rgb, core * op);
    }
    return c;
  }
`;
