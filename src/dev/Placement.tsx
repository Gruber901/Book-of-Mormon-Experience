// Dev placement mode (press P): click the terrain, the sea or a stage tile to read its lat/lon or,
// inside an open stage, its offset in metres from the anchor, with YAML ready to paste into content.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Raycaster, Vector2, type Object3D } from 'three';
import { vec3ToLatLon, worldToOffset } from '../globe/geo';
import { useStore } from '../state/store';
import { openTile } from '../stage/openTile';

const PICKABLE = new Set(['terrain', 'terrain-detail', 'ocean', 'stage-ground']);

/** Inside the canvas: listens for clicks while placement mode is on. */
export function PlacementPicker() {
  const { gl, camera, scene } = useThree();
  const on = useStore((s) => s.placement);
  useEffect(() => {
    if (!on) return;
    const el = gl.domElement;
    let down: [number, number] | null = null;
    const onDown = (e: PointerEvent) => (down = [e.clientX, e.clientY]);
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
      const r = el.getBoundingClientRect();
      const ndc = new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new Raycaster();
      ray.setFromCamera(ndc, camera);
      const targets: Object3D[] = [];
      scene.traverse((o) => {
        if (PICKABLE.has(o.name) && o.visible) targets.push(o);
      });
      const hit = ray.intersectObjects(targets, false)[0];
      if (!hit) return;
      const ll = vec3ToLatLon(hit.point);
      const out: Parameters<ReturnType<typeof useStore.getState>['setPlacementHit']>[0] = { lat: +ll.lat.toFixed(4), lon: +ll.lon.toFixed(4) };
      if (openTile.id) {
        const [x, y] = worldToOffset(openTile.anchor, hit.point, openTile.heightKm);
        if (Math.hypot(x, y) < openTile.radiusKm * 1000 * 1.2) Object.assign(out, { stage: openTile.id, offset: [Math.round(x), Math.round(y)] });
      }
      useStore.getState().setPlacementHit(out);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, [on, gl, camera, scene]);
  return null;
}

/** Outside the canvas: the readout and the YAML to copy. */
export function PlacementPanel() {
  const on = useStore((s) => s.placement);
  const hit = useStore((s) => s.placementHit);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'p' || e.key === 'P') && !(e.target instanceof HTMLInputElement)) useStore.getState().setPlacement(!useStore.getState().placement);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!on) return null;
  const yaml = hit
    ? hit.offset
      ? `offset: [${hit.offset[0]}, ${hit.offset[1]}]   # ${hit.stage}`
      : `position: { lat: ${hit.lat}, lon: ${hit.lon} }`
    : '';
  return (
    <div className="placement" data-testid="placement-panel">
      <strong>Placement mode</strong> (P to close)
      {!hit && <p>Click the ground or a stage tile.</p>}
      {hit && (
        <>
          <p>
            {hit.lat}°, {hit.lon}°{hit.offset && ` · ${hit.offset[0]} m east, ${hit.offset[1]} m north of ${hit.stage}`}
          </p>
          <code>{yaml}</code>
          <button onClick={() => navigator.clipboard?.writeText(yaml)}>Copy YAML</button>
        </>
      )}
    </div>
  );
}
