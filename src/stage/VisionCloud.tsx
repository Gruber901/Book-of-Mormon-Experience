// The opening of a vision: a soft bank of cloud that gathers out of the scene and parts on a glowing
// light, in place of a hard frame (the user's milestone 3 feedback). It is one camera-facing card drawn
// by a shader: slowly turning cloud whose outer edge thins to nothing, so the vision seems to open in the
// air of the diorama itself, and a warm light where the cloud parts. It swells open over a couple of
// seconds when it appears. Every vision portal uses it (Diorama's portal element), and the Tree of Life
// portal (milestone 4) can reuse it as the doorway into its world. Colours come from the palette.
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Group, ShaderMaterial } from 'three';
import { PALETTE } from '../style/palette';

/** Seconds the cloud takes to swell open. */
export const VISION_OPEN_S = 2.4;

/** The cloud card's shader: one material per opening, with its own clock. */
export function visionCloudMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      /** 0 = closed, 1 = fully open. */
      uOpen: { value: 0 },
      uSeed: { value: Math.random() * 10 },
      uLight: { value: new Color(PALETTE.softWhite) },
      uGold: { value: new Color(PALETTE.warmGold) },
      uCloud: { value: new Color(PALETTE.parchment) },
      uShade: { value: new Color(PALETTE.slate) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime, uOpen, uSeed;
      uniform vec3 uLight, uGold, uCloud, uShade;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
        return v;
      }
      vec2 rot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
      void main() {
        float open = clamp(uOpen, 0.001, 1.0);
        // The card swells from its centre as it opens.
        vec2 p = (vUv * 2.0 - 1.0) / mix(0.35, 1.0, open);
        float r = length(p);
        if (r > 1.25) discard;
        float t = uTime + uSeed;
        // A gentle vortex: the cloud turns slowly about the opening, faster near it.
        vec2 q = rot(p, t * 0.04 + 0.5 / (r + 0.45));
        vec2 warp = vec2(fbm(q * 1.7 + t * 0.05), fbm(q * 1.7 - t * 0.04 + 5.2));
        float n = fbm(q * 2.6 + warp * 1.4);
        // Billowed cloud: thick at the rim of the opening, ragged and thinning to nothing outward.
        float outer = 1.0 - smoothstep(0.45, 1.0, r + (n - 0.5) * 0.55);
        float inner = smoothstep(0.16, 0.5, r + (n - 0.5) * 0.4);
        float cloud = outer * inner * smoothstep(0.2, 0.5, n + 0.3 * (1.0 - r));
        // Painted light: cloud lit from the opening, with a cool shade where it is thick and far.
        float lit = smoothstep(0.45, 0.8, n + 0.35 * (1.0 - r) + 0.25 * (n - fbm(q * 2.6 + warp * 1.4 + vec2(0.06, 0.06))) * 8.0);
        vec3 shade = mix(uCloud, uShade, 0.55);
        vec3 cloudCol = mix(shade, mix(uCloud, uLight, 0.6), lit);
        cloudCol = mix(cloudCol, uGold, 0.25 * (1.0 - smoothstep(0.3, 0.7, r)));
        // The light where the cloud parts: white at the heart, warming to gold, with faint soft rays.
        float a = atan(p.y, p.x);
        float rays = 0.5 + 0.5 * sin(a * 9.0 + t * 0.15 + n * 3.0);
        float glow = 1.0 - smoothstep(0.0, 0.62, r);
        glow *= 0.85 + 0.15 * rays;
        vec3 glowCol = mix(uGold, uLight, smoothstep(0.15, 0.85, glow));
        // A wide soft halo carries the light out into the scene beyond the cloud.
        float halo = 0.28 * (1.0 - smoothstep(0.2, 1.15, r));
        vec3 col = mix(glowCol, cloudCol, cloud);
        float alpha = max(cloud * 0.95, max(glow * 0.97, halo));
        alpha *= smoothstep(0.0, 0.6, uOpen);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * A vision's cloudy opening, standing on the ground at its element's spot and always facing the camera.
 * `radius` is the opening's size in metres (the cloud reaches about twice that); `children` (a title tag,
 * later a portal world's door) sit in the same frame, above the ground.
 */
export function VisionCloud({ radius, children }: { radius: number; children?: ReactNode }) {
  const material = useMemo(visionCloudMaterial, []);
  useEffect(() => () => material.dispose(), [material]);
  const card = useRef<Group>(null);
  const born = useRef<number | null>(null);
  useFrame(({ camera, clock }) => {
    const now = clock.getElapsedTime();
    if (born.current === null) born.current = now;
    const k = Math.min(1, (now - born.current) / VISION_OPEN_S);
    material.uniforms.uOpen.value = 1 - Math.pow(1 - k, 3);
    material.uniforms.uTime.value = now;
    card.current?.lookAt(camera.position);
  });
  const size = radius * 5;
  return (
    <group>
      <group ref={card} position={[0, radius * 2, 0]}>
        <mesh material={material} renderOrder={2}>
          <planeGeometry args={[size, size]} />
        </mesh>
      </group>
      {children}
    </group>
  );
}
