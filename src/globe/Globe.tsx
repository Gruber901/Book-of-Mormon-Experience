// The storybook globe: terrain tiles that refine as the camera comes down (with the toon sea drawn in
// the same pass), rivers, and the atmosphere rim.
import { use, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { SphereGeometry, Vector4 } from 'three';
import { EARTH_RADIUS } from './geo';
import { atmosphereMaterial, terrainMaterial, WORLD_UNIFORMS } from './materials';
import { loadSurface } from './surface';
import { loadWorld } from './worldData';
import { Terrain } from './TerrainTiles';
import { Coastlines } from './Coastlines';
import { useStore } from '../state/store';
import { currentLook } from '../render/PostFX';

export function Globe() {
  const surface = use(loadSurface());
  const world = use(loadWorld());

  const mats = useMemo(() => {
    const b = world.meta.detail;
    const box = new Vector4(b.lat0, b.lat1, b.lon0, b.lon1);
    return {
      terrain: terrainMaterial(world.globe.texture, world.real.texture, world.detail.texture, box, world.meta.oceanKm),
      air: atmosphereMaterial(),
    };
  }, [world]);
  const airGeo = useMemo(() => new SphereGeometry(EARTH_RADIUS * 1.035, 96, 48), []);

  useFrame((_, dt) => {
    WORLD_UNIFORMS.uTime.value += dt;
    WORLD_UNIFORMS.uGlow.value = currentLook.glow;
    // Ease the morph toward the store's value so the coda's cross-fade is smooth however it is driven.
    const target = useStore.getState().morph;
    const m = WORLD_UNIFORMS.uMorph;
    m.value += (target - m.value) * Math.min(1, dt * 2.5);
    if (Math.abs(target - m.value) < 1e-3) m.value = target;
  });

  return (
    <group name="globe">
      <Terrain surface={surface} material={mats.terrain} />
      <Coastlines surface={surface} lines={world.lines} />
      <mesh name="atmosphere" geometry={airGeo} material={mats.air} renderOrder={-1} />
    </group>
  );
}
