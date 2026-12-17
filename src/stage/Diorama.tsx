// A stage's diorama, standing on its level pad in the terrain (src/globe/surface.ts), with the stage's base
// elements and the current (or most recent) moment's elements on it. It is drawn STAGE_SCALE times larger
// than life so a city reads as a place on the map. Everything inside uses the stage's local frame
// (x east, y up, z south, metres; src/globe/geo.ts stageMatrix), so elements need no globe math.
import { use, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { DirectionalLight, Group, HemisphereLight, Matrix4, Object3D } from 'three';
import { loadIndex, type ContentIndex, type StageBundle } from '../data/content';
import type { ElementT } from '../data/schema';
import { isKitPiece } from '../data/kit-pieces';
import { STAGE_SCALE, stageMatrix } from '../globe/geo';
import { openTile } from './openTile';
import { stageStateAt } from '../state/timeline';
import { useStore } from '../state/store';
import { liveView } from '../camera/CameraRig';
import { buildKit, KIT_MATERIAL, toon, PIECE_SCALE } from './kit';
import { KIT_UNIFORMS } from './kitMaterial';
import { Builder, PAT } from './builder';
import { noise3 } from '../globe/noise';
import { Cutout, Tag, tagSprite, FIGURE_M } from './Cutout';
import { PALETTE, PEOPLE_COLORS } from '../style/palette';
import { formatRef } from '../data/refs';

/** Scene objects by element id, for placement mode and tests (window.__app.elementScreen). */
export const elementObjects = new Map<string, Object3D>();

/** Packed earth inside a settlement, by its appearance. */
const GROUND_COLOR: Record<string, string> = {
  city: '#dcc796',
  fortified: '#d6c08c',
  temple: '#dcc796',
  village: '#d8c48e',
  rebuilt: '#dcc796',
  camp: '#d9c995',
  tents: '#d9c995',
  ruins: '#b9aa86',
  burned: '#8f7f6a',
};

/** Which moment's elements the stage shows: the current step if it plays here, else the most recent one. */
export function activeMoment(index: ContentIndex, bundle: StageBundle, stepId: string | null, year: number): string | undefined {
  if (stepId && bundle.moments[stepId]) return stepId;
  const here = index.steps.filter((s) => s.kind === 'moment' && bundle.moments[s.id] && s.year <= year);
  return here[here.length - 1]?.id;
}

function visible(el: ElementT, year: number, appearance: string | undefined) {
  if (el.range && (year < el.range.from || year > el.range.to)) return false;
  if (el.states && (!appearance || !el.states.includes(appearance as never))) return false;
  return true;
}

/** Pops an element up from the tile (style: a pop-up book), staggered by its order. */
function PopUp({ delay, children }: { delay: number; children: ReactNode }) {
  const g = useRef<Group>(null);
  const t = useRef(-delay);
  useFrame((_, dt) => {
    if (!g.current) return;
    // Wait until the camera is close enough to see it.
    if (liveView.distanceKm > Math.max(12, openTile.radiusKm * 4) && t.current <= -delay) return;
    t.current = Math.min(1, t.current + dt * 2.2);
    const x = Math.max(0, t.current);
    const back = 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); // ease-out-back
    g.current.scale.set(1, Math.max(0.001, back), 1);
  });
  return (
    <group ref={g} scale={[1, 0.001, 1]}>
      {children}
    </group>
  );
}

function ElementView({ el, index }: { el: ElementT; index: ContentIndex }) {
  const select = useStore((s) => s.select);
  const onHotspot = el.hotspot
    ? (e: { stopPropagation(): void; delta: number }) => {
        if (e.delta > 4) return;
        e.stopPropagation();
        select({ kind: 'hotspot', id: el.id, title: el.hotspot!.title, text: el.hotspot!.text, refs: el.hotspot!.refs });
      }
    : undefined;

  let body: ReactNode = null;
  switch (el.type) {
    case 'kit':
      // Only kit pieces with hotspots come here; the rest are merged into the stage's one kit mesh.
      body = isKitPiece(el.piece) ? <KitPiece el={el} /> : null;
      break;
    case 'cutout': {
      const c = index.characters.find((x) => x.id === el.character);
      const teaching = index.teachings.find((t) => t.speakers.includes(el.character) && t.moment === useStore.getState().stepId);
      const banner = el.banner ?? (teaching ? `${teaching.title} · ${formatRef(teaching.refs[0])}` : undefined);
      body = (
        <Cutout
          character={c ?? { id: el.character, name: el.character, group: 'other', roles: [] }}
          banner={banner}
          onBannerClick={teaching ? () => select({ kind: 'teaching', id: teaching.id, title: teaching.title, text: teaching.summary, refs: teaching.keyVerses.length ? teaching.keyVerses : teaching.refs }) : undefined}
        />
      );
      break;
    }
    case 'object': {
      const o = index.objects.find((x) => x.id === el.object);
      body = <ObjectStandee name={o?.name ?? el.object} kind={o?.kind ?? 'artifact'} />;
      break;
    }
    case 'crowd':
      body = <Crowd count={el.count} spread={el.spread} color={PEOPLE_COLORS[el.people] ?? PEOPLE_COLORS.other} label={el.label} />;
      break;
    case 'caption':
      body = <Caption text={el.text} />;
      break;
    case 'portal': {
      const p = index.portals.find((x) => x.id === el.portal);
      body = <PortalFrame title={p?.title ?? el.portal} />;
      break;
    }
  }
  return (
    <group
      name={`element-${el.id}`}
      position={[el.offset[0], 0, -el.offset[1]]}
      rotation={[0, (-el.rotation * Math.PI) / 180, 0]}
      scale={el.scale}
      ref={(g) => {
        if (g) elementObjects.set(el.id, g);
        else elementObjects.delete(el.id);
      }}
      onClick={onHotspot}
      onPointerOver={el.hotspot ? () => (document.body.style.cursor = 'pointer') : undefined}
      onPointerOut={el.hotspot ? () => (document.body.style.cursor = '') : undefined}
    >
      {body}
    </group>
  );
}

