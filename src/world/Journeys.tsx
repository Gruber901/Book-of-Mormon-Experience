// Journeys drawn up to the current time (storyboard §3): the route so far, with a token where the
// travellers are. Finished trails linger, fading, for TRAIL_MEMORY_YEARS.
import { use, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { Group, Sprite, Vector3 } from 'three';
import { dotIcon } from './icons';
import { loadIndex } from '../data/content';
import { EARTH_RADIUS, latLonToVec3, slerpLatLon, distanceKm, type LatLon } from '../globe/geo';
import { loadSurface } from '../globe/surface';
import { useLift } from '../globe/Coastlines';
import { liveView } from '../camera/CameraRig';
import { journeyAt, stepTime, type JourneyAt } from '../state/timeline';
import { useStore } from '../state/store';
import { PALETTE } from '../style/palette';

const VEHICLE_COLOR: Record<string, string> = { foot: PALETTE.terracotta, ship: PALETTE.softWhite, barges: PALETTE.softWhite, army: '#7a2f2a' };

/** Journeys on the map at the current time (also read by the smoke test through window.__app). */
export function useVisibleJourneys(): JourneyAt[] {
  const index = use(loadIndex());
  const year = useStore((s) => s.year);
  const stepId = useStore((s) => s.stepId);
  return useMemo(() => {
    const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
    const T = stepTime(step ?? { year });
    const pos = new Map(index.locations.map((l) => [l.id, l.position]));
    const resolve = (at: string | LatLon) => (typeof at === 'string' ? pos.get(at) : at);
    return index.journeys.map((j) => journeyAt(j, T, resolve)).filter((x): x is JourneyAt => x !== null);
  }, [index, year, stepId]);
}

/** Densifies a route along great circles and lifts it just above the land or sea. */
function routePoints(points: LatLon[], height: (p: LatLon) => number): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 0; i < points.length; i++) {
    if (i === 0) {
      out.push(latLonToVec3(points[0], EARTH_RADIUS + height(points[0])));
      continue;
    }
    const a = points[i - 1], b = points[i];
    const n = Math.max(1, Math.ceil(distanceKm(a, b) / 25));
    for (let k = 1; k <= n; k++) {
      const p = slerpLatLon(a, b, k / n);
      out.push(latLonToVec3(p, EARTH_RADIUS + height(p)));
    }
  }
  return out;
}

export function Journeys() {
  const surface = use(loadSurface());
  const visible = useVisibleJourneys();
  const height = (p: LatLon) => surface.groundKm(p) + 0.2;
  const group = useRef<Group>(null);
  useLift(group);
  // Down among a diorama's pieces the trail gives way to the standees.
  useFrame(() => {
    if (group.current) group.current.visible = liveView.distanceKm > 30;
  });
  return (
    <group name="journeys" ref={group}>
      {visible.map(({ journey, drawn, opacity, done }) => {
        if (drawn.length < 2) return null;
        const pts = routePoints(drawn, height);
        const color = VEHICLE_COLOR[journey.vehicle] ?? PALETTE.terracotta;
        const sea = journey.vehicle === 'ship' || journey.vehicle === 'barges';
        return (
          <group key={journey.id} name={`journey-${journey.id}`}>
            {/* An ink underline keeps light routes readable on sand and sea. */}
            <Line points={pts} color={PALETTE.ink} lineWidth={4.5} transparent opacity={0.35 * opacity} depthWrite={false} />
            <Line points={pts} color={color} lineWidth={2.6} dashed={sea} dashSize={30} gapSize={18} transparent opacity={opacity} depthWrite={false} />
            {!done && (
              <JourneyToken position={pts[pts.length - 1]} color={color} />
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Where the travellers are now: a small token of constant screen size. */
function JourneyToken({ position, color }: { position: Vector3; color: string }) {
  const ref = useRef<Sprite>(null);
  useFrame(({ camera, size }) => {
    const s = ref.current;
    if (!s) return;
    const k = (14 / size.height) * (2 / camera.projectionMatrix.elements[5]);
    s.scale.set(k, k, 1);
    // Hidden past the horizon (the token is drawn without depth testing).
    s.visible = camera.position.clone().sub(position).dot(position) > 0;
  });
  return (
    <sprite ref={ref} position={position} renderOrder={9} name="journey-token">
      <spriteMaterial map={dotIcon(color)} sizeAttenuation={false} depthTest={false} transparent />
    </sprite>
  );
}
