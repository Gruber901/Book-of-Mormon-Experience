// A stage's diorama: a board-game tile set into the terrain, with the stage's base elements and the
// current (or most recent) moment's elements on it. Everything inside uses the stage's local frame
// (x east, y up, z south, metres; src/globe/geo.ts stageMatrix), so elements need no globe math.
import { use, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { DirectionalLight, Group, HemisphereLight, Matrix4, Object3D } from 'three';
import { loadIndex, type ContentIndex, type StageBundle } from '../data/content';
import type { ElementT } from '../data/schema';
import { isKitPiece } from '../data/kit-pieces';
import { stageMatrix } from '../globe/geo';
import { stageStateAt } from '../state/timeline';
import { useStore } from '../state/store';
import { liveView } from '../camera/CameraRig';
import { Kit, toon, PIECE_SCALE } from './kit';
import { Cutout, Tag, tagSprite, FIGURE_M } from './Cutout';
import { PALETTE, PEOPLE_COLORS } from '../style/palette';
import { formatRef } from '../data/refs';

/** Scene objects by element id, for placement mode and tests (window.__app.elementScreen). */
export const elementObjects = new Map<string, Object3D>();

const TERRAIN_COLOR: Record<string, string> = {
  desert: '#e3c27e',
  hills: '#b7b56e',
  jungle: '#5d9150',
  mountain: '#a9a99a',
  valley: '#94b864',
  coast: '#dfcb98',
  fields: '#d6bd6c',
  forest: '#6f9a55',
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
    if (liveView.distanceKm > 12 && t.current <= -delay) return;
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
      body = isKitPiece(el.piece) ? <Kit piece={el.piece} color={el.color} /> : null;
      break;
    case 'cutout': {
      const c = index.characters.find((x) => x.id === el.character);
      const teaching = index.teachings.find((t) => t.speakers.includes(el.character) && t.moment === useStore.getState().stepId);
      const banner = el.banner ?? (teaching ? `${teaching.title} · ${formatRef(teaching.refs[0])}` : undefined);
      body = (
        <Cutout
          name={c?.name ?? el.character}
          group={c?.group ?? 'other'}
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

export function Diorama({ bundle, anchorHeightKm }: { bundle: StageBundle; anchorHeightKm: number }) {
  const index = use(loadIndex());
  const year = useStore((s) => s.year);
  const stepId = useStore((s) => s.stepId);
  const { stage } = bundle;
  const appearance = stageStateAt(stage, year)?.appearance;
  const momentId = activeMoment(index, bundle, stepId, year);
  const elements = [...stage.elements, ...(momentId ? bundle.moments[momentId] : [])].filter((el) => visible(el, year, appearance));

  const matrix = useMemo(() => stageMatrix(stage.anchor, anchorHeightKm, new Matrix4()), [stage, anchorHeightKm]);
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
      {/* The tile: a thick beveled disc whose top is the stage's ground (y = 0). */}
      <mesh position={[0, -62, 0]} material={toon('#8c6f4e')}>
        <cylinderGeometry args={[r * 1.02, r * 1.06, 120, 48]} />
      </mesh>
      <mesh position={[0, -1, 0]} material={toon(TERRAIN_COLOR[stage.terrain] ?? PALETTE.olive)} name="stage-ground">
        <cylinderGeometry args={[r, r * 1.02, 2, 48]} />
      </mesh>
      {elements.map((el, i) => (
        <PopUp key={`${momentId}:${el.id}`} delay={0.04 * i}>
          <ElementView el={el} index={index} />
        </PopUp>
      ))}
    </group>
  );
}
