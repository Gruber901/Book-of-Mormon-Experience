// The mini map (milestone 4b): the story's region in a corner (src/ui/miniMaps.ts), with its journey trails
// and a dot on the current step's place, so the viewer keeps their bearings inside a diorama or a vision. The pictures are public/world/minimap-old.png
// and minimap-new.png (tools/build-world-map.ts). A click flies out to the region over the place.
import { use, useRef } from 'react';
import { loadIndex, type ContentIndex } from '../data/content';
import type { LatLon } from '../globe/geo';
import { beatStage } from '../state/actions';
import { leavePortal, portalOf } from '../state/portal';
import { useStore } from '../state/store';
import { drag, useSaved } from './Resizers';
import { aspectOf, MINI_MAPS, type MiniMapId } from './miniMaps';
import { useVisibleJourneys, VEHICLE_COLOR } from '../world/Journeys';
import { PALETTE } from '../style/palette';

/** Where a point sits on a map, in percent, or undefined off its edges. */
const spot = (b: (typeof MINI_MAPS)[MiniMapId], p: LatLon) => {
  const x = ((p.lon - b.lon0) / (b.lon1 - b.lon0)) * 100, y = ((b.lat1 - p.lat) / (b.lat1 - b.lat0)) * 100;
  return x >= 0 && x <= 100 && y >= 0 && y <= 100 ? { x, y } : undefined;
};

/** The current step's place and its name: inside a vision, where the dreamer is; at sea, off both maps, where the voyage ends. */
export function placeNow(index: ContentIndex, stepId: string | null, beat: number, portal: string | null): { at: LatLon; name: string } | undefined {
  const p = portalOf(index, portal);
  const step = index.steps.find((s) => s.id === (p?.frameMoment ?? stepId));
  if (!step) return undefined;
  let locId: string | undefined;
  if (step.kind === 'moment') {
    const b = p ? Math.max(0, step.beats.findIndex((x) => x.id === p.enterAfter)) : beat;
    const stageId = beatStage(step, b);
    locId = index.stages.find((s) => s.id === stageId)?.location;
    const here = index.locations.find((l) => l.id === locId)?.position;
    const onMap = here && Object.values(MINI_MAPS).some((m) => spot(m, here));
    const j = !onMap && step.journey ? index.journeys.find((x) => x.id === step.journey) : undefined;
    const end = j?.waypoints[j.waypoints.length - 1].at;
    if (typeof end === 'string') locId = end;
  } else locId = step.location;
  const loc = index.locations.find((l) => l.id === locId);
  return loc && { at: loc.position, name: p ? `${loc.name} — in vision` : loc.name };
}

export function MiniMap() {
  const index = use(loadIndex());
  const stepId = useStore((s) => s.stepId), beat = useStore((s) => s.beat), portal = useStore((s) => s.portal);
  const [on, setOn] = useSaved('ui.miniMap', true);
  /** The map's longer side, in px. */
  const [size, setSize] = useSaved('ui.miniMapW', 240);
  const place = placeNow(index, stepId, beat, portal);
  // The New World map once the story is there; a step with no place keeps the last map.
  const last = useRef<MiniMapId>('old');
  if (place) last.current = place.at.lon < -30 ? 'new' : 'old';
  const id = last.current, b = MINI_MAPS[id], a = aspectOf(b);
  const dot = place && spot(b, place.at);
  const trails = useVisibleJourneys().filter((v) => v.drawn.length >= 2);

  const flyOut = async () => {
    if (!place) return;
    if (portal) await leavePortal(index);
    useStore.getState().flyTo({ at: place.at, distanceKm: 1200, tilt: 25, heading: 0 });
  };

  return (
    <>
      <button className="quality map" aria-pressed={on} onClick={() => setOn(!on)} title="Show or hide the map">
        {on ? 'Hide map' : 'Show map'}
      </button>
      {on && (
        <div className="minimap" data-testid="minimap-card" data-map={id} style={{ width: a >= 1 ? size : size * a, aspectRatio: a }} onClick={flyOut} title={place ? `Fly out over ${place.name}` : undefined}>
          <img src={`/world/minimap-${id}.png`} alt={id === 'new' ? 'Map of the promised land' : 'Map of the lands of the east'} draggable={false} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            {trails.map((t) => (
              <polyline
                key={t.journey.id}
                points={t.drawn.map((p) => `${((p.lon - b.lon0) / (b.lon1 - b.lon0)) * 100},${((b.lat1 - p.lat) / (b.lat1 - b.lat0)) * 100}`).join(' ')}
                stroke={VEHICLE_COLOR[t.journey.vehicle] ?? PALETTE.terracotta}
                strokeOpacity={t.opacity}
              />
            ))}
          </svg>
          {dot && (
            <div className="minimap-dot" data-testid="minimap-dot" style={{ left: `${dot.x}%`, top: `${dot.y}%` }}>
              <span>{place.name}</span>
            </div>
          )}
          <div
            className="minimap-resize"
            title="Drag to resize the map"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => (e.stopPropagation(), drag(e, (x) => setSize(Math.round(Math.min(Math.max((window.innerWidth - x - 12) / Math.min(1, a), 140), 480)))))}
          />
        </div>
      )}
    </>
  );
}
