// A vision world in place of the globe (milestone 4): the portal's beats on the diorama, on an island drawn
// in code, with the dream's painted tree, building and spring (docs/art/prompts-batch-4.md).
// Positions are the stage frame's metres (x east, y up, z south), matching the layout in
// content/portals/tree-of-life.yaml. Each symbol with an `id` is a piece here, clickable once it stands.
import { use, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, Vector3 } from 'three';
import { loadIndex } from '../data/content';
import type { VisionPortalT } from '../data/schema';
import { useArtManifest } from '../stage/art';
import { Diorama, elementObjects } from '../stage/Diorama';
import { glowTexture, PaintedFlat, Tag, tagSprite } from '../stage/Cutout';
import { portalBundle, portalOf } from '../state/portal';
import { useStore } from '../state/store';
import { PALETTE } from '../style/palette';

const GLOW = new Color(PALETTE.softWhite);

/** [east, north] metres → the stage frame. */
const at = (e: number, n: number, y = 0) => new Vector3(e, y, -n);

/** A flat strip from a to b (a path, a river, a strange road), lying just above the island. */
function Strip({ from, to, width, color, y = 0.4, emissive }: { from: [number, number]; to: [number, number]; width: number; color: string; y?: number; emissive?: string }) {
  const a = at(...from, y), b = at(...to, y);
  const len = a.distanceTo(b);
  return (
    <mesh position={a.clone().lerp(b, 0.5)} rotation={[0, Math.atan2(b.x - a.x, b.z - a.z), 0]}>
      <boxGeometry args={[width, 0.6, len]} />
      <meshStandardMaterial color={color} emissive={emissive ?? '#000'} />
    </mesh>
  );
}

/** A painted set-piece (art-src batch 4), turned to the camera, standing at `pos`. */
function Painted({ name, pos, width }: { name: string; pos: Vector3; width: number }) {
  const img = useArtManifest().scenery[name];
  return img ? <group position={pos}><PaintedFlat art={img} width={width} billboard base={false} /></group> : null;
}

/** A symbol of the dream: shown from its beat on, glowing and named on hover, opening its card on click. */
function Symbol({ p, id, beat, children }: { p: VisionPortalT; id: string; beat: number; children: ReactNode }) {
  const sym = p.symbols.find((s) => s.id === id);
  const from = sym?.from ? p.beats.findIndex((b) => b.id === sym.from) : 0;
  const [hot, setHot] = useState(false);
  const g = useRef<Group>(null);
  const tag = useMemo(() => tagSprite(sym?.label ?? id, { px: 12, bold: true }), [sym, id]);
  useFrame(() => {
    // Hover glow: every lit material in the piece brightens toward white.
    g.current?.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | MeshBasicMaterial | undefined;
      // A painting brightens instead (its colour multiplies the picture).
      if (m instanceof MeshBasicMaterial && m.map) return void m.color.setScalar(hot ? 1.35 : 1);
      if (!(m instanceof MeshStandardMaterial)) return;
      const base: Color = (m.userData.base ??= m.emissive.clone());
      m.emissive.copy(base).lerp(GLOW, hot ? 0.35 : 0);
    });
  });
  if (!sym || beat < from) return null;
  return (
    <group
      ref={(x) => {
        g.current = x;
        if (x) elementObjects.set(`symbol-${id}`, x);
        else elementObjects.delete(`symbol-${id}`);
      }}
      name={`symbol-${id}`}
      onPointerOver={(e) => (e.stopPropagation(), setHot(true), (document.body.style.cursor = 'pointer'))}
      onPointerOut={() => (setHot(false), (document.body.style.cursor = ''))}
      onClick={(e) => {
        if (e.delta > 4) return;
        e.stopPropagation();
        useStore.getState().select({ kind: 'hotspot', id: `symbol-${id}`, title: sym.label, text: sym.meaning ?? '', refs: sym.refs });
      }}
    >
      {children}
      {hot && <Tag sprite={tag} position={symbolTop[id] ?? [0, 30, 0]} />}
    </group>
  );
}

/** The layout, [east, north] metres: the path runs from the near edge up to the tree; the rod beside it on
 * the gulf's bank; the river deep in the gulf, its head by the tree; the building across the gulf. */
const TREE: [number, number] = [-6, 205];
const BUILDING: [number, number] = [205, 110];
const GULF = {
  // Each edge runs from the field's south rim (where it lies this far east) to near the tree.
  westRim: 64,
  westEnd: [30, 150] as [number, number],
  eastRim: 150,
  eastEnd: [74, 150] as [number, number],
  head: [50, 184] as [number, number],
};
const DEPTH = 40;

/** Where each symbol's name shows on hover. */
const symbolTop: Record<string, [number, number, number]> = {
  tree: [TREE[0], 80, -TREE[1]],
  river: [95, 10, 60],
  rod: [52, 16, 60],
  mist: [-30, 44, 150],
  building: [BUILDING[0], 190, -BUILDING[1]],
};

/** The mist of darkness: a band rolling across the near half of the path. The rod stays lit through it. */
function Mist() {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      c.position.x = -30 + Math.sin(clock.elapsedTime * 0.25 + i * 1.7) * 40;
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 8 + i * 6, 150 + (i - 1.5) * 34]}>
          <boxGeometry args={[320, 14, 70]} />
          <meshStandardMaterial color={PALETTE.slate} transparent opacity={0.42} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The field, a slab with the gulf cut out of it (1 Ne 12:18): the circle's rim, then in along the gulf's
 * west edge to its head by the tree and back out along its east edge. Shape points are [east, north].
 */