function ObjectStandee({ name, kind }: { name: string; kind: string }) {
  const color = kind === 'plates' || kind === 'liahona' ? PALETTE.warmGold : kind === 'sword' ? '#c9ccd1' : PALETTE.ochre;
  const s = PIECE_SCALE;
  const label = useMemo(() => {
    const t = tagSprite(name, { px: 11 });
    t.center.set(0.5, 1);
    return t;
  }, [name]);
  return (
    <group>
      <mesh position={[0, 0.4 * s, 0]} material={toon(color, kind === 'liahona' ? '#8a6a20' : undefined)}>
        {kind === 'liahona' ? <sphereGeometry args={[0.4 * s, 10, 8]} /> : kind === 'sword' ? <boxGeometry args={[0.08 * s, 0.9 * s, 0.02 * s]} /> : <boxGeometry args={[0.5 * s, 0.6 * s, 0.12 * s]} />}
      </mesh>
      <Tag sprite={label} position={[0, -0.5, 0]} />
    </group>
  );
}

function Crowd({ count, spread, color, label }: { count: number; spread: number; color: string; label?: string }) {
  // Placeholder pawns on a golden-angle spiral; instancing comes with the painted crowd cutouts.
  const pawns = useMemo(
    () =>
      Array.from({ length: Math.min(count, 120) }, (_, i) => {
        const r = spread * Math.sqrt((i + 0.5) / count);
        const a = i * 2.39996;
        return [Math.cos(a) * r, Math.sin(a) * r] as const;
      }),
    [count, spread],
  );
  const h = FIGURE_M * PIECE_SCALE * 0.7;
  const tag = useMemo(() => (label ? tagSprite(label, { px: 11 }) : null), [label]);
  return (
    <group>
      {pawns.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h * 0.35, 0]} material={toon(color)}>
            <coneGeometry args={[h * 0.18, h * 0.7, 6]} />
          </mesh>
          <mesh position={[0, h * 0.8, 0]} material={toon(color)}>
            <sphereGeometry args={[h * 0.12, 6, 5]} />
          </mesh>
        </group>
      ))}
      {tag && <Tag sprite={tag} position={[0, h * 1.6, 0]} />}
    </group>
  );
}

function Caption({ text }: { text: string }) {
  const tag = useMemo(() => tagSprite(text, { px: 12, maxWidth: 260 }), [text]);
  return <Tag sprite={tag} position={[0, 30, 0]} />;
}

function PortalFrame({ title }: { title: string }) {
  const tag = useMemo(() => tagSprite(title, { px: 12, bold: true, banner: true }), [title]);
  const r = 4 * PIECE_SCALE;
  return (
    <group>
      <mesh position={[0, r, 0]} material={toon(PALETTE.warmGold, '#a8822a')}>
        <torusGeometry args={[r, r * 0.08, 8, 32]} />
      </mesh>
      <Tag sprite={tag} position={[0, r * 2 + 2, 0]} />
    </group>
  );
}

function KitPiece({ el }: { el: Extract<ElementT, { type: 'kit' }> }) {
  const geometry = useMemo(() => buildKit([{ el, delay: 0 }], true), [el]);
  return <mesh geometry={geometry} material={KIT_MATERIAL} name="kit-piece" />;
}

/** Kit pieces that never sit on the settled ground. */
const WILD = new Set(['tree', 'palm', 'rock', 'cave', 'earthwork', 'ship', 'barge', 'pillar-of-fire']);

/**
 * The settled ground: a hand-cut patch of packed earth around the stage's buildings, with a ragged edge,
 * painted with the kit's earth pattern so it reads as part of the board.
 */
