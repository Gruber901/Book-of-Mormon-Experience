// Ink coastlines and teal rivers drawn as screen-space lines. The imagined and real coasts cross-fade
// with the morph.
import { useMemo, useRef, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { Vector3 } from 'three';
import { EARTH_RADIUS, latLonToVec3 } from './geo';
import { terrainHeightKm } from './terrain';
import { WORLD_UNIFORMS } from './materials';
import type { World } from './worldData';
import { PALETTE } from '../style/palette';

type Poly = [number, number][];

/** Flattens polylines into segment pairs, at a fixed height or following the terrain. */
function segments(polys: Poly[], height: (lat: number, lon: number) => number): Vector3[] {
  const out: Vector3[] = [];
  for (const poly of polys) {
    for (let i = 0; i + 1 < poly.length; i++) {
      const [lon0, lat0] = poly[i], [lon1, lat1] = poly[i + 1];
      if (Math.abs(lon1 - lon0) > 180) continue; // skip the dateline jump
      out.push(latLonToVec3({ lat: lat0, lon: lon0 }, EARTH_RADIUS + height(lat0, lon0)));
      out.push(latLonToVec3({ lat: lat1, lon: lon1 }, EARTH_RADIUS + height(lat1, lon1)));
    }
  }
  return out;
}

export function Coastlines({ world }: { world: World }) {
  const { coast, coastReal, rivers, sidon } = useMemo(() => {
    const coastH = () => 0.9;
    const riverH = (lat: number, lon: number) => Math.max(0.9, terrainHeightKm({ lat, lon }, world.globe, world.detail) + 0.4);
    return {
      coast: segments(world.lines.coast, coastH),
      coastReal: segments(world.lines.coastReal, coastH),
      rivers: segments(world.lines.rivers, riverH),
      sidon: segments(world.lines.newWorldRivers, riverH),
    };
  }, [world]);

  const imagined = useRef<ComponentRef<typeof Line>>(null);
  const real = useRef<ComponentRef<typeof Line>>(null);
  const sidonRef = useRef<ComponentRef<typeof Line>>(null);
  useFrame(() => {
    const m = WORLD_UNIFORMS.uMorph.value;
    if (imagined.current) imagined.current.material.opacity = 0.62 * (1 - m);
    if (real.current) real.current.material.opacity = 0.62 * m;
    if (sidonRef.current) sidonRef.current.material.opacity = 0.9 * (1 - m);
    if (real.current) real.current.visible = m > 0.001;
    if (imagined.current) imagined.current.visible = m < 0.999;
  });

  return (
    <group name="lines">
      <Line ref={imagined} segments points={coast} color={PALETTE.ink} lineWidth={1.3} transparent opacity={0.62} depthWrite={false} />
      <Line ref={real} segments points={coastReal} color={PALETTE.ink} lineWidth={1.3} transparent opacity={0} depthWrite={false} visible={false} />
      <Line segments points={rivers} color={PALETTE.riverTeal} lineWidth={1.1} transparent opacity={0.85} depthWrite={false} />
      <Line ref={sidonRef} segments points={sidon} color={PALETTE.riverTeal} lineWidth={2} transparent opacity={0.9} depthWrite={false} />
    </group>
  );
}
