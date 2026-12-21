// Paper-cutout standees (style bible: Cutouts): a painted figure (the user's art, or src/stage/figures.ts)
// with a white paper border, standing on a soft shadow. Its name shows on hover, when clicked, or when
// names are switched on (Phase 2 feedback: tags overlapped in a crowd). Christ and heavenly beings follow the depiction rule:
// white, no facial detail, radiating light.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, CanvasTexture, DoubleSide, Group, Sprite, SRGBColorSpace, Vector3 } from 'three';
import { figureTexture } from './figures';
import { useArtTexture, type ArtImage } from './art';
import type { CharacterT, LookT } from '../data/schema';
import { PALETTE } from '../style/palette';
import { PIECE_SCALE } from './kit';
import { useStore } from '../state/store';

/**
 * Figure height in metres before PIECE_SCALE. Standees are drawn about twice as large as the buildings
 * would make them, like pieces on a game board, so people stay readable from the stage camera.
 */
export const FIGURE_M = 7;

/** A parchment tag with text (names, banners, captions), as a constant-pixel-size sprite. */
export function tagSprite(text: string, opts: { px?: number; bold?: boolean; banner?: boolean; maxWidth?: number } = {}): Sprite {
  const px = (opts.px ?? 13) * 2;
  const font = `${opts.bold ? '700' : '600'} ${px}px Georgia, 'Palatino Linotype', serif`;
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  g.font = font;
  // Wrap long captions.
  const maxW = (opts.maxWidth ?? 9999) * 2;
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && g.measureText(`${last} ${word}`).width <= maxW) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const w = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width)) + px * 1.2);
  const lh = px * 1.3;
  const h = Math.ceil(lines.length * lh + px * 0.7);
  c.width = w;
  c.height = h;
  g.fillStyle = opts.banner ? PALETTE.warmGold : PALETTE.parchment;
  g.strokeStyle = PALETTE.ink;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(1.5, 1.5, w - 3, h - 3, px * 0.35);
  g.fill();
  g.stroke();
  g.fillStyle = PALETTE.ink;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, w / 2, px * 0.35 + lh * (i + 0.5)));
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const s = new Sprite();
  s.userData.tag = true; // a name or banner, for the layout test
  s.material.map = tex;
  s.material.sizeAttenuation = false;
  s.material.depthTest = false;
  s.material.transparent = true;
  s.renderOrder = 12;
  s.center.set(0.5, 0);
  s.userData.px = [w / 2, h / 2];
  return s;
}

const parentScale = new Vector3();
/** Keeps a tag sprite at a constant pixel size, whatever the scale of the frame it sits in. */
export function useConstantSize(sprite: Sprite) {
  useFrame(({ camera, size }) => {
    const [w, h] = sprite.userData.px as [number, number];
    const s = sprite.parent ? sprite.parent.getWorldScale(parentScale).x : 1;
    const k = 2 / camera.projectionMatrix.elements[5] / size.height / s;
    sprite.scale.set(w * k, h * k, 1);
  });
}

/** A tag sprite in the scene, kept at constant pixel size. */
export function Tag({ sprite, position, onClick }: { sprite: Sprite; position: [number, number, number]; onClick?: () => void }) {
  useConstantSize(sprite);
  return (
    <primitive
      object={sprite}
      position={position}
      onClick={
        onClick &&
        ((e: { stopPropagation(): void }) => {
          e.stopPropagation();
          onClick();
        })
      }
    />
  );
}

/** A soft round shadow on the ground under a standee, instead of a base. */
let shadowTex: CanvasTexture | null = null;
function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(60, 40, 20, 0.45)');
  grad.addColorStop(0.6, 'rgba(60, 40, 20, 0.22)');
  grad.addColorStop(1, 'rgba(60, 40, 20, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  shadowTex = new CanvasTexture(c);
  shadowTex.colorSpace = SRGBColorSpace;
  return shadowTex;
}

export function GroundShadow({ width, depth }: { width: number; depth: number }) {
  return (
    <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={shadowTexture()} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Whether a standee's name shows: on hover, once clicked (until clicked again), or when names are on.
 * Returns the flag and the pointer handlers for the standee's card.
 */
export function useNameOnHover() {
  const all = useStore((s) => s.showNames);
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  useEffect(() => () => void (hover && (document.body.style.cursor = '')), [hover]);
  return {
    shown: all || hover || pinned,
    handlers: {
      onPointerOver: (e: { stopPropagation(): void }) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = 'pointer';
      },
      onPointerOut: () => {
        setHover(false);
        document.body.style.cursor = '';
      },
      onClick: (e: { delta: number }) => {
        if (e.delta <= 4) setPinned((p) => !p);
      },
    },
  };
}

/** A soft light behind heavenly beings' painted art (the code-painted standee paints its own). */
let glowTex: CanvasTexture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 248, 225, 1)');
  grad.addColorStop(0.5, 'rgba(255, 238, 195, 0.5)');
  grad.addColorStop(1, 'rgba(255, 238, 195, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glowTex = new CanvasTexture(c);
  glowTex.colorSpace = SRGBColorSpace;
  return glowTex;
}

