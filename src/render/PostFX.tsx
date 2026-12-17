// Post-processing and the era look. High quality runs the storybook pass (edges, grade, grain,
// darkness); low quality skips post-processing and shows the grade as a DOM overlay instead.
import { forwardRef, use, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { EffectComposer } from '@react-three/postprocessing';
import { Color } from 'three';
import { StorybookEffect } from './StorybookEffect';
import { useStore } from '../state/store';
import { lookFor, type Look } from '../state/look';
import { loadIndex, type ContentIndex } from '../data/content';
import { eraOfYear } from '../data/eras';

const Storybook = forwardRef<StorybookEffect>(function Storybook(_, ref) {
  const effect = useMemo(() => new StorybookEffect(), []);
  return <primitive ref={ref} object={effect} dispose={null} />;
});

/** The look the scene is easing toward, shared with the low-quality overlay. */
export const currentLook = { tint: new Color('#ffffff'), tintStrength: 0, desat: 0, dark: 0, glow: 0 };

export function targetLook(index: ContentIndex): Look {
  const { year, stepId, lighting } = useStore.getState();
  const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
  const era = index.eras.find((e) => e.id === step?.era) ?? eraOfYear(index.eras, year);
  return lookFor(year, era?.mood, lighting);
}

/** Eases currentLook toward the target every frame; runs at both quality levels. */
export function LookController() {
  const index = use(loadIndex());
  const goal = useMemo(() => new Color(), []);
  useFrame((_, dt) => {
    const t = targetLook(index);
    const k = Math.min(1, dt * 1.6);
    goal.set(t.tint);
    currentLook.tint.lerp(goal, k);
    currentLook.tintStrength += (t.tintStrength - currentLook.tintStrength) * k;
    currentLook.desat += (t.desat - currentLook.desat) * k;
    currentLook.glow += (t.glow - currentLook.glow) * k;
    // Darkness falls quickly and lifts slowly (3 Ne 10:9).
    const dk = t.dark > currentLook.dark ? Math.min(1, dt * 3) : Math.min(1, dt * 0.7);
    currentLook.dark += (t.dark - currentLook.dark) * dk;
  });
  return null;
}

export function PostFX() {
  const quality = useStore((s) => s.quality);
  const effect = useMemo(() => ({ current: null as StorybookEffect | null }), []);
  useFrame(({ camera }) => {
    const e = effect.current;
    if (!e) return;
    e.u('uTint').value.copy(currentLook.tint);
    e.u('uTintStrength').value = currentLook.tintStrength;
    e.u('uDesat').value = currentLook.desat;
    e.u('uDark').value = currentLook.dark;
    e.u('uNear').value = (camera as { near: number }).near;
    e.u('uFar').value = (camera as { far: number }).far;
  });
  if (quality !== 'high') return null;
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <Storybook
        ref={(e) => {
          effect.current = e;
        }}
      />
    </EffectComposer>
  );
}
