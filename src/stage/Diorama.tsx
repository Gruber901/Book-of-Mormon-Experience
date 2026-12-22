// A stage's diorama, standing on its level pad in the terrain (src/globe/surface.ts), with the stage's base
// elements and the current (or most recent) moment's elements on it. It is drawn STAGE_SCALE times larger
// than life so a city reads as a place on the map. Everything inside uses the stage's local frame
// (x east, y up, z south, metres; src/globe/geo.ts stageMatrix), so elements need no globe math.
import { use, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { DirectionalLight, Group, HemisphereLight, Matrix4, Object3D, Vector3 } from 'three';
import { loadIndex, type ContentIndex, type StageBundle } from '../data/content';
import type { ElementT, LookT } from '../data/schema';
import { poseDef, type PoseDef } from '../data/poses';
import { figureArt, objectArt, useArtManifest } from './art';
import { isKitPiece } from '../data/kit-pieces';
import { STAGE_SCALE, stageMatrix } from '../globe/geo';
import { openTile } from './openTile';
import { stageStateAt } from '../state/timeline';
import { useStore } from '../state/store';
import { liveView } from '../camera/CameraRig';
import { buildKit, KIT_MATERIAL, toon, PIECE_SCALE } from './kit';
import { KIT_UNIFORMS, POP_S } from './kitMaterial';
import { Builder, PAT } from './builder';
import { noise3 } from '../globe/noise';
import { Cutout, PaintedFlat, Tag, tagSprite, useNameOnHover, FIGURE_M } from './Cutout';
import { PALETTE, PEOPLE_COLORS } from '../style/palette';
import { VisionCloud } from './VisionCloud';
import { formatRef } from '../data/refs';
import { enterPortal, portalClouds } from '../state/portal';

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

/** What a stage shows: a moment's elements and, if it has beats, one beat's (null: none of its beats). */
export type ActiveScene = { momentId?: string; beat: number | null };

/**
 * Which moment and beat the stage shows: the current step and beat if they play here; otherwise the most
 * recent moment that played here, at its last beat on this stage (the tents still hold the plates after
 * N3 moves on).
 */
export function activeScene(index: ContentIndex, bundle: StageBundle, stepId: string | null, beat: number, year: number): ActiveScene {
  const lastHere = (beats: (unknown[] | null)[]) => {
    for (let i = beats.length - 1; i >= 0; i--) if (beats[i]) return i;
    return null;
  };
  const cur = stepId ? bundle.moments[stepId] : undefined;
  if (cur) {
    if (!cur.beats.length) return { momentId: stepId!, beat: null };
    if (cur.beats[beat]) return { momentId: stepId!, beat };
    // The current beat plays on another stage: before it reaches here, show the moment's own scene.
    if (cur.elements.length) return { momentId: stepId!, beat: null };
  }
  const here = index.steps.filter((s) => s.kind === 'moment' && s.id !== stepId && bundle.moments[s.id] && s.year <= year);
  const last = here[here.length - 1]?.id;
  return last ? { momentId: last, beat: lastHere(bundle.moments[last].beats) } : { beat: null };
}

function visible(el: ElementT, year: number, appearance: string | undefined) {
  if (el.range && (year < el.range.from || year > el.range.to)) return false;
  if (el.states && (!appearance || !el.states.includes(appearance as never))) return false;
  return true;
}

/** Seconds between items appearing, and the longest a scene's items take to start. */
const GAP_S = 0.25;
const SCENE_S = 3;
/** The order a scene appears in: the setting, then objects, then figures; captions at once (-1). */
const RANK: Record<ElementT['type'], number> = { caption: -1, kit: 0, scenery: 0, portal: 0, object: 1, cutout: 2, crowd: 2 };
/** When everything scheduled on the open stage has finished appearing, on the pop-up clock; the last schedule. */
let revealEnd = 0;
let last: { key: string; at: Map<string, number> } | null = null;
/** True once the open stage's scene has started and its last item has (nearly) finished appearing. */
export const revealDone = () => KIT_UNIFORMS.uPop.value > 0 && KIT_UNIFORMS.uPop.value >= revealEnd - SCENE_S + 1.5;

/**
 * Each element's start on the stage's pop-up clock (KIT_UNIFORMS.uPop). Elements already showing stay
 * (-100). New ones appear one by one from now, setting first; whatever was still on its way finishes at
 * once, so pressing Next never leaves the last scene half built.
 */
function schedule(elements: ElementT[], shown: Set<string>, key: string) {
  // Once per scene (React may run this twice), or the second run would skip past the first's.
  if (last?.key === key) return last.at;
  const u = KIT_UNIFORMS.uPop;
  if (u.value > 0) u.value = Math.max(u.value, revealEnd);
  const fresh = elements.filter((e) => !shown.has(e.id) && RANK[e.type] >= 0).sort((a, b) => RANK[a.type] - RANK[b.type]);
  const gap = Math.min(GAP_S, SCENE_S / Math.max(1, fresh.length));
  const at = new Map(elements.map((e) => [e.id, -100]));
  fresh.forEach((e, i) => at.set(e.id, u.value + i * gap));
  // Generous (a built piece takes up to SCENE_S): finishing early only skips ahead on the clock.
  revealEnd = Math.max(revealEnd, u.value + fresh.length * gap + SCENE_S);
  last = { key, at };
  return at;
}

/** Pops an element up from the tile (style: a pop-up book) at `at` on the stage's pop-up clock. */
function PopUp({ at, children }: { at: number; children: ReactNode }) {
  const g = useRef<Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const x = Math.min(1, Math.max(0, (KIT_UNIFORMS.uPop.value - at) / POP_S));
    const back = 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); // ease-out-back
    g.current.scale.set(1, Math.max(0.001, back), 1);
    g.current.visible = x > 0; // flat parts (shadows, mats) would show before the rest
  });
  return (
    <group ref={g} scale={[1, 0.001, 1]} visible={false}>
      {children}
    </group>
  );
}