function fieldShape(r: number) {
  const s = new Shape();
  const south = (e: number) => -Math.sqrt(r * r - e * e);
  const { westRim: w, eastRim: e } = GULF;
  const a0 = Math.atan2(south(e), e), a1 = Math.atan2(south(w), w) + Math.PI * 2;
  s.moveTo(e, south(e));
  for (let i = 1; i <= 96; i++) {
    const a = a0 + ((a1 - a0) * i) / 96;
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.lineTo(...GULF.westEnd);
  s.lineTo(...GULF.head);
  s.lineTo(...GULF.eastEnd);
  return s;
}


function Island({ p, beat }: { p: VisionPortalT; beat: number }) {
  const shown = (id: string) => {
    const from = p.symbols.find((s) => s.id === id)?.from;
    return beat >= (from ? p.beats.findIndex((b) => b.id === from) : 0);
  };
  const r = p.stage!.radius;
  const field = useMemo(() => new ExtrudeGeometry(fieldShape(r), { depth: DEPTH, bevelEnabled: false, curveSegments: 4 }), [r]);
  const last = beat === p.beats.length - 1;
  return (
    <group name="dream-island">
      {/* The field (a dark and dreary waste until the tree appears), its gulf walls of bare earth. */}
      <mesh geometry={field} rotation={[-Math.PI / 2, 0, 0]} position={[0, -DEPTH, 0]}>
        {/* Unlit while dark, so the man in white's light doesn't burn a hole in it. */}
        {beat === 0 ? <meshBasicMaterial attach="material-0" color={PALETTE.ink} /> : <meshStandardMaterial attach="material-0" color={PALETTE.olive} />}
        <meshStandardMaterial attach="material-1" color={PALETTE.ochre} />
      </mesh>
      {/* The depths below. */}
      <mesh position={[0, -DEPTH - 1, 0]}>
        <cylinderGeometry args={[r * 0.98, r * 0.9, 2, 48]} />
        <meshBasicMaterial color={PALETTE.ink} />
      </mesh>
      <Symbol p={p} id="tree" beat={beat}>
        {/* Its beauty "far beyond, yea, exceeding of all beauty" (1 Ne 11:8), its fruit white to exceed all whiteness (8:11). */}
        <Painted name="dream-tree" pos={at(...TREE)} width={16} />
        {/* Drawn first, so the light shines around the painting rather than over it. */}
        <sprite renderOrder={-1} position={at(...TREE, 40)} scale={[last ? 170 : 120, last ? 170 : 120, 1]}>
          <spriteMaterial map={glowTexture()} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </sprite>
        <pointLight position={at(...TREE, 50)} color={PALETTE.softWhite} intensity={last ? 8 : 4} distance={320} decay={1} />
      </Symbol>
      <Symbol p={p} id="river" beat={beat}>
        {/* Deep in the gulf, its head a little way off from the tree (1 Ne 8:13-14). */}
        <Strip from={[108, -380]} to={[52, 176]} width={26} y={-DEPTH + 0.5} color={PALETTE.deepSea} />
        <Painted name="dream-spring" pos={at(52, 168, -DEPTH)} width={11} />
      </Symbol>
      {/* The strait and narrow path (1 Ne 8:20). */}
      {shown('rod') && <Strip from={[34, -340]} to={[TREE[0] + 4, TREE[1] - 16]} width={14} color={PALETTE.sand} />}
      <Symbol p={p} id="rod" beat={beat}>
        {/* Along the bank of the river (1 Ne 8:19). */}
        <Strip from={[50, -330]} to={[18, 168]} width={1.6} y={5} color={PALETTE.warmGold} emissive={PALETTE.warmGold} />
        {[-300, -200, -100, 0, 100].map((n) => (
          <mesh key={n} position={at(50 - ((n + 330) * 32) / 498, n, 2.5)}>
            <cylinderGeometry args={[0.6, 0.6, 5, 6]} />
            <meshStandardMaterial color={PALETTE.slate} />
          </mesh>
        ))}
      </Symbol>
      {shown('mist') && (
        <>
          {/* Strange roads and forbidden paths (1 Ne 8:28, 32). */}
          <Strip from={[30, -120]} to={[-230, -70]} width={6} color={PALETTE.woolBrown} />
          <Strip from={[34, -200]} to={[-250, -250]} width={6} color={PALETTE.woolBrown} />
          <Strip from={[-20, 170]} to={[-240, 120]} width={6} color={PALETTE.woolBrown} />
        </>
      )}
      <Symbol p={p} id="mist" beat={beat}>
        <Mist />
      </Symbol>
      <Symbol p={p} id="building" beat={beat}>
        {/* Across the gulf, standing "as it were in the air, high above the earth" (1 Ne 8:26). */}
        <Painted name="dream-building" pos={at(...BUILDING, 40)} width={30} />
      </Symbol>
    </group>
  );
}

export function DreamWorld({ id }: { id: string }) {
  const index = use(loadIndex());
  const p = portalOf(index, id);
  const beat = useStore((s) => s.beat);
  const bundle = useMemo(() => (p ? portalBundle(p) : null), [p]);
  if (!p || !bundle) return null;
  return (
    <Diorama key={p.id} bundle={bundle} anchorHeightKm={0} scene={{ momentId: p.id, beat }}>
      <Island p={p} beat={beat} />
    </Diorama>
  );
}
