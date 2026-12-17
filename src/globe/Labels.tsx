// Place and region labels: constant-size sprites drawn with the browser's own serif font (no font file
// is shipped; see docs/decisions.md). They fade in by rank as the camera comes down and hide past the
// horizon. Interpreted New World labels fade out with the coda's morph.
import { use, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, LinearFilter, SRGBColorSpace, Sprite, SpriteMaterial, Vector3 } from 'three';
import { distanceKm, EARTH_RADIUS, latLonToVec3, type LatLon } from './geo';
import { loadSurface } from './surface';
import { openTile } from '../stage/openTile';
import { liveView } from '../camera/CameraRig';
import { WORLD_UNIFORMS } from './materials';
import { loadIndex } from '../data/content';
import { PALETTE } from '../style/palette';

type Label = { id: string; text: string; at: LatLon; rank: 0 | 1 | 2 | 3; interpreted: boolean };

/** Camera distance (km) under which each rank shows: 0 = regions, 1..3 = place label ranks. */
export const LABEL_SHOW_KM = [16000, 2600, 1100, 420] as const;
const FONT_PX = [17, 17, 15, 13] as const;

function labelSprite(text: string, rank: number): Sprite {
  const px = FONT_PX[rank] * 2; // drawn at 2× for crisp text
  const font = `${rank === 0 ? '600' : rank === 1 ? '700' : '600'} ${px}px Georgia, 'Palatino Linotype', 'Book Antiqua', serif`;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  ctx.font = font;
  const label = rank === 0 ? text.toUpperCase().split('').join('\u200A') : text;
  const w = Math.ceil(ctx.measureText(label).width + px * 0.8), h = Math.ceil(px * 1.6);
  c.width = w;
  c.height = h;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = px * 0.18;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.strokeText(label, w / 2, h / 2);
  ctx.fillStyle = rank === 0 ? '#6b5236' : PALETTE.ink;
  if (rank === 0) ctx.globalAlpha = 0.85;
  ctx.fillText(label, w / 2, h / 2);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  const m = new SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false });
  const s = new Sprite(m);
  s.renderOrder = 10;
  s.userData.aspect = w / h;
  s.userData.h = h / 2;
  return s;
}

export function Labels() {
  const surface = use(loadSurface());
  const index = use(loadIndex());
  const { size } = useThree();
  const labels = useMemo<Label[]>(
    () => [
      ...index.regions.map((r) => ({ id: `region-${r.id}`, text: r.name, at: r.center, rank: 0 as const, interpreted: r.world === 'new' })),
      ...index.locations.map((l) => ({ id: l.id, text: l.name, at: l.position, rank: l.labelRank as 1 | 2 | 3, interpreted: !!l.interpreted })),
    ],
    [index],
  );
  const sprites = useMemo(
    () =>
      labels.map((l) => {
        const s = labelSprite(l.text, l.rank);
        const h = surface.groundKm(l.at);
        s.position.copy(latLonToVec3(l.at, EARTH_RADIUS + h + 0.2));
        s.center.set(0.5, l.rank === 0 ? 0.5 : -0.15); // places sit just above their point
        s.userData.label = l;
        return s;
      }),
    [labels, surface],
  );
  const toCam = useMemo(() => new Vector3(), []);
  const normal = useMemo(() => new Vector3(), []);
  const ndc = useMemo(() => new Vector3(), []);
  // Labels in priority order (regions, then rank 1..3) for decluttering.
  const byPriority = useMemo(() => [...sprites].sort((a, b) => (a.userData.label as Label).rank - (b.userData.label as Label).rank), [sprites]);

  useFrame(({ camera }) => {
    const camDist = camera.position.length() - EARTH_RADIUS;
    const morph = WORLD_UNIFORMS.uMorph.value;
    const p11 = camera.projectionMatrix.elements[5];
    for (const s of sprites) {
      const l = s.userData.label as Label;
      const limit = LABEL_SHOW_KM[l.rank];
      // Fade over the last 40% before the limit; regions also fade out when very close.
      let a = Math.min(1, Math.max(0, (limit - camDist) / (limit * 0.4)));
      // Region names give way to place names as the camera comes down.
      if (l.rank === 0) a *= Math.min(1, Math.max(0, (camDist - 1600) / 900));
      if (l.interpreted) a *= 1 - morph;
      // Inside a diorama the stage's own tags take over.
      a *= Math.min(1, Math.max(0, (camDist - 2) / 3));
      if (openTile.id && liveView.distanceKm < openTile.radiusKm * 8 && distanceKm(l.at, openTile.anchor) < openTile.radiusKm * 2.5) a = 0;
      // Hide past the horizon.
      normal.copy(s.position).normalize();
      toCam.copy(camera.position).sub(s.position).normalize();
      const facing = normal.dot(toCam);
      a *= Math.min(1, Math.max(0, facing * 6));
      s.visible = a > 0.02;
      if (!s.visible) continue;
      (s.material as SpriteMaterial).opacity = a;
      // Constant pixel size: with sizeAttenuation off, a scale of 2 / P[1][1] fills the viewport height.
      const hFrac = ((s.userData.h as number) / size.height) * (2 / p11);
      s.scale.set(hFrac * (s.userData.aspect as number), hFrac, 1);
    }
    // Declutter: a label that would overlap a more important one on screen stays hidden.
    const placed: [number, number, number, number][] = [];
    for (const s of byPriority) {
      if (!s.visible) continue;
      ndc.copy(s.position).project(camera);
      const hpx = s.userData.h as number, wpx = hpx * (s.userData.aspect as number);
      const x = ((ndc.x + 1) / 2) * size.width, y = ((1 - ndc.y) / 2) * size.height;
      const lift = (s.userData.label as Label).rank === 0 ? 0 : hpx * 0.65; // places sit above their point
      const r: [number, number, number, number] = [x - wpx / 2, y - lift - hpx / 2, x + wpx / 2, y - lift + hpx / 2];
      if (placed.some((p) => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1])) s.visible = false;
      else placed.push(r);
    }
  });

  return (
    <group name="labels">
      {sprites.map((s) => (
        <primitive key={(s.userData.label as Label).id} object={s} />
      ))}
    </group>
  );
}