/**
 * Which side of the screen the element a figure `faces` is on, kept up as the camera moves, so its painting
 * turns toward it from any angle (docs/vision.md: figures look at who they act with). A small dead zone keeps
 * a target straight ahead from flickering the figure back and forth.
 */
function useTargetSide(faces: string | undefined, self: RefObject<Group | null>) {
  const [side, setSide] = useState<'left' | 'right'>();
  const a = useMemo(() => new Vector3(), []);
  const b = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const t = faces ? elementObjects.get(faces) : undefined;
    if (!t || !self.current) return;
    const d = t.getWorldPosition(b).project(camera).x - self.current.getWorldPosition(a).project(camera).x;
    if (Math.abs(d) > 0.01 && (d > 0 ? 'right' : 'left') !== side) setSide(d > 0 ? 'right' : 'left');
  });
  return side;
}

/** Mirrored or not: toward the target when both its side and the painting's own facing are known, else `flip`. */
const turned = (side: 'left' | 'right' | undefined, looks: 'left' | 'right' | undefined, flip: boolean) =>
  side && looks ? (side === 'right') !== (looks === 'right') : flip;

function ElementView({ el, index, at }: { el: ElementT; index: ContentIndex; at?: number }) {
  const select = useStore((s) => s.select);
  const art = useArtManifest();
  // Between beats a figure walks to its new place instead of jumping.
  const g = useRef<Group>(null);
  const side = useTargetSide(el.type === 'cutout' || el.type === 'crowd' ? el.faces : undefined, g);
  // Which way the figure looks on screen, for the layout test (undefined: not a painted figure).
  let looksRight: boolean | undefined;
  const target = useRef(new Vector3());
  target.current.set(el.offset[0], el.up, -el.offset[1]);
  const placed = useRef(false);
  useFrame((_, dt) => {
    if (!g.current) return;
    const rot = (-el.rotation * Math.PI) / 180;
    if (!placed.current) {
      g.current.position.copy(target.current);
      g.current.rotation.y = rot;
      placed.current = true;
      return;
    }
    // Eases in. Inside a vision world it is also no faster than 150 m/s, so a long walk (Lehi to the tree) reads as travel.
    const dist = g.current.position.distanceTo(target.current);
    const k = Math.min(1, dt * 2.5);
    g.current.position.lerp(target.current, useStore.getState().portal && dist * k > 150 * dt ? (150 * dt) / dist : k);
    g.current.rotation.y += (rot - g.current.rotation.y) * Math.min(1, dt * 4);
  });
  const onHotspot = el.type === 'portal'
    ? (e: { stopPropagation(): void; delta: number }) => {
        if (e.delta > 4) return;
        e.stopPropagation();
        enterPortal(index, el.portal);
      }
    : el.hotspot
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
      body = isKitPiece(el.piece) ? <KitPiece el={el} at={at} /> : null;
      break;
    case 'cutout': {
      const c = index.characters.find((x) => x.id === el.character);
      // A teaching's banner shows over its speaker in the moment's first beat only, so it doesn't follow the
      // speaker through every scene (and never inside a vision, which has no teachings of its own).
      const { stepId, beat, portal } = useStore.getState();
      const teaching = beat === 0 && !portal ? index.teachings.find((t) => t.speakers.includes(el.character) && t.moment === stepId) : undefined;
      const banner = el.banner ?? (teaching ? `${teaching.title} · ${formatRef(teaching.refs[0])}` : undefined);
      const pose = poseDef(el.pose);
      const img = figureArt(art, el.character, el.pose);
      const flip = turned(side, img?.looks, el.flip);
      if (img?.looks) looksRight = (img.looks === 'right') !== flip;
      body = (
        <Cutout
          character={c ?? { id: el.character, name: el.character, group: 'other', roles: [] }}
          look={poseLook(index, c?.look, pose, el.holds)}
          art={img}
          lying={pose?.lying}
          banner={banner}
          flip={flip}
          onBannerClick={teaching ? () => select({ kind: 'teaching', id: teaching.id, title: teaching.title, text: teaching.summary, refs: teaching.keyVerses.length ? teaching.keyVerses : teaching.refs }) : undefined}
        />
      );
      break;
    }
    case 'object': {
      const o = index.objects.find((x) => x.id === el.object);
      const img = objectArt(art, el.object, el.variant);
      body = img ? <PaintedFlat art={img} width={OBJECT_M} billboard base flip={el.flip} /> : <ObjectStandee name={o?.name ?? el.object} kind={o?.kind ?? 'artifact'} />;
      break;
    }
    case 'scenery': {
      const img = art.scenery[el.art];
      const piece = isKitPiece(el.art) ? el.art : el.art.split('-')[0];
      // The rest of the name is the piece's variant (`beast-ox` stands in as a `beast` ox).
      const variant = isKitPiece(el.art) ? undefined : el.art.split('-').slice(1).join('-');
      body = img ? (
        // `width` is the painting's own size; `scale` only enlarges the kit piece shown until it arrives.
        <PaintedFlat art={img} width={el.width / el.scale} billboard={el.lie ? false : 0.6} base={false} lie={el.lie} flip={el.flip} />
      ) : !el.lie && isKitPiece(piece) ? (
        <KitPiece el={{ id: el.id, type: 'kit', piece, variant, offset: el.offset, up: el.up, rotation: el.rotation, scale: el.scale, flip: false }} />
      ) : null;
      break;
    }
    case 'crowd':
      body =
        el.count <= STANDEE_CROWD && (el.pose || el.art) ? (
          <StandeeCrowd el={el} side={side} />
        ) : (
          <Crowd count={el.count} spread={el.spread} color={PEOPLE_COLORS[el.people] ?? PEOPLE_COLORS.other} label={el.label} />
        );
      break;
    case 'caption':
      body = <Caption text={el.text} />;
      break;
    case 'portal': {
      const p = index.portals.find((x) => x.id === el.portal);
      body = <PortalFrame title={p?.title ?? el.portal} open={!!p?.beats.length} />;
      break;
    }
  }
  return (
    <group
      name={`element-${el.id}`}
      userData={{ type: el.type === 'scenery' && el.lie ? 'mat' : el.type, faces: 'faces' in el ? el.faces : undefined, looksRight }}
      scale={el.scale}
      ref={(x) => {
        g.current = x;
        if (x) elementObjects.set(el.id, x);
        else elementObjects.delete(el.id);
        if (el.type === 'portal') x ? portalClouds.set(el.portal, x) : portalClouds.delete(el.portal);
      }}
      onClick={onHotspot}
      onPointerOver={onHotspot ? () => (document.body.style.cursor = 'pointer') : undefined}
      onPointerOut={onHotspot ? () => (document.body.style.cursor = '') : undefined}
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
  const name_ = useNameOnHover();
  return (
    <group>
      <mesh position={[0, 0.4 * s, 0]} material={toon(color, kind === 'liahona' ? '#8a6a20' : undefined)} {...name_.handlers}>
        {kind === 'liahona' ? <sphereGeometry args={[0.4 * s, 10, 8]} /> : kind === 'sword' ? <boxGeometry args={[0.08 * s, 0.9 * s, 0.02 * s]} /> : <boxGeometry args={[0.5 * s, 0.6 * s, 0.12 * s]} />}
      </mesh>
      {name_.shown && <Tag sprite={label} position={[0, -0.5, 0]} />}
    </group>
  );
}

