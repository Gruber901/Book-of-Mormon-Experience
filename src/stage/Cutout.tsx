// Paper-cutout standees (style bible: Cutouts): a painted figure (src/stage/figures.ts) with a white paper
// border, on a round wooden base, with a name label. Christ and heavenly beings follow the depiction rule:
// white, no facial detail, radiating light.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, DoubleSide, Group, Sprite, SRGBColorSpace, Vector3 } from 'three';
import { figureTexture } from './figures';
import type { CharacterT } from '../data/schema';
import { PALETTE } from '../style/palette';
import { PIECE_SCALE, toon } from './kit';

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

export function Cutout({ character, banner, onBannerClick }: { character: Pick<CharacterT, 'id' | 'name' | 'group' | 'roles' | 'look'>; banner?: string; onBannerClick?: () => void }) {
  const { name, group } = character;
  const divine = group === 'divine';
  const tex = useMemo(() => figureTexture(character), [character]);
  const label = useMemo(() => {
    const t = tagSprite(name, { px: 12 });
    t.center.set(0.5, 1); // hangs below the base
    return t;
  }, [name]);
  const bannerTag = useMemo(() => (banner ? tagSprite(banner, { px: 12, bold: true, banner: true }) : null), [banner]);
  const card = useRef<Group>(null);
  // Billboard around the vertical axis only, so the standee stays upright on its base.
  useFrame(({ camera }) => {
    const g = card.current;
    if (!g?.parent) return;
    const local = g.parent.worldToLocal(camera.position.clone());
    g.rotation.y = Math.atan2(local.x - g.position.x, local.z - g.position.z);
  });
  const h = FIGURE_M * PIECE_SCALE;
  return (
    <group>
      {/* The wooden base. */}
      <mesh position={[0, 0.25, 0]} material={toon('#a07a52')}>
        <cylinderGeometry args={[h * 0.24, h * 0.26, 0.5, 18]} />
      </mesh>
      <group ref={card} position={[0, 0.5, 0]}>
        <mesh position={[0, h / 2, 0]}>
          <planeGeometry args={[h / 2, h]} />
          <meshBasicMaterial map={tex} transparent alphaTest={0.05} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      {divine && <pointLight position={[0, h * 0.6, 0]} intensity={40} distance={h * 6} color="#fff6dc" />}
      <Tag sprite={label} position={[0, -1, 0]} />
      {bannerTag && <Tag sprite={bannerTag} position={[0, h + 3, 0]} onClick={onBannerClick} />}
    </group>
  );
}