function addGround(b: Builder, elements: ElementT[], color: string, seed: number) {
  const pts = elements.filter((e) => e.type === 'kit' && !WILD.has(e.piece)).map((e) => e.offset);
  if (!pts.length) return;
  const pad = 40;
  const x0 = Math.min(...pts.map((p) => p[0])) - pad, x1 = Math.max(...pts.map((p) => p[0])) + pad;
  const n0 = Math.min(...pts.map((p) => p[1])) - pad, n1 = Math.max(...pts.map((p) => p[1])) + pad;
  const cx = (x0 + x1) / 2, cn = (n0 + n1) / 2, rx = (x1 - x0) / 2, rn = (n1 - n0) / 2;
  // A rounded rectangle (superellipse) with a wobbled edge.
  const N = 96;
  const rim: [number, number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const c = Math.cos(a), sn = Math.sin(a);
    const k = 1 + 0.07 * noise3(c * 2.5 + seed, sn * 2.5, seed * 0.31);
    rim.push([cx + Math.sign(c) * Math.pow(Math.abs(c), 0.45) * rx * k, 0.6, -(cn + Math.sign(sn) * Math.pow(Math.abs(sn), 0.45) * rn * k)]);
  }
  const center: [number, number, number] = [cx, 0.6, -cn];
  for (let i = 0; i < N; i++) {
    const p = [center, rim[(i + 1) % N], rim[i]];
    b.poly(p, color, PAT.earth, p.map((q) => [q[0] * 0.25, q[2] * 0.25] as [number, number]));
  }
}

export function Diorama({ bundle, anchorHeightKm }: { bundle: StageBundle; anchorHeightKm: number }) {
  const index = use(loadIndex());
  const year = useStore((s) => s.year);
  const stepId = useStore((s) => s.stepId);
  const { stage } = bundle;
  const appearance = stageStateAt(stage, year)?.appearance;
  const momentId = activeMoment(index, bundle, stepId, year);
  const elements = [...stage.elements, ...(momentId ? bundle.moments[momentId] : [])].filter((el) => visible(el, year, appearance));

  const matrix = useMemo(() => stageMatrix(stage.anchor, anchorHeightKm, new Matrix4(), STAGE_SCALE), [stage, anchorHeightKm]);
  const groundColor = appearance ? GROUND_COLOR[appearance] : undefined;
  // Every kit piece without a hotspot, and the settled ground, in one mesh.
  const merged = useMemo(() => {
    const b = new Builder();
    // The ground is there from the start (no pop-up), so the land never shows through it.
    b.delay = -100;
    if (groundColor) addGround(b, elements, groundColor, stage.id.length);
    const ground = b.geometry();
    const kit = elements
      .map((el, i) => ({ el, i }))
      .filter((x): x is { el: Extract<ElementT, { type: 'kit' }>; i: number } => x.el.type === 'kit' && !x.el.hotspot)
      .map(({ el, i }) => ({ el, delay: 0.025 * i }));
    return { ground, kit: buildKit(kit) };
  }, [elements.map((e) => e.id).join(','), groundColor]); // eslint-disable-line react-hooks/exhaustive-deps
  // The pop-up clock: starts once the camera has come close enough to see the stage.
  useEffect(() => {
    KIT_UNIFORMS.uPop.value = 0;
  }, [stage.id]);
  useFrame((_, dt) => {
    // Lamplit windows at night (1 Ne 4:5: "it was by night").
    const l = useStore.getState().lighting;
    const night = l === 'night' || l === 'night-light' ? 1 : 0;
    KIT_UNIFORMS.uNight.value += (night - KIT_UNIFORMS.uNight.value) * Math.min(1, dt * 2);
    if (KIT_UNIFORMS.uPop.value > 0 || liveView.distanceKm < Math.max(12, openTile.radiusKm * 4)) KIT_UNIFORMS.uPop.value += dt;
  });
  const light = useMemo(() => {
    const l = new DirectionalLight('#fff1d6', 2.4);
    l.position.set(-300, 600, 250);
    return l;
  }, []);
  const sky = useMemo(() => new HemisphereLight('#cfe3f0', '#8a7a5a', 1.3), []);
  const r = stage.radius;

  return (
    <group name={`diorama-${stage.id}`} matrixAutoUpdate={false} matrix={matrix} matrixWorldNeedsUpdate>
      <primitive object={light} />
      <primitive object={light.target} />
      <primitive object={sky} />
      {/* Invisible, for placement clicks across the whole stage. */}
      <mesh name="stage-ground" rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <circleGeometry args={[r, 32]} />
      </mesh>
      <mesh geometry={merged.ground} material={KIT_MATERIAL} name="stage-ground-patch" />
      <mesh geometry={merged.kit} material={KIT_MATERIAL} name="stage-kit" />
      {elements.map((el, i) =>
        el.type === 'kit' ? (
          el.hotspot ? <ElementView key={`${momentId}:${el.id}`} el={el} index={index} /> : null
        ) : (
          <PopUp key={`${momentId}:${el.id}`} delay={0.025 * i}>
            <ElementView el={el} index={index} />
          </PopUp>
        ),
      )}
    </group>
  );
}