/** Crowds this small stand as people (painted one-offs or code-painted standees); bigger ones are pawns. */
const STANDEE_CROWD = 16;

/** Positions on a golden-angle spiral filling a disc (x east, z south). */
function spiral(count: number, spread: number) {
  return Array.from({ length: count }, (_, i) => {
    const r = spread * Math.sqrt((i + 0.5) / count);
    const a = i * 2.39996;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });
}

/** Positions strung evenly along [east, north] metres from the origin, scattered sideways up to `spread`. */
function line(count: number, spread: number, [e, n]: readonly [number, number]) {
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count, side = Math.sin(i * 2.39996) * spread;
    return [e * t + side, -n * t] as const;
  });
}

/**
 * A small crowd of one-off people (the Jews mocking Lehi, 1 Ne 1:19): painted townspeople (`art`), taken in
 * turn, or code-painted standees with varied looks, all in the crowd's pose.
 */
function StandeeCrowd({ el, side }: { el: Extract<ElementT, { type: 'crowd' }>; side?: 'left' | 'right' }) {
  const art = useArtManifest();
  const pose = poseDef(el.pose);
  const people = useMemo(() => {
    const painted: string[] = [];
    if (el.art) for (let k = 1; art.scenery[`${el.art}-${k}`]; k++) painted.push(`${el.art}-${k}`);
    const builds = ['man', 'woman', 'man', 'elder', 'woman', 'youth'] as const;
    const heads = ['turban', 'band', 'bare', 'turban'] as const;
    const spots = el.along ? line(el.count, el.spread, el.along) : spiral(el.count, el.spread);
    return spots.map(([x, z], i) => {
      const id = `${el.id}-${i + 1}`;
      const build = builds[(i + el.id.length) % builds.length];
      const look: LookT = { build, pose: pose?.code ?? 'stand', head: build === 'woman' ? 'scarf' : heads[i % heads.length], mood: 'stern' };
      return { id, x, z, painted: painted.length ? painted[i % painted.length] : undefined, look };
    });
  }, [el.id, el.count, el.spread, el.along, el.art, art, pose]);
  const name = el.label ?? 'People';
  return (
    <group>
      {people.map((p) => {
        const img = p.painted ? art.scenery[p.painted] : undefined;
        const flip = turned(side, img?.looks, el.flip);
        return (
          <group key={p.id} position={[p.x, 0, p.z]} userData={{ looksRight: img?.looks ? (img.looks === 'right') !== flip : undefined }}>
            {img ? (
              <PaintedFlat art={img} width={(FIGURE_M * img.w) / img.h} billboard base flip={flip} />
            ) : (
              <Cutout character={{ id: p.id, name, group: el.people === 'israelite' || el.people === 'nephite' || el.people === 'lamanite' || el.people === 'jaredite' ? el.people : 'other', roles: [], look: p.look }} look={p.look} flip={el.flip} />
            )}
          </group>
        );
      })}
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

/** A vision portal's opening: a soft cloud that parts on light (src/stage/VisionCloud.tsx), titled above. */
function PortalFrame({ title, open }: { title: string; open: boolean }) {
  const tag = useMemo(() => tagSprite(title, { px: 12, bold: true, banner: true }), [title]);
  const enter = useMemo(() => (open ? tagSprite('Enter the dream ›', { px: 11 }) : null), [open]);
  const r = 2.8 * PIECE_SCALE; // smaller clouds (milestone 3 review)
  return (
    <VisionCloud radius={r}>
      <Tag sprite={tag} position={[0, r * 3.9, 0]} />
      {enter && <Tag sprite={enter} position={[0, r * 3.3, 0]} />}
      {/* A faint glimpse of the tree inside a vision that opens. */}
      {open && (
        <mesh position={[0, r * 1.3, 0]}>
          <sphereGeometry args={[r * 0.45, 16, 12]} />
          <meshBasicMaterial color={PALETTE.softWhite} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </VisionCloud>
  );
}

/** Object paintings stand this wide (metres, before the piece scale): big enough to read (Phase 2 decision). */
const OBJECT_M = 3.2;

/**
 * The look the code-painted standee uses for a pose: the character's own look with the pose's arms and held
 * item, the element's `holds` over that, and another character's clothes for a borrowed dress.
 */
function poseLook(index: ContentIndex, look: LookT | undefined, pose: PoseDef | undefined, holds: LookT['holds']): LookT | undefined {
  if (!pose && !holds) return look;
  const dress = pose?.dress ? index.characters.find((c) => c.id === pose.dress)?.look : undefined;
  return {
    ...look,
    ...(dress ? { robe: dress.robe, tunic: dress.tunic, mantle: dress.mantle, sash: dress.sash } : {}),
    pose: pose?.code ?? look?.pose,
    holds: holds ?? pose?.holds ?? look?.holds,
  };
}

function KitPiece({ el, at = -100 }: { el: Extract<ElementT, { type: 'kit' }>; at?: number }) {
  const geometry = useMemo(() => buildKit([{ el, delay: at }], true), [el, at]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={KIT_MATERIAL} name="kit-piece" />;
}

/** The kit elements to merge (those without hotspots), with their starts on the pop-up clock. */
function kitOf(elements: ElementT[], at: Map<string, number>) {
  return elements
    .filter((el): el is Extract<ElementT, { type: 'kit' }> => el.type === 'kit' && !el.hotspot)
    .map((el) => ({ el, delay: at.get(el.id) ?? -100 }));
}

/** Kit pieces that never sit on the settled ground. */
const WILD = new Set(['tree', 'palm', 'rock', 'cave', 'earthwork', 'ship', 'barge', 'pillar-of-fire', 'sea', 'swell', 'stream', 'ore', 'beast', 'tree-fruit', 'ship-frame']);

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

/** `scene` overrides which moment and beat show (a vision world's own beats); `children` stand in the stage frame. */
export function Diorama({ bundle, anchorHeightKm, scene: forced, children }: { bundle: StageBundle; anchorHeightKm: number; scene?: ActiveScene; children?: ReactNode }) {
  const index = use(loadIndex());
  const year = useStore((s) => s.year);
  const stepId = useStore((s) => s.stepId);
  const beatNo = useStore((s) => s.beat);
  const { stage } = bundle;
  const appearance = stageStateAt(stage, year)?.appearance;
  const { momentId, beat } = forced ?? activeScene(index, bundle, stepId, beatNo, year);
  const scene = momentId ? bundle.moments[momentId] : undefined;
  // The stage's and the moment's elements stay for the whole moment; a beat's sit on top and change.
  const settled = [...stage.elements, ...(scene?.elements ?? [])].filter((el) => visible(el, year, appearance));
  const beatEls = (beat !== null && scene?.beats[beat]) || [];
  const elements = [...settled, ...beatEls.filter((el) => visible(el, year, appearance))];

  // What appears when: new elements one by one, those already up stay (`shown`: the ids on stage last time).
  const shown = useRef<Set<string> | null>(null);
  const ids = elements.map((e) => e.id).join(',');
  const at = useMemo(() => {
    if (!shown.current) {
      // A newly opened stage: the clock starts once the camera comes close.
      KIT_UNIFORMS.uPop.value = revealEnd = 0;
      last = null;
      // At sea the ship is already under way: no one stands in the air while a hull goes up under them.
      shown.current = new Set(stage.terrain === 'sea' ? settled.map((e) => e.id) : []);
    }
    return schedule(elements, shown.current, `${stage.id}|${ids}`);
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    shown.current = new Set(ids.split(','));
  }, [ids]);

  const matrix = useMemo(() => stageMatrix(stage.anchor, anchorHeightKm, new Matrix4(), STAGE_SCALE), [stage, anchorHeightKm]);
  const groundColor = appearance ? GROUND_COLOR[appearance] : undefined;
  // Every kit piece of the stage and the moment without a hotspot, and the settled ground, in one mesh.
  const merged = useMemo(() => {
    const b = new Builder();
    // The ground is there from the start (no pop-up), so the land never shows through it.
    b.delay = -100;
    if (groundColor) addGround(b, settled, groundColor, stage.id.length);
    const ground = b.geometry();
    return { ground, kit: buildKit(kitOf(settled, at)) };
  }, [settled.map((e) => e.id).join(','), groundColor]); // eslint-disable-line react-hooks/exhaustive-deps
  // A beat's own kit pieces in a second, small mesh, so changing beats never rebuilds the city.
  const beatKit = useMemo(
    () => buildKit(kitOf(beatEls, at)),
    [beatEls.map((e) => e.id).join(',')], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Free the GPU copies when the stage closes or the meshes are rebuilt.
  useEffect(() => () => (merged.ground.dispose(), merged.kit.dispose()), [merged]);
  useEffect(() => () => beatKit.dispose(), [beatKit]);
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
      <mesh geometry={beatKit} material={KIT_MATERIAL} name="beat-kit" />
      {/* Keyed by element id: a figure in consecutive beats stays and moves; new ones pop up. */}
      {elements.map((el) =>
        el.type === 'kit' ? (
          el.hotspot ? <ElementView key={el.id} el={el} index={index} at={at.get(el.id)} /> : null
        ) : (
          <PopUp key={el.id} at={at.get(el.id) ?? -100}>
            <ElementView el={el} index={index} />
          </PopUp>
        ),
      )}
      {children}
    </group>
  );
}