export type CutoutProps = {
  character: Pick<CharacterT, 'id' | 'name' | 'group' | 'roles' | 'look'>;
  /** The look actually painted (the character's, changed by the beat's pose); defaults to the character's. */
  look?: LookT;
  /** The painted pose, if there is art for it. */
  art?: ArtImage;
  /** Lies on its side (code-painted fallback; painted art is drawn lying already). */
  lying?: boolean;
  banner?: string;
  onBannerClick?: () => void;
  /** Mirrored left to right. */
  flip?: boolean;
};

export function Cutout({ character, look, art, lying, banner, onBannerClick, flip }: CutoutProps) {
  const { name, group } = character;
  const divine = group === 'divine';
  const fallback = useMemo(() => figureTexture({ ...character, look: look ?? character.look }), [character, look]);
  const painted = useArtTexture(art);
  const label = useMemo(() => {
    const t = tagSprite(name, { px: 12 });
    t.center.set(0.5, 1); // hangs below the base
    return t;
  }, [name]);
  const bannerTag = useMemo(() => {
    if (!banner) return null;
    const t = tagSprite(banner, { px: 12, bold: true, banner: true });
    t.center.set(0.05, -0.8); // just over the speaker's head and off to the right, so it covers no one's face behind
    return t;
  }, [banner]);
  useEffect(() => () => label.material.map?.dispose(), [label]);
  useEffect(() => () => bannerTag?.material.map?.dispose(), [bannerTag]);
  const card = useRef<Group>(null);
  // Billboard around the vertical axis only, so the standee stays upright on its base.
  useFrame(({ camera }) => {
    const g = card.current;
    if (!g?.parent) return;
    const local = g.parent.worldToLocal(camera.position.clone());
    g.rotation.y = Math.atan2(local.x - g.position.x, local.z - g.position.z);
  });
  const h = FIGURE_M * PIECE_SCALE;
  // The card's size: the painted image keeps its proportions (a standing figure is h tall, a lying one h
  // long); the code-painted standee is h × h/2, turned on its side when lying.
  let w = h / 2, ch = h, rotZ = 0;
  if (painted && art) {
    const aspect = art.w / art.h;
    if (aspect > 1.2) [w, ch] = [h, h / aspect];
    else [w, ch] = [h * aspect, h];
  } else if (lying) rotZ = Math.PI / 2;
  const top = rotZ ? w : ch;
  const name_ = useNameOnHover();
  return (
    <group>
      <GroundShadow width={Math.max(w, ch * 0.5) * 0.9} depth={h * 0.3} />
      <group ref={card} position={[0, 0, 0]}>
        {divine && (
          <sprite position={[0, ch * 0.5, -0.5]} scale={[h * 1.3, h * 1.3, 1]}>
            <spriteMaterial map={glowTexture()} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
          </sprite>
        )}
        <mesh position={[0, rotZ ? w / 2 : ch / 2, 0]} rotation={[0, 0, rotZ]} scale={[flip ? -1 : 1, 1, 1]} {...name_.handlers}>
          <planeGeometry args={[w, ch]} />
          <meshBasicMaterial map={painted ?? fallback} transparent alphaTest={0.05} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      {divine && <pointLight position={[0, h * 0.6, 0]} intensity={40} distance={h * 6} color="#fff6dc" />}
      {name_.shown && <Tag sprite={label} position={[0, -1, 0]} />}
      {bannerTag && <Tag sprite={bannerTag} position={[0, top + 3, 0]} onClick={onBannerClick} />}
    </group>
  );
}

/**
 * A painted flat standing in the diorama: an object standee (billboarded, on a small base) or a set-piece
 * (fixed, facing its element's rotation, like a pop-up page). Width in metres before the piece scale.
 */
/** An alpha map that fades a painting's bottom fifth away, so it melts into what it stands in. */
let fadeTex: CanvasTexture | undefined;
function fadeTexture() {
  if (fadeTex) return fadeTex;
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0.78, '#fff');
  grad.addColorStop(1, '#000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1, 64);
  return (fadeTex = new CanvasTexture(c));
}

/** `billboard`: true turns fully to the camera; a number turns that share of the way from the set rotation (set pieces). */
export function PaintedFlat({ art, width, billboard, base, lie = false, flip = false, fade = false }: { art: ArtImage; width: number; billboard: boolean | number; base: boolean; lie?: boolean; flip?: boolean; fade?: boolean }) {
  const tex = useArtTexture(art);
  const card = useRef<Group>(null);
  useFrame(({ camera }) => {
    const g = card.current;
    if (!billboard || !g?.parent) return;
    const local = g.parent.worldToLocal(camera.position.clone());
    g.rotation.y = Math.atan2(local.x - g.position.x, local.z - g.position.z) * (billboard === true ? 1 : billboard);
  });
  const w = width * PIECE_SCALE;
  const h = (w * art.h) / art.w;
  if (!tex) return null;
  if (lie)
    // A ground mat: flat on the ground, under the figures and their shadows.
    return (
      <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    );
  return (
    <group>
      {base && <GroundShadow width={w * 0.9} depth={w * 0.35} />}
      <group ref={card}>
        <mesh position={[0, h / 2, 0]} scale={[flip ? -1 : 1, 1, 1]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={tex} alphaMap={fade ? fadeTexture() : null} transparent alphaTest={0.05} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
