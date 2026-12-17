// Shaders for the storybook globe: toon terrain, banded ocean, atmosphere rim.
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

const DITHER = /* glsl */ `
  float dither(vec2 frag) { return fract(52.9829189 * fract(dot(floor(frag), vec2(0.06711056, 0.00583715)))); }
`;

/**
 * Terrain. `detailBox` (lat0, lat1, lon0, lon1) is where the detail patch replaces the base globe: the base
 * draws there only as the morph brings in the real Americas, and the patch dissolves out in step.
 */
export function terrainMaterial(role: 'base' | 'detail', detailBox: Vector4) {
  return new ShaderMaterial({
    uniforms: { ...WORLD_UNIFORMS, uBox: { value: detailBox } },
    defines: role === 'base' ? { BASE: 1 } : { DETAIL: 1 },
    vertexShader: /* glsl */ `
      attribute vec3 position2;
      attribute vec3 color2;
      uniform float uMorph;
      varying vec3 vView;
      varying vec3 vUpView;
      varying vec3 vColor;
      varying vec3 vObj;
      void main() {
        vec3 p = mix(position, position2, uMorph);
        vObj = p;
        vColor = mix(color, color2, uMorph);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vView = mv.xyz;
        vUpView = normalize(normalMatrix * normalize(p));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uMorph;
      uniform vec4 uBox;
      varying vec3 vView;
      varying vec3 vUpView;
      varying vec3 vColor;
      varying vec3 vObj;
      ${LIGHTING}
      ${DITHER}
      void main() {
        vec2 ll = latLonOf(vObj);
        bool inBox = ll.x > uBox.x && ll.x < uBox.y && ll.y > uBox.z && ll.y < uBox.w;
        float d = dither(gl_FragCoord.xy);
        #ifdef BASE
          if (inBox && d >= uMorph) discard;
        #else
          if (d < uMorph) discard;
        #endif
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        vec3 up = normalize(vUpView);
        // Higher ground is a touch lighter, so plateaus and ridges read even where they are flat.
        float h = length(vObj) - ${EARTH_RADIUS.toFixed(1)};
        float lift = 0.9 + 0.2 * clamp(h / 24.0, 0.0, 1.0);
        vec3 c = srgbToLinear(vColor) * toon(n, up) * sphereShade(up) * lift;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
    vertexColors: true,
  });
}

function bandsGlsl() {
  // Unrolled band lookup from the palette: distance (km) → color.
  const lines = OCEAN_BANDS.map((b, i) => {
    const c = new Color(b.color);
    return `${i === 0 ? '' : 'if (d >= ' + b.fromKm.toFixed(1) + ') '}c = vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)});`;
  });
  return lines.join('\n        ');
}

/** The toon ocean: hard color bands by distance from the shore, a foam line and slow foam rings. */
export function oceanMaterial(globe: Texture, real: Texture, detail: Texture, detailBox: Vector4, oceanKm: number) {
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
      varying vec3 vObj;
      varying vec3 vUpView;
      void main() {
        vObj = position;
        vUpView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uGlobe, uReal, uDetail;
      uniform vec4 uBox;
      uniform float uOceanKm, uMorph, uTime;
      varying vec3 vObj;
      varying vec3 vUpView;
      ${LIGHTING}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 ll = latLonOf(vObj);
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
        c = mix(c, vec3(0.86, 0.95, 0.93), rings * 0.55);
        c *= sphereShade(normalize(vUpView));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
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
