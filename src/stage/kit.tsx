// Placeholder kit pieces built from primitives (style bible: Kit pieces). Chunky, flat-colored,
// toon-lit. Sizes are in metres before PIECE_SCALE. Replace a piece with a CC0 or home-made model by
// changing its entry in PIECES; content never changes.
import { useMemo, type ReactNode } from 'react';
import { Color, DataTexture, MeshToonMaterial, NearestFilter, RedFormat } from 'three';
import type { KitPiece } from '../data/kit-pieces';
import { PALETTE } from '../style/palette';

/** Dioramas are drawn larger than life so they read from the stage camera (docs/decisions.md). */
export const PIECE_SCALE = 4;

// A 3-step ramp (style bible: shadow 0.62, mid 0.84, lit 1.0).
const ramp = (() => {
  const t = new DataTexture(new Uint8Array([158, 214, 255]), 3, 1, RedFormat);
  t.minFilter = t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
})();

const materials = new Map<string, MeshToonMaterial>();
export function toon(color: string, emissive?: string): MeshToonMaterial {
  const key = color + (emissive ?? '');
  let m = materials.get(key);
  if (!m) {
    m = new MeshToonMaterial({ color: new Color(color), gradientMap: ramp });
    if (emissive) {
      m.emissive = new Color(emissive);
      m.emissiveIntensity = 0.9;
    }
    materials.set(key, m);
  }
  return m;
}

const MUD = PALETTE.sand;
const ROOF = '#b9824f';
const STONE = '#c8bca4';
const WOOD = PALETTE.woolBrown;

type P = { color?: string };
const Box = ({ s, p, c, r = 0 }: { s: [number, number, number]; p: [number, number, number]; c: string; r?: number }) => (
  <mesh position={p} rotation={[0, r, 0]} material={toon(c)}>
    <boxGeometry args={s} />
  </mesh>
);

function House({ color, w = 6, d = 5, h = 3.5 }: P & { w?: number; d?: number; h?: number }) {
  return (
    <group>
      <Box s={[w, h, d]} p={[0, h / 2, 0]} c={color ?? MUD} />
      <Box s={[w + 0.5, 0.5, d + 0.5]} p={[0, h + 0.25, 0]} c={ROOF} />
      <Box s={[1.1, 2, 0.2]} p={[0, 1, d / 2 + 0.05]} c={PALETTE.ink} />
    </group>
  );
}

function Wall({ color }: P) {
  return (
    <group>
      <Box s={[10, 4, 1.4]} p={[0, 2, 0]} c={color ?? STONE} />
      {[-4, -2, 0, 2, 4].map((x) => (
        <Box key={x} s={[1, 0.8, 1.4]} p={[x, 4.4, 0]} c={color ?? STONE} />
      ))}
    </group>
  );
}

function Tower({ color, h = 9 }: P & { h?: number }) {
  return (
    <group>
      <Box s={[4, h, 4]} p={[0, h / 2, 0]} c={color ?? STONE} />
      {[-1.5, 1.5].flatMap((x) => [-1.5, 1.5].map((z) => <Box key={`${x}${z}`} s={[1, 1, 1]} p={[x, h + 0.5, z]} c={color ?? STONE} />))}
    </group>
  );
}

function Gate({ color }: P) {
  return (
    <group>
      <group position={[-3.5, 0, 0]}>
        <Tower color={color} h={7} />
      </group>
      <group position={[3.5, 0, 0]}>
        <Tower color={color} h={7} />
      </group>
      <Box s={[3, 1.5, 3]} p={[0, 6.2, 0]} c={color ?? STONE} />
      <Box s={[3, 5.4, 0.4]} p={[0, 2.7, 0]} c={WOOD} />
    </group>
  );
}

function Tent({ color }: P) {
  return (
    <mesh position={[0, 1.6, 0]} material={toon(color ?? PALETTE.sand)} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[2.6, 3.2, 4]} />
    </mesh>
  );
}

function Temple({ color }: P) {
  return (
    <group>
      <Box s={[22, 2, 16]} p={[0, 1, 0]} c={STONE} />
      <Box s={[16, 2, 12]} p={[0, 3, 0]} c={STONE} />
      <Box s={[10, 6, 8]} p={[0, 7, 0]} c={color ?? PALETTE.parchment} />
      <Box s={[11, 0.8, 9]} p={[0, 10.4, 0]} c={PALETTE.warmGold} />
    </group>
  );
}

