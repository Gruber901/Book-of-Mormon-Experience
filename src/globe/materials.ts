// Shaders for the storybook globe: toon terrain with the banded ocean in the same pass, and the atmosphere rim.
// They share WORLD_UNIFORMS, which the Look controller (src/globe/Look.tsx) eases toward the era's look.
import { AdditiveBlending, BackSide, Color, ShaderMaterial, Texture, Vector4 } from 'three';
import { EARTH_RADIUS } from './geo';
import { OCEAN_BANDS, PALETTE } from '../style/palette';

export const WORLD_UNIFORMS = {
  uTime: { value: 0 },
  /** 0 = imagined New World, 1 = real Americas (the coda's morph). */
  uMorph: { value: 0 },
  /** 0..1: how far the camera has come down toward the ground (fades the atmosphere and haze). */
  uLow: { value: 0 },
  /** 0..1: the golden glow of the visit of Christ and the Era of Peace. */
  uGlow: { value: 0 },
};

const LIGHTING = /* glsl */ `
  // Key light from the upper left of the view, toward the viewer (style bible: Lighting).
  const vec3 KEY = normalize(vec3(-0.45, 0.62, 0.64));
  vec3 srgbToLinear(vec3 c) { return pow(c, vec3(2.2)); }
  // Gentle whole-sphere shading so the globe reads round without a hard night side.
  float sphereShade(vec3 upView) { return 0.80 + 0.20 * smoothstep(-0.3, 0.7, dot(upView, KEY)); }
  // Three-step toon ramp on the facet's tilt toward the light, relative to flat ground.
  float toon(vec3 nView, vec3 upView) {
    float d = dot(nView, KEY) - dot(upView, KEY);
    return d < -0.13 ? 0.62 : d < -0.035 ? 0.84 : d > 0.09 ? 1.07 : 1.0;
  }
  vec2 latLonOf(vec3 p) {
    vec3 n = normalize(p);
    return vec2(degrees(asin(clamp(n.y, -1.0, 1.0))), degrees(atan(-n.z, n.x)));
  }
`;

function bandsGlsl() {
  // Unrolled band lookup from the palette: distance (km) → color.
  const lines = OCEAN_BANDS.map((b, i) => {
    const c = new Color(b.color);
    return `${i === 0 ? '' : 'if (d >= ' + b.fromKm.toFixed(1) + ') '}c = vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)});`;
  });
  return lines.join('\n          ');
}

/**
 * Terrain and sea in one material (src/globe/tiles.ts). Land facets are flat biome colors on a toon ramp.
 * Where a vertex lies under the sea, its signed height is negative: those fragments are painted as the
 * toon ocean (hard color bands by distance from the shore, drifting foam rings), and an ink line is drawn
 * where the height crosses zero, so the coast stays crisp at every zoom.
 */
export function terrainMaterial(globe: Texture, real: Texture, detail: Texture, detailBox: Vector4, oceanKm: number) {
  const ink = new Color(PALETTE.ink);
  return new ShaderMaterial({
    uniforms: {
      ...WORLD_UNIFORMS,
      uGlobe: { value: globe },
      uReal: { value: real },
      uDetail: { value: detail },
      uBox: { value: detailBox },
      uOceanKm: { value: oceanKm },
    },
    vertexShader: /* glsl */ `
      attribute vec3 position2;
      attribute vec3 color2;
      attribute vec2 heights;
      uniform float uMorph;
      varying vec3 vView;
      varying vec3 vUpView;
      varying vec3 vColor;
      varying vec3 vWorld;
      varying float vH;
      void main() {
        vec3 p = mix(position, position2, uMorph);
        vec4 w = modelMatrix * vec4(p, 1.0);
        vWorld = w.xyz;
        vColor = mix(color, color2, uMorph);
        vH = mix(heights.x, heights.y, uMorph);
        vec4 mv = viewMatrix * w;
        vView = mv.xyz;
        vUpView = normalize((viewMatrix * vec4(normalize(w.xyz), 0.0)).xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uGlobe, uReal, uDetail;
      uniform vec4 uBox;
      uniform float uOceanKm, uMorph, uTime;
      varying vec3 vView;
      varying vec3 vUpView;
      varying vec3 vColor;
      varying vec3 vWorld;
      varying float vH;
      ${LIGHTING}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      vec3 sea(vec2 ll) {
        vec2 uv = vec2((ll.y + 180.0) / 360.0, (90.0 - ll.x) / 180.0);
        float g = mix(texture2D(uGlobe, uv).g, texture2D(uReal, uv).g, uMorph);
        if (ll.x > uBox.x && ll.x < uBox.y && ll.y > uBox.z && ll.y < uBox.w) {
          vec2 duv = vec2((ll.y - uBox.z) / (uBox.w - uBox.z), (uBox.y - ll.x) / (uBox.y - uBox.x));
          g = mix(texture2D(uDetail, duv).g, g, uMorph);
        }
        float d = g * uOceanKm;
        // Wobble the band edges so they aren't perfect offsets of the coast.
        float wob = noise(ll * 1.7) * 2.0 - 1.0;
        d *= 1.0 + 0.18 * wob;
        vec3 c;
          ${bandsGlsl()}
        // A foam ring drifting out from the shore, then fading.
        float ring = fract(d / 14.0 - uTime * 0.05);
        float rings = (1.0 - smoothstep(0.0, 28.0, d)) * step(0.9, ring);
        return mix(c, vec3(0.86, 0.95, 0.93), rings * 0.55);
      }
      void main() {
        vec3 up = normalize(vUpView);
        vec3 c;
        if (vH < 0.0) {
          // The sea: flat, banded, lit only by the gentle sphere term.
          c = sea(latLonOf(vWorld)) * sphereShade(up); // band colors are already linear (three.js Color)
        } else {
          vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
          // Higher ground is a touch lighter, so plateaus and ridges read even where they are flat.
          float lift = 0.9 + 0.2 * clamp(vH / 24.0, 0.0, 1.0);
          c = srgbToLinear(vColor) * toon(n, up) * sphereShade(up) * lift;
        }
        // The coastline: an ink line about 1.5 px wide where the height crosses sea level.
        float e = abs(vH) / max(fwidth(vH), 1e-5);
        float line = 1.0 - smoothstep(0.5, 1.3, e);
        c = mix(c, vec3(${ink.r.toFixed(4)}, ${ink.g.toFixed(4)}, ${ink.b.toFixed(4)}), line * 0.55);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
    vertexColors: true,
  });
}

/** A soft rim of sky around the globe, fading out as the camera comes down. */
export function atmosphereMaterial() {
  const c = new Color('#9ccbe8');
  return new ShaderMaterial({
    uniforms: { ...WORLD_UNIFORMS, uColor: { value: c }, uInner: { value: EARTH_RADIUS } },
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uLow;
      uniform float uGlow;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        // On the back faces of the shell, grazing view rays (the rim) see the most air.
        float graze = clamp(-dot(normalize(vN), normalize(vV)), 0.0, 1.0);
        float a = pow(smoothstep(0.0, 0.25, graze), 2.2);
        // Golden years: the rim turns to warm light and widens.
        vec3 gold = vec3(1.0, 0.74, 0.32);
        float wide = pow(smoothstep(0.0, 0.25, graze), 1.2);
        vec3 col = mix(uColor * a * 0.42, gold * mix(a, wide, 0.6) * 0.75, uGlow);
        gl_FragColor = vec4(col * (1.0 - uLow), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

export const INK = new Color(PALETTE.ink);
