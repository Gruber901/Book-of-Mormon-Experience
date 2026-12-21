// Journeys drawn up to the current time (storyboard §3): the route so far, with a token where the
// travellers are. Finished trails linger, fading, for TRAIL_MEMORY_YEARS. The trails themselves are
// painted into the ground by the terrain shader (src/globe/trails.ts); this draws the tokens.
import { use, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Sprite, Vector3 } from 'three';
import { dotIcon } from './icons';
import { loadIndex } from '../data/content';
import { EARTH_RADIUS, latLonToVec3, type LatLon } from '../globe/geo';
import { loadSurface } from '../globe/surface';
import { useLift } from '../globe/Coastlines';
import { liveView } from '../camera/CameraRig';
import { journeyAt, stepTime, type JourneyAt } from '../state/timeline';
import { useStore } from '../state/store';
import { setTrails, TRAIL_UNIFORMS } from '../globe/trails';
import { PALETTE } from '../style/palette';

export const VEHICLE_COLOR: Record<string, string> = { foot: PALETTE.terracotta, ship: PALETTE.softWhite, barges: PALETTE.softWhite, army: '#7a2f2a' };

/** Journeys on the map at the current time (also read by the smoke test through window.__app). */
export function useVisibleJourneys(): JourneyAt[] {
  const index = use(loadIndex());
  const year = useStore((s) => s.year);
  const stepId = useStore((s) => s.stepId);
  const travel = useStore((s) => s.travel?.time);
  return useMemo(() => {
    const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
    // While the camera travels a journey, time runs with it (src/state/travel.ts).
    const T = travel ?? stepTime(step ?? { year });
    const pos = new Map(index.locations.map((l) => [l.id, l.position]));
    const resolve = (at: string | LatLon) => (typeof at === 'string' ? pos.get(at) : at);
    return index.journeys.map((j) => journeyAt(j, T, resolve)).filter((x): x is JourneyAt => x !== null);
  }, [index, year, stepId, travel]);
}

export function Journeys() {
  const surface = use(loadSurface());
  const visible = useVisibleJourneys();
  const height = (p: LatLon) => surface.groundKm(p) + 0.2;
  const group = useRef<Group>(null);
  useLift(group);
  const colorOf = (vehicle: string) => VEHICLE_COLOR[vehicle] ?? PALETTE.terracotta;
  useEffect(() => {
    setTrails(
      visible
        .filter((v) => v.drawn.length >= 2)
        .map(({ journey, drawn, opacity }) => ({
          points: drawn,
          color: colorOf(journey.vehicle),
          opacity,
          dashed: journey.vehicle === 'ship' || journey.vehicle === 'barges',
        })),
    );
  }, [visible]);
  useEffect(() => () => setTrails([]), []);
  // Down among a diorama's pieces the trail gives way to the standees.
  useFrame(() => {
    const d = liveView.distanceKm;
    TRAIL_UNIFORMS.uTrailFade.value = Math.min(1, Math.max(0, (d - 25) / 15));
    if (group.current) group.current.visible = d > 30;
  });
  return (
    <group name="journeys" ref={group}>
      {visible.map(({ journey, drawn, done }) => {
        if (drawn.length < 2 || done) return null;
        const last = drawn[drawn.length - 1];
        const end = latLonToVec3(last, EARTH_RADIUS + height(last));
        return (
          <group key={journey.id} name={`journey-${journey.id}`}>
            <JourneyToken position={end} color={colorOf(journey.vehicle)} />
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
