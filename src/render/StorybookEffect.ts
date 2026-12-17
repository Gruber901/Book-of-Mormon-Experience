// One post-process pass for the whole storybook look (style bible: Outlines and grain, Lighting):
// ink edges from depth, the era's warm or cool grade, the darkness, a paper grain and a soft vignette.
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing';
import { Color, Uniform, Vector2 } from 'three';
import { PALETTE } from '../style/palette';

const fragmentShader = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uTint;
uniform float uTintStrength;
uniform float uDesat;
uniform float uDark;
uniform float uNear;
uniform float uFar;
uniform float uEdges;

float viewDepth(vec2 uv) {
  float d = readDepth(uv);
  // Perspective depth → distance along the view axis, with this frame's near and far.
  return (uNear * uFar) / ((uFar - uNear) * d - uFar) * -1.0;
}

float paper(vec2 p) {
  // Fixed fibre noise at two scales: not animated, so the page feels printed.
  vec2 i = floor(p);
  float a = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453);
  float b = fract(sin(dot(floor(p / 3.0), vec2(39.346, 11.135))) * 24634.6345);
  return a * 0.55 + b * 0.45;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 c = inputColor.rgb;

  // Ink edges where depth jumps relative to its distance (silhouettes of land, hills and pieces).
  if (uEdges > 0.0) {
    float z = viewDepth(uv);
    vec2 t = texelSize * 1.25;
    float e = 0.0;
    e = max(e, abs(viewDepth(uv + vec2(t.x, 0.0)) - z));
    e = max(e, abs(viewDepth(uv - vec2(t.x, 0.0)) - z));
    e = max(e, abs(viewDepth(uv + vec2(0.0, t.y)) - z));
    e = max(e, abs(viewDepth(uv - vec2(0.0, t.y)) - z));
    float edge = smoothstep(0.012, 0.05, e / max(z, 1e-4));
    c = mix(c, uInk, edge * 0.6 * uEdges);
  }

  // Era grade: tint toward the mood's color, with optional desaturation for the cool years.
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(c, vec3(l), uDesat);
  // Grade toward the tint while lifting a little, so golden years glow instead of going muddy.
  // (Channels are scaled around the tint's mid-grey, so blues are only shifted, not drained.)
  // Bright areas take the tint most; dark sea is only shifted, so warm years glow instead of going muddy.
  float lum = dot(c, vec3(0.333));
  vec3 graded = c * (1.0 + (uTint - 0.5) * (0.25 + 0.9 * lum)) + uTint * 0.035;
  c = mix(c, graded, clamp(uTintStrength * 2.5, 0.0, 1.0));

  // Paper grain and a warm vignette.
  float g = paper(gl_FragCoord.xy * 0.9) - 0.5;
  c *= 1.0 + g * 0.07;
  vec2 q = uv - 0.5;
  float v = smoothstep(0.85, 0.25, length(q * vec2(1.1, 1.0)));
  c *= mix(0.78, 1.0, v);

  // The three days of darkness: nothing gives light (3 Ne 8:21-22).
  c *= 1.0 - uDark * 0.97;

  outputColor = vec4(c, inputColor.a);
}
`;

export class StorybookEffect extends Effect {
  constructor() {
    super('StorybookEffect', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, Uniform>([
        ['uInk', new Uniform(new Color(PALETTE.ink))],
        ['uTint', new Uniform(new Color('#ffffff'))],
        ['uTintStrength', new Uniform(0)],
        ['uDesat', new Uniform(0)],
        ['uDark', new Uniform(0)],
        ['uNear', new Uniform(1)],
        ['uFar', new Uniform(1000)],
        ['uEdges', new Uniform(1)],
        ['uRes', new Uniform(new Vector2())],
      ]),
    });
  }
  u(name: string) {
    return this.uniforms.get(name)!;
  }
}