function Palisade({ color }: P) {
  return (
    <group>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-5.5 + i, 2, 0]} material={toon(color ?? WOOD)}>
          <cylinderGeometry args={[0.4, 0.45, 4, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function Tree({ color }: P) {
  return (
    <group>
      <Box s={[0.6, 3, 0.6]} p={[0, 1.5, 0]} c={WOOD} />
      <mesh position={[0, 4.2, 0]} material={toon(color ?? PALETTE.olive)}>
        <icosahedronGeometry args={[2.2, 0]} />
      </mesh>
    </group>
  );
}

function Palm({ color }: P) {
  return (
    <group>
      <mesh position={[0, 2.5, 0]} material={toon(WOOD)}>
        <cylinderGeometry args={[0.25, 0.35, 5, 5]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0, 5, 0]} rotation={[0.9, (i * Math.PI * 2) / 5, 0]} material={toon(color ?? PALETTE.jungle)}>
          <coneGeometry args={[0.7, 3.2, 3]} />
        </mesh>
      ))}
    </group>
  );
}

const Rock = ({ color }: P) => (
  <mesh position={[0, 1.2, 0]} scale={[1.4, 0.9, 1.1]} material={toon(color ?? PALETTE.slate)}>
    <dodecahedronGeometry args={[1.8, 0]} />
  </mesh>
);

function Cave({ color }: P) {
  return (
    <group>
      <mesh position={[0, 0, 0]} scale={[1.4, 1, 1.1]} material={toon(color ?? PALETTE.slate)}>
        <sphereGeometry args={[4, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <Box s={[2.4, 2.4, 0.3]} p={[0, 1.2, 4.3]} c={PALETTE.ink} />
    </group>
  );
}

const Altar = ({ color }: P) => (
  <group>
    <Box s={[2.4, 1.2, 1.6]} p={[0, 0.6, 0]} c={color ?? STONE} />
    <Box s={[2, 0.3, 1.2]} p={[0, 1.35, 0]} c={PALETTE.slate} />
  </group>
);

const Well = ({ color }: P) => (
  <mesh position={[0, 0.6, 0]} material={toon(color ?? STONE)}>
    <cylinderGeometry args={[1.4, 1.5, 1.2, 10, 1, true]} />
  </mesh>
);

function Ship({ color }: P) {
  return (
    <group>
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.45]} material={toon(color ?? WOOD)}>
        <capsuleGeometry args={[1.6, 9, 2, 8]} />
      </mesh>
      <Box s={[0.35, 9, 0.35]} p={[0, 6, 0]} c={WOOD} />
      <Box s={[0.15, 5, 5]} p={[0.2, 6.5, 0]} c={PALETTE.parchment} />
    </group>
  );
}

const Barge = ({ color }: P) => (
  <mesh position={[0, 1.6, 0]} scale={[2.6, 1, 1]} material={toon(color ?? WOOD)}>
    <capsuleGeometry args={[1.6, 2, 4, 8]} />
  </mesh>
);

const PillarOfFire = () => (
  <mesh position={[0, 6, 0]} material={toon('#ffcf6a', '#ff9a3a')}>
    <coneGeometry args={[1.6, 12, 7]} />
  </mesh>
);

function Rameumptom({ color }: P) {
  return (
    <group>
      <Box s={[5, 6, 5]} p={[0, 3, 0]} c={color ?? STONE} />
      <Box s={[3, 4, 3]} p={[0, 8, 0]} c={color ?? STONE} />
      <Box s={[1.5, 0.4, 1.5]} p={[0, 10.2, 0]} c={PALETTE.warmGold} />
    </group>
  );
}

const Earthwork = ({ color }: P) => (
  <mesh position={[0, 0.8, 0]} scale={[2.5, 1, 1]} material={toon(color ?? '#a68a5b')}>
    <sphereGeometry args={[2, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
  </mesh>
);

const Road = ({ color }: P) => <Box s={[3, 0.1, 12]} p={[0, 0.05, 0]} c={color ?? '#d9c08a'} />;

export const PIECES: Record<KitPiece, (p: P) => ReactNode> = {
  house: (p) => <House {...p} />,
  'house-large': (p) => <House {...p} w={10} d={8} h={5} />,
  wall: (p) => <Wall {...p} />,
  gate: (p) => <Gate {...p} />,
  tower: (p) => <Tower {...p} />,
  tent: (p) => <Tent {...p} />,
  temple: (p) => <Temple {...p} />,
  palisade: (p) => <Palisade {...p} />,
  earthwork: (p) => <Earthwork {...p} />,
  ship: (p) => <Ship {...p} />,
  barge: (p) => <Barge {...p} />,
  tree: (p) => <Tree {...p} />,
  palm: (p) => <Palm {...p} />,
  rock: (p) => <Rock {...p} />,
  cave: (p) => <Cave {...p} />,
  altar: (p) => <Altar {...p} />,
  well: (p) => <Well {...p} />,
  'pillar-of-fire': () => <PillarOfFire />,
  rameumptom: (p) => <Rameumptom {...p} />,
  road: (p) => <Road {...p} />,
};

export function Kit({ piece, color }: { piece: KitPiece; color?: string }) {
  const node = useMemo(() => PIECES[piece]({ color }), [piece, color]);
  return <group scale={PIECE_SCALE}>{node}</group>;
}
