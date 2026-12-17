// The storybook globe: terrain (base cube-sphere + New World detail patch), toon ocean, coastlines,
// rivers and the atmosphere rim. Geometry is baked once per quality level from the data maps.
import { use, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { SphereGeometry, Vector4 } from 'three';
import { EARTH_RADIUS } from './geo';
import { atmosphereMaterial, oceanMaterial, terrainMaterial, WORLD_UNIFORMS } from './materials';
import { buildDetailTerrain, buildGlobeTerrain } from './terrain';
import { loadWorld } from './worldData';
import { Coastlines } from './Coastlines';
import { useStore } from '../state/store';
import { currentLook } from '../render/PostFX';

/** Terrain resolution per quality: cube-sphere cells per face edge, and detail-patch cell size in km. */
export const TERRAIN_DETAIL = { high: { globeN: 128, detailKm: 9 }, low: { globeN: 72, detailKm: 16 } } as const;

export function Globe() {
  const world = use(loadWorld());
  const quality = useStore((s) => s.quality);
  const { globeN, detailKm } = TERRAIN_DETAIL[quality];

  const box = useMemo(() => {
    const b = world.meta.detail;
    return new Vector4(b.lat0, b.lat1, b.lon0, b.lon1);
  }, [world]);

  const base = useMemo(() => buildGlobeTerrain(globeN, world.globe, world.real), [world, globeN]);
  const detail = useMemo(() => buildDetailTerrain(detailKm, world.detail, world.globe, world.real), [world, detailKm]);
  useEffect(() => () => base.dispose(), [base]);
  useEffect(() => () => detail.dispose(), [detail]);

  const mats = useMemo(
    () => ({
      base: terrainMaterial('base', box),
      detail: terrainMaterial('detail', box),
      ocean: oceanMaterial(world.globe.texture, world.real.texture, world.detail.texture, box, world.meta.oceanKm),
      air: atmosphereMaterial(),
    }),
    [world, box],
  );
  const oceanGeo = useMemo(() => new SphereGeometry(EARTH_RADIUS, 192, 96), []);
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
      <mesh name="terrain" geometry={base} material={mats.base} />
      <mesh name="terrain-detail" geometry={detail} material={mats.detail} />
      <mesh name="ocean" geometry={oceanGeo} material={mats.ocean} />
      <Coastlines world={world} />
      <mesh name="atmosphere" geometry={airGeo} material={mats.air} renderOrder={-1} />
    </group>
  );
}
