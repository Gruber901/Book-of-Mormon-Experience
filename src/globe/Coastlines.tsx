// Rivers drawn as screen-space lines (coastlines are drawn by the terrain shader itself, where the ground
// meets the sea). Lines are lifted off the ground in proportion to the camera's height, so hills never
// swallow them, by scaling their group about the globe's center.
import { useMemo, useRef, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { Group, Vector3 } from 'three';
import { EARTH_RADIUS, latLonToVec3 } from './geo';
import { WORLD_UNIFORMS } from './materials';
import type { Surface } from './surface';
import type { Lines } from './worldData';
import { PALETTE } from '../style/palette';

type Poly = [number, number][];

/** Flattens polylines into segment pairs following the ground. */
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

/** Scales a group of ground-hugging lines so they float `liftKm(altitude)` above the ground. */
export function useLift(ref: React.RefObject<Group | null>, perKm = 0.006, min = 0.15, max = 12) {
  useFrame(({ camera }) => {
    const alt = camera.position.length() - EARTH_RADIUS;
    const lift = Math.min(max, Math.max(min, alt * perKm));
    ref.current?.scale.setScalar(1 + lift / EARTH_RADIUS);
  });
}

export function Coastlines({ surface, lines }: { surface: Surface; lines: Lines }) {
  const { rivers, sidon } = useMemo(() => {
    const riverH = (lat: number, lon: number) => surface.groundKm({ lat, lon }) + 0.1;
    return { rivers: segments(lines.rivers, riverH), sidon: segments(lines.newWorldRivers, riverH) };
  }, [surface, lines]);

  const sidonRef = useRef<ComponentRef<typeof Line>>(null);
  const group = useRef<Group>(null);
  useLift(group);
  useFrame(() => {
    const m = WORLD_UNIFORMS.uMorph.value;
    if (sidonRef.current) sidonRef.current.material.opacity = 0.9 * (1 - m);
  });

  return (
    <group name="lines" ref={group}>
      <Line segments points={rivers} color={PALETTE.riverTeal} lineWidth={1.1} transparent opacity={0.85} depthWrite={false} />
      <Line ref={sidonRef} segments points={sidon} color={PALETTE.riverTeal} lineWidth={2} transparent opacity={0.9} depthWrite={false} />
    </group>
  );
}
