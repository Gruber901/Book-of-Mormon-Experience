// The diorama material: the look of the style board's painted game pieces in one shader. Flat toon
// lighting (three steps, warm light and cool shade), hand-painted patterns drawn from each face's metre
// coordinates (stone blocks, mud-brick plaster, wood planks, thatch, foliage, striped cloth), an ink line
// along every face edge, and darker earth where a piece meets the ground. Pieces pop up out of the ground
// one after another: each vertex carries a delay, and the shared uPop clock raises it.
import { DoubleSide, ShaderMaterial } from 'three';

/** Shared by every diorama piece: uPop counts seconds since the stage began to rise. */
export const KIT_UNIFORMS = { uPop: { value: 0 }, /** 0 = day, 1 = night: windows glow with lamplight. */ uNight: { value: 0 } };

/** Seconds one piece takes to pop up, and one build step to grow (Builder.part). */
export const POP_S = 0.7;
export const PART_S = 0.45;

export function kitMaterial() {
  return new ShaderMaterial({
    uniforms: KIT_UNIFORMS,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec2 faceSize;
      attribute float pattern;
      attribute float delay;
      attribute vec4 grow;
      attribute vec3 color;
      uniform float uPop;
      varying vec3 vNormal;
      varying vec3 vColor;
      varying vec2 vUv;
      varying vec2 vSize;
      varying float vPattern;
      varying float vY;
      // Ease-out-back: overshoots a little, like a pop-up book page.
      float pop(float t) {
        float x = clamp(t, 0.0, 1.0) - 1.0;
        return 1.0 + 2.2 * x * x * x + 1.2 * x * x;
      }
      void main() {
        vec3 p = position;
        if (grow.w < 0.5) p.y *= max(0.001, pop((uPop - delay) / ${POP_S.toFixed(2)}));
        else {
          // A build step: grows along one axis out of its anchor, smoothly, as if fitted in place.
          float s = max(0.001, smoothstep(0.0, 1.0, (uPop - delay) / ${PART_S.toFixed(2)}));
          vec3 m = vec3(equal(vec3(grow.w), vec3(1.0, 2.0, 3.0)));
          // Across the growth it is full size almost at once; before its turn it shrinks to a point, unseen.
          p = grow.xyz + (p - grow.xyz) * mix(vec3(min(1.0, s * 20.0)), vec3(s), m);
        }
        vNormal = normalize(normal);
        vColor = color;
        vUv = uv;
        vSize = faceSize;
        vPattern = pattern;
        vY = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vColor;
      varying vec2 vUv;
      varying vec2 vSize;
      varying float vPattern;
      varying float vY;
      uniform float uNight;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      // A line of about 'px' pixels where 'd' (in the same units as the coordinates) is near zero.
      float inkLine(float d, float fw, float px) { return 1.0 - smoothstep(px * 0.5, px * 0.5 + 1.0, d / max(fw, 1e-5)); }

      // Each pattern returns a brightness multiplier and sets ink (0..1) for drawn lines.
      float stone(vec2 uv, float fw, out float ink, bool top) {
        if (top) {
          // Flagstones: an irregular grid.
          vec2 g = uv / vec2(1.1, 0.9);
          vec2 id = floor(g + vec2(hash(vec2(floor(g.y), 3.0)) * 0.5, 0.0));
          vec2 f = fract(g + vec2(hash(vec2(floor(g.y), 3.0)) * 0.5, 0.0));
          float e = min(min(f.x, 1.0 - f.x) * 1.1, min(f.y, 1.0 - f.y) * 0.9);
          ink = inkLine(e, fw, 1.0) * 0.55;
          return 0.9 + 0.16 * hash(id);
        }
        float row = floor(uv.y / 0.55);
        float w = 0.95 + 0.45 * hash(vec2(row, 1.7));
        float off = mod(row, 2.0) * 0.5 * w;
        float col = floor((uv.x + off) / w);
        float fx = fract((uv.x + off) / w) * w, fy = fract(uv.y / 0.55) * 0.55;
        float e = min(min(fx, w - fx), min(fy, 0.55 - fy));
        ink = inkLine(e, fw, 1.2) * 0.6;
        // Chipped corners and weathering.
        return 0.86 + 0.2 * hash(vec2(col, row)) - 0.06 * noise(uv * 3.0);
      }
      float plaster(vec2 uv, float fw, out float ink) {
        float m = noise(uv * 0.9) * 0.6 + noise(uv * 3.1) * 0.4;
        ink = 0.0;
        // Patches where the plaster has fallen away to show the bricks beneath.
        if (m < 0.28) {
          float row = floor(uv.y / 0.3);
          float fx = fract((uv.x + mod(row, 2.0) * 0.3) / 0.6) * 0.6, fy = fract(uv.y / 0.3) * 0.3;
          float e = min(min(fx, 0.6 - fx), min(fy, 0.3 - fy));
          ink = inkLine(e, fw, 1.0) * 0.45;
          return 0.84;
        }
        return 0.92 + 0.12 * m;
      }
      float wood(vec2 uv, float fw, out float ink) {
        float fx = fract(uv.x / 0.32) * 0.32;
        ink = inkLine(min(fx, 0.32 - fx), fw, 1.0) * 0.5;
        float plank = floor(uv.x / 0.32);
        return 0.86 + 0.12 * hash(vec2(plank, 2.0)) + 0.06 * (noise(vec2(uv.x * 9.0, uv.y * 0.8)) - 0.5);
      }
      float thatch(vec2 uv, float fw, out float ink) {
        float s = noise(vec2(uv.x * 7.0, uv.y * 0.9));
        ink = smoothstep(0.72, 0.9, s) * 0.35;
        return 0.88 + 0.16 * noise(vec2(uv.x * 14.0, uv.y * 1.5));
      }
      float foliage(vec2 uv, out float ink) {
        float s = noise(uv * 1.3) * 0.6 + noise(uv * 3.7) * 0.4;
        ink = 0.0;
        return 0.82 + 0.3 * s;
      }
      float cloth(vec2 uv, out float ink) {
        ink = 0.0;
        return mod(floor(uv.x / 0.7), 2.0) < 1.0 ? 1.0 : 0.88;
      }
      float earth(vec2 uv, out float ink) {
        ink = 0.0;
        return 0.86 + 0.18 * noise(uv * 1.7) + 0.06 * hash(floor(uv * 6.0));
      }

      void main() {
        vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 base = pow(vColor, vec3(2.2));
        int pat = int(vPattern + 0.5);
        if (pat == 10) {
          // A window: dark by day, lamplit by night.
          gl_FragColor = vec4(mix(base, vec3(1.0, 0.62, 0.22), uNight), 1.0);
          #include <colorspace_fragment>
          return;
        }
        if (pat == 11) {
          // Water: flat toon bands that ripple, with a few drawn wave lines; unlit like the globe's sea.
          vec2 fw3 = fwidth(vUv);
          float r = noise(vUv * vec2(0.35, 0.9)) + 0.35 * noise(vUv * 1.7);
          float band = floor(r * 3.0) / 3.0;
          float wave = abs(fract(vUv.y * 0.45 + 0.6 * noise(vUv * 0.3)) - 0.5);
          float wl = inkLine(wave, max(fw3.x, fw3.y) * 0.45, 1.0) * step(0.55, noise(vUv * 0.5 + 3.0)) * 0.35;
          vec3 wc = base * (0.92 + 0.14 * band);
          wc = mix(wc, vec3(0.93, 0.98, 0.96), wl);
          gl_FragColor = vec4(wc, 1.0);
          #include <colorspace_fragment>
          return;
        }
        if (pat == 7) {
          // Light, not flame: the pillar of fire and holy light are unlit.
          gl_FragColor = vec4(base * 1.4, 1.0);
          #include <colorspace_fragment>
          return;
        }
        vec2 fw2 = fwidth(vUv);
        float fw = max(fw2.x, fw2.y);
        float ink = 0.0, k = 1.0;
        bool top = n.y > 0.7;
        if (pat == 1) k = stone(vUv, fw, ink, top);
        else if (pat == 2) k = plaster(vUv, fw, ink);
        else if (pat == 3) k = wood(vUv, fw, ink);
        else if (pat == 4) k = thatch(vUv, fw, ink);
        else if (pat == 5) k = foliage(vUv, ink);
        else if (pat == 6) k = cloth(vUv, ink);
        else if (pat == 8) k = earth(vUv, ink);
        else if (pat == 9) { float i2; k = stone(vUv, fw, i2, true); ink = i2 * 0.6; }

        // Toon light: warm key from the upper left of the board, cool shade (style bible: Lighting).
        vec3 L = normalize(vec3(-0.55, 0.75, 0.45));
        float d = dot(n, L);
        float step3 = d < 0.05 ? 0.64 : d < 0.45 ? 0.84 : 1.0;
        vec3 light = mix(vec3(0.80, 0.84, 0.98), vec3(1.06, 1.0, 0.92), step(0.5, step3 - 0.6));
        // Soft contact shade where pieces meet the ground.
        float ao = abs(n.y) > 0.7 ? 1.0 : mix(0.74, 1.0, smoothstep(0.0, 6.0, vY));
        vec3 c = base * k * step3 * light * ao;

        // Ink: the face's own edges, and its pattern lines.
        if (vSize.x > 0.0) {
          float e = min(min(vUv.x, vSize.x - vUv.x), min(vUv.y, vSize.y - vUv.y));
          ink = max(ink, inkLine(e, fw, 1.4) * 0.8);
        }
        c = mix(c, vec3(0.045, 0.025, 0.014), ink);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
