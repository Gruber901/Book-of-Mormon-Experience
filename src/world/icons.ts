// Small canvas-drawn map icons (no image assets): a parchment token with a glyph for each appearance.
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { AppearanceT } from '../data/schema';
import { PALETTE } from '../style/palette';

const cache = new Map<string, CanvasTexture>();
const SIZE = 64;

function texture(key: string, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  let t = cache.get(key);
  if (t) return t;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  draw(canvas.getContext('2d')!);
  t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  cache.set(key, t);
  return t;
}

function token(c: CanvasRenderingContext2D, fill: string, ring: string) {
  c.beginPath();
  c.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 4, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = ring;
  c.stroke();
}

function glyph(c: CanvasRenderingContext2D, a: AppearanceT) {
  c.fillStyle = PALETTE.terracotta;
  c.strokeStyle = PALETTE.ink;
  c.lineWidth = 2.5;
  c.lineJoin = 'round';
  const house = (x: number, y: number, w: number, h: number) => {
    c.beginPath();
    c.rect(x, y, w, h);
    c.fill();
    c.stroke();
  };
  switch (a) {
    case 'tents':
    case 'camp':
      c.fillStyle = PALETTE.sand;
      c.beginPath();
      c.moveTo(16, 46);
      c.lineTo(32, 18);
      c.lineTo(48, 46);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    case 'temple':
      c.fillStyle = PALETTE.warmGold;
      house(18, 38, 28, 8);
      house(22, 28, 20, 10);
      house(27, 18, 10, 10);
      break;
    case 'ruins':
    case 'burned':
    case 'buried':
      c.fillStyle = a === 'burned' ? '#6b4a3a' : PALETTE.slate;
      house(16, 34, 8, 12);
      house(28, 40, 8, 6);
      house(40, 30, 8, 16);
      break;
    case 'sunk':
      c.strokeStyle = PALETTE.deepSea;
      c.lineWidth = 4;
      for (const y of [28, 38]) {
        c.beginPath();
        c.moveTo(14, y);
        c.bezierCurveTo(22, y - 6, 26, y + 6, 32, y);
        c.bezierCurveTo(38, y - 6, 42, y + 6, 50, y);
        c.stroke();
      }
      break;
    case 'wild':
      c.fillStyle = PALETTE.jungle;
      c.beginPath();
      c.arc(32, 30, 12, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      break;
    default: // village, city, fortified, rebuilt
      house(17, 30, 12, 15);
      house(33, 24, 14, 21);
      if (a === 'fortified') {
        c.beginPath();
        c.arc(32, 34, 21, Math.PI * 0.95, Math.PI * 2.05);
        c.lineWidth = 3.5;
        c.stroke();
      }
  }
}

export function stageIcon(appearance: AppearanceT, current: boolean): CanvasTexture {
  return texture(`${appearance}:${current}`, (c) => {
    token(c, PALETTE.parchment, current ? PALETTE.warmGold : PALETTE.ink);
    glyph(c, appearance);
  });
}

export function dotIcon(color: string): CanvasTexture {
  return texture(`dot:${color}`, (c) => token(c, color, PALETTE.ink));
}
