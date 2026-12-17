// Opens the diorama of the stage the camera has come down to (plan §5: the stage tier, < ~150 km and
// inside the stage's time range), loads its bundle and fades it in. One stage is open at a time.
import { Suspense, use, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { loadIndex, loadStage } from '../data/content';
import { distanceKm } from '../globe/geo';
import { terrainHeightKm } from '../globe/terrain';
import { loadWorld } from '../globe/worldData';
import { liveView } from '../camera/CameraRig';
import { TIER_KM } from '../camera/view';
import { stageStateAt } from '../state/timeline';
import { useStore } from '../state/store';
import { Diorama } from './Diorama';
import { openTile } from './openTile';

/** How far (km) from a stage the camera's focus may be for it to open, and to stay open. */
const OPEN_KM = 25;
const CLOSE_KM = 40;

function OpenStage({ id }: { id: string }) {
  const bundle = use(loadStage(id));
  const world = use(loadWorld());
  // The tile's top sits a little above the highest terrain sample over its footprint.
  const h = useMemo(() => {
    const a = bundle.stage.anchor;
    const r = bundle.stage.radius / 1000 / 111.2;
    let max = -Infinity;
    for (const [dy, dx] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) max = Math.max(max, terrainHeightKm({ lat: a.lat + dy, lon: a.lon + dx }, world.globe, world.detail));
    return Math.max(0, max) + 0.04;
  }, [bundle, world]);
  useEffect(() => {
    Object.assign(openTile, { id, anchor: bundle.stage.anchor, heightKm: h, radiusKm: bundle.stage.radius / 1000 });
    return () => {
      openTile.id = null;
    };
  }, [id, bundle, h]);
  return <Diorama bundle={bundle} anchorHeightKm={h} />;
}

export function StageLoader() {
  const index = use(loadIndex());
  const openStage = useStore((s) => s.openStage);
  const timer = useRef(0);

  useFrame((_, dt) => {
    timer.current += dt;
    if (timer.current < 0.25) return;
    timer.current = 0;
    const { year, openStage: open, setOpenStage } = useStore.getState();
    const near = (id: string, km: number) => {
      const s = index.stages.find((x) => x.id === id);
      return !!s && distanceKm(liveView.focus, s.anchor) < km && !!stageStateAt(s, year);
    };
    if (open && liveView.distanceKm < TIER_KM.stage * 1.3 && near(open, CLOSE_KM)) return;
    let best: string | null = null;
    if (liveView.distanceKm < TIER_KM.stage) {
      let bestD = OPEN_KM;
      for (const s of index.stages) {
        const d = distanceKm(liveView.focus, s.anchor);
        if (d < bestD && stageStateAt(s, year)) {
          bestD = d;
          best = s.id;
        }
      }
    }
    if (best !== open) setOpenStage(best);
  });

  if (!openStage) return null;
  return (
    <Suspense fallback={null}>
      <OpenStage key={openStage} id={openStage} />
    </Suspense>
  );
}
