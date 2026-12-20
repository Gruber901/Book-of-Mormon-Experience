// Paints character standees on a canvas, after the style board's "Board game character standees" sheet:
// a front view in a soft storybook style (big head, simple face, robe, tunic or mantle, sash, sandals),
// inked outlines, and a white sticker border. Everything comes from the character's `look`, with gaps
// filled from its group and roles, so every person in the record can have a standee before painted art
// exists. Christ and heavenly beings follow the depiction rule: white, radiating light. Only Christ has no facial detail.
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { CharacterT, LookT } from '../data/schema';
import { PALETTE, PEOPLE_COLORS } from '../style/palette';
import { Lru } from '../util/lru';

export const FIG_W = 256;
export const FIG_H = 512;
const INK = PALETTE.ink;

type Full = Required<LookT>;

/** A stable 0..1 stream from a string. */
function stream(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  let s = (h >>> 0) % 2147483646 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const SKINS = ['#c98f62', '#b9784e', '#d5a074', '#a86a44', '#c4865a'];
const HAIRS = ['#3a2618', '#4a2f1c', '#2e1e14', '#5a3a22'];
const ROBES = ['#ece0c4', '#e4d3b0', '#efe6d0'];
const TUNICS = ['#a8553a', '#7a5b45', '#c97a3e', '#5f7f9a', '#8a6d4a', '#6f8a52', '#9a4a3a'];

/** Fills in a look from the character's group and roles. */
export function fullLook(c: Pick<CharacterT, 'id' | 'group' | 'roles'> & { look?: LookT }): Full {
  const r = stream(c.id);
  const l = c.look ?? {};
  const roles = c.roles ?? [];
  const tint = PEOPLE_COLORS[c.group] ?? PEOPLE_COLORS.other;
  const build = l.build ?? (roles.includes('prophet') && !roles.includes('captain') ? 'elder' : 'man');
  const captain = roles.includes('captain');
  const king = roles.includes('king');
  return {
    build,
    skin: l.skin ?? SKINS[Math.floor(r() * SKINS.length)],
    robe: l.robe ?? ROBES[Math.floor(r() * ROBES.length)],
    tunic: l.tunic ?? (captain ? '#8a5a3a' : r() < 0.6 ? TUNICS[Math.floor(r() * TUNICS.length)] : ''),
    // An authored look gets only the mantle and headwear it names; roles fill them in for the rest.
    mantle: l.mantle ?? (c.look ? '' : build === 'elder' || king ? (king ? '#7a3a6a' : '#8a6448') : ''),
    sash: l.sash ?? tint,
    hair: l.hair ?? (build === 'elder' ? '#e8e4dc' : HAIRS[Math.floor(r() * HAIRS.length)]),
    beard: l.beard ?? (build === 'elder' ? 'long' : build === 'man' ? (r() < 0.6 ? 'short' : 'full') : 'none'),
    head: l.head ?? (build === 'woman' ? 'scarf' : c.look ? 'bare' : captain ? 'helmet' : king ? 'crown' : 'bare'),
    headColor: l.headColor ?? (build === 'woman' ? '#4f78a8' : captain ? '#a9a9a2' : king ? PALETTE.warmGold : tint),
    pose: l.pose ?? 'stand',
    holds: l.holds ?? (c.look ? 'none' : captain ? 'spear-shield' : build === 'elder' ? 'staff' : 'none'),
    mood: l.mood ?? 'gentle',
  };
}

/** Painted standees by character and look (a beat's pose changes the look); old ones are disposed. */
const cache = new Lru<string, CanvasTexture>(64, (t) => t.dispose());

/** The standee texture for a character in a look (cached). */
export function figureTexture(c: Pick<CharacterT, 'id' | 'group' | 'roles'> & { look?: LookT }): CanvasTexture {
  const key = `${c.id}|${JSON.stringify(c.look ?? null)}`;
  let t = cache.get(key);
  if (t) return t;
  const divine = c.group === 'divine';
  const fig = document.createElement('canvas');
  fig.width = FIG_W;
  fig.height = FIG_H;
  const g = fig.getContext('2d')!;
  if (divine) paintDivine(g, c.id);
  else paintPerson(g, fullLook(c));
  t = new CanvasTexture(sticker(fig, divine));
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  cache.set(key, t);
  return t;
}

/** Adds the white paper border around the painted figure (and the glow for heavenly beings). */
function sticker(fig: HTMLCanvasElement, divine: boolean): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = FIG_W;
  out.height = FIG_H;
  const g = out.getContext('2d')!;
  if (divine) {
    const glow = g.createRadialGradient(FIG_W / 2, FIG_H * 0.42, 20, FIG_W / 2, FIG_H * 0.42, FIG_W * 0.75);
    glow.addColorStop(0, 'rgba(255, 246, 220, 0.95)');
    glow.addColorStop(0.55, 'rgba(255, 236, 190, 0.45)');
    glow.addColorStop(1, 'rgba(255, 236, 190, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, FIG_W, FIG_H);
  }
  const border = document.createElement('canvas');
  border.width = FIG_W;
  border.height = FIG_H;
  const bg = border.getContext('2d')!;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    bg.drawImage(fig, Math.cos(a) * 8, Math.sin(a) * 8);
  }
  bg.globalCompositeOperation = 'source-in';
  bg.fillStyle = PALETTE.softWhite;
  bg.fillRect(0, 0, FIG_W, FIG_H);
  // A faint edge to the paper, so the border reads against light ground.
  g.globalAlpha = 0.25;
  for (const [dx, dy] of [[1.5, 1.5], [-1.5, 1.5]]) g.drawImage(border, dx, dy);
  g.globalAlpha = 1;
  g.filter = 'brightness(0.55)';
  g.drawImage(border, 0, 1);
  g.filter = 'none';
  g.drawImage(border, 0, 0);
  g.drawImage(fig, 0, 0);
  return out;
}

// ------------------------------------------------------------------------------------------ painting

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
};

function ink(g: CanvasRenderingContext2D, fill: string, w = 3) {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = w;
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
}

function roundBlob(g: CanvasRenderingContext2D, pts: [number, number][]) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}

/** An arm as a sleeve from the shoulder to the hand, with the hand at the end. */
function arm(g: CanvasRenderingContext2D, from: [number, number], to: [number, number], sleeve: string, skin: string, w = 22) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * (w / 2), ny = (dx / len) * (w / 2);
  const cuff = 0.82;
  const cx = from[0] + dx * cuff, cy = from[1] + dy * cuff;
  g.beginPath();
  g.moveTo(from[0] + nx, from[1] + ny);
  g.lineTo(cx + nx * 1.15, cy + ny * 1.15);
  g.lineTo(cx - nx * 1.15, cy - ny * 1.15);
  g.lineTo(from[0] - nx, from[1] - ny);
  g.closePath();
  ink(g, sleeve);
  g.beginPath();
  g.arc(to[0], to[1], w * 0.42, 0, Math.PI * 2);
  ink(g, skin, 2.5);
}

function paintPerson(g: CanvasRenderingContext2D, l: Full) {
  const cx = FIG_W / 2;
  const scale = l.build === 'child' ? 0.72 : l.build === 'youth' ? 0.9 : 1;
  g.save();
  // Scale about the feet, so children stand on the same base.
  g.translate(cx, FIG_H - 14);
  g.scale(scale, scale);
  g.translate(-cx, -(FIG_H - 14));

  const woman = l.build === 'woman';
  const headY = 92, headR = 38;
  const shoulderY = 150, sw = woman ? 40 : 46;
  const waistY = 275, hemY = woman ? 478 : 455, hemW = woman ? 62 : 54;
  const tunicHem = 360;

  // Things held behind the body.
  if (l.holds === 'staff') {
    g.beginPath();
    g.moveTo(cx + 64, 470);
    g.lineTo(cx + 64, 88);
    g.quadraticCurveTo(cx + 64, 58, cx + 44, 62);
    g.lineWidth = 9;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 5;
    g.strokeStyle = '#8a6040';
    g.stroke();
  }
  if (l.holds === 'spear-shield') {
    g.beginPath();
    g.moveTo(cx + 66, 480);
    g.lineTo(cx + 66, 40);
    g.lineWidth = 8;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = '#8a6040';
    g.stroke();
    roundBlob(g, [[cx + 66, 14], [cx + 76, 46], [cx + 56, 46]]);
    ink(g, '#c9ccd1', 2.5);
  }
  if (l.holds === 'bow') {
    g.beginPath();
    g.arc(cx - 40, 240, 120, -0.9, 0.9);
    g.lineWidth = 8;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 4;
    g.strokeStyle = '#9a6a40';
    g.stroke();
  }

  // Legs and sandals.
  for (const s of [-1, 1]) {
    g.beginPath();
    g.roundRect(cx + s * 18 - 9, hemY - 20, 18, 492 - hemY + 10, 6);
    ink(g, l.skin, 2.5);
    g.beginPath();
    g.ellipse(cx + s * 20, 494, 17, 8, 0, 0, Math.PI * 2);
    ink(g, '#7a5230', 2.5);
  }

  // The robe, then the tunic over it.
  roundBlob(g, [[cx - sw, shoulderY], [cx + sw, shoulderY], [cx + hemW, hemY], [cx - hemW, hemY]]);
  ink(g, l.robe);
  if (woman) {
    // A colored band at the hem, like the mother on the character sheet.
    roundBlob(g, [[cx - hemW * 0.96, hemY - 18], [cx + hemW * 0.96, hemY - 18], [cx + hemW, hemY], [cx - hemW, hemY]]);
    ink(g, l.headColor, 2);
  }
  if (l.tunic) {
    roundBlob(g, [[cx - sw - 2, shoulderY], [cx + sw + 2, shoulderY], [cx + 52, tunicHem], [cx - 52, tunicHem]]);
    ink(g, l.tunic);
    // A neckline notch.
    g.beginPath();
    g.moveTo(cx - 12, shoulderY);
    g.lineTo(cx, shoulderY + 22);
    g.lineTo(cx + 12, shoulderY);
    ink(g, l.robe, 2.5);
  }
  // Folds.
  g.strokeStyle = 'rgba(59, 42, 30, 0.35)';
  g.lineWidth = 2;
  for (const x of [-22, 4, 26]) {
    g.beginPath();
    g.moveTo(cx + x * 0.6, waistY + 20);
    g.lineTo(cx + x, hemY - 8);
    g.stroke();
  }
  // Sash.
  g.beginPath();
  g.roundRect(cx - 44, waistY - 10, 88, 20, 5);
  ink(g, l.sash, 2.5);
  g.beginPath();
  g.roundRect(cx + 8, waistY + 4, 12, 42, 4);
  ink(g, shade(l.sash, 0.85), 2);

  // A mantle: an open coat over the shoulders, falling to the knees.
  if (l.mantle) {
    for (const s of [-1, 1]) {
      roundBlob(g, [[cx + s * 8, shoulderY - 6], [cx + s * (sw + 10), shoulderY + 6], [cx + s * (hemW + 4), hemY - 40], [cx + s * 24, hemY - 46], [cx + s * 16, shoulderY + 60]]);
      ink(g, l.mantle);
    }
  }

  // Arms by pose.
  const sleeve = l.mantle || l.tunic || l.robe;
  const L: [number, number] = [cx - sw + 4, shoulderY + 12], R: [number, number] = [cx + sw - 4, shoulderY + 12];
  let handR: [number, number] = [cx + 58, 300], handL: [number, number] = [cx - 58, 300];
  switch (l.pose) {
    case 'arms-crossed':
      arm(g, L, [cx + 26, 222], sleeve, l.skin);
      arm(g, R, [cx - 26, 232], sleeve, l.skin);
      handR = handL = [cx, 228];
      break;
    case 'hands-hips':
      arm(g, L, [cx - 76, 228], sleeve, l.skin);
      arm(g, [cx - 76, 228], [cx - 42, 268], sleeve, l.skin);
      arm(g, R, [cx + 76, 228], sleeve, l.skin);
      arm(g, [cx + 76, 228], [cx + 42, 268], sleeve, l.skin);
      break;
    case 'open-arms':
      arm(g, L, [cx - 98, 262], sleeve, l.skin);
      arm(g, R, [cx + 98, 262], sleeve, l.skin);
      handL = [cx - 98, 262];
      handR = [cx + 98, 262];
      break;
    case 'raised':
      arm(g, L, [cx - 60, 300], sleeve, l.skin);
      arm(g, R, [cx + 86, 70], sleeve, l.skin);
      handR = [cx + 86, 70];
      break;
    case 'clasped':
      arm(g, L, [cx - 6, 262], sleeve, l.skin);
      arm(g, R, [cx + 6, 262], sleeve, l.skin);
      handL = handR = [cx, 262];
      break;
    default:
      if (l.holds === 'staff' || l.holds === 'spear-shield') {
        arm(g, L, [cx - 56, 298], sleeve, l.skin);
        arm(g, R, [cx + 64, 236], sleeve, l.skin);
        handR = [cx + 64, 236];
      } else if (l.holds === 'plates' || l.holds === 'scroll') {
        arm(g, L, [cx - 24, 226], sleeve, l.skin);
        arm(g, R, [cx + 24, 226], sleeve, l.skin);
        handL = handR = [cx, 226];
      } else {
        arm(g, L, handL, sleeve, l.skin);
        arm(g, R, handR, sleeve, l.skin);
      }
  }

  // Things held in front.
  if (l.holds === 'plates') {
    g.beginPath();
    g.roundRect(cx - 34, 186, 68, 52, 4);
    ink(g, PALETTE.warmGold);
    g.strokeStyle = 'rgba(59, 42, 30, 0.6)';
    g.lineWidth = 2;
    for (const y of [198, 210, 222]) {
      g.beginPath();
      g.moveTo(cx - 26, y);
      g.lineTo(cx + 26, y);
      g.stroke();
    }
    for (const x of [-20, 20]) {
      g.beginPath();
      g.arc(cx + x, 186, 5, 0, Math.PI * 2);
      ink(g, '#b08a30', 2);
    }
  }
  if (l.holds === 'scroll') {
    g.beginPath();
    g.roundRect(cx - 40, 210, 80, 28, 12);
    ink(g, '#efe3c4');
  }
  if (l.holds === 'jar') {
    g.beginPath();
    g.ellipse(handR[0] + 6, handR[1] + 22, 24, 30, 0, 0, Math.PI * 2);
    ink(g, '#c06a45');
    g.beginPath();
    g.roundRect(handR[0] - 4, handR[1] - 14, 20, 14, 3);
    ink(g, '#a85a3a', 2.5);
  }
  if (l.holds === 'keys') {
    g.beginPath();
    g.arc(handR[0], handR[1] + 18, 10, 0, Math.PI * 2);
    g.lineWidth = 3.5;
    g.strokeStyle = '#6a5a3a';
    g.stroke();
    for (const k of [-1, 1]) {
      g.beginPath();
      g.moveTo(handR[0] + k * 6, handR[1] + 26);
      g.lineTo(handR[0] + k * 9, handR[1] + 48);
      g.lineWidth = 4;
      g.stroke();
    }
  }
  if (l.holds === 'sword') {
    g.beginPath();
    g.moveTo(handR[0], handR[1]);
    g.lineTo(handR[0] + 6, handR[1] + 110);
    g.lineWidth = 9;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 5;
    g.strokeStyle = '#c9ccd1';
    g.stroke();
  }
  if (l.holds === 'satchel') {
    g.beginPath();
    g.moveTo(cx - 40, shoulderY);
    g.lineTo(cx + 40, 290);
    g.lineWidth = 6;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = '#7a5230';
    g.stroke();
    g.beginPath();
    g.roundRect(cx + 26, 282, 40, 32, 6);
    ink(g, '#8a6040');
  }
  if (l.holds === 'spear-shield') {
    g.beginPath();
    g.arc(cx - 56, 270, 46, 0, Math.PI * 2);
    ink(g, l.sash);
    g.beginPath();
    g.arc(cx - 56, 270, 30, 0, Math.PI * 2);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(59, 42, 30, 0.5)';
    g.stroke();
    g.beginPath();
    g.arc(cx - 56, 270, 10, 0, Math.PI * 2);
    ink(g, '#c9ccd1', 2.5);
  }

  // Neck and head.
  g.beginPath();
  g.roundRect(cx - 13, headY + headR - 12, 26, 30, 6);
  ink(g, l.skin, 2.5);
  if (l.head === 'scarf') {
    // The scarf falls behind the shoulders.
    roundBlob(g, [[cx - headR - 8, headY - 10], [cx + headR + 8, headY - 10], [cx + headR + 22, shoulderY + 70], [cx - headR - 22, shoulderY + 70]]);
    ink(g, l.headColor);
  }
  // Ears, face.
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + s * headR, headY + 4, 8, 11, 0, 0, Math.PI * 2);
    ink(g, l.skin, 2.5);
  }
  g.beginPath();
  g.ellipse(cx, headY, headR, headR * 1.05, 0, 0, Math.PI * 2);
  ink(g, l.skin);

  // Hair: a cap of curls (or the scarf's front over it).
  if (l.head !== 'scarf' && l.head !== 'helmet' && l.head !== 'turban') {
    g.beginPath();
    g.moveTo(cx - headR - 2, headY + 6);
    g.bezierCurveTo(cx - headR - 6, headY - headR - 14, cx + headR + 6, headY - headR - 14, cx + headR + 2, headY + 6);
    g.bezierCurveTo(cx + headR - 6, headY - 18, cx + 10, headY - 30, cx - 4, headY - 22);
    g.bezierCurveTo(cx - 16, headY - 30, cx - headR + 4, headY - 18, cx - headR - 2, headY + 6);
    ink(g, l.hair);
    if (l.build === 'elder') {
      // A high forehead: the elder's hair has receded to the sides.
      g.beginPath();
      g.ellipse(cx, headY - 20, 22, 16, 0, 0, Math.PI * 2);
      g.fillStyle = l.skin;
      g.fill();
    }
  }
  if (l.head === 'scarf') {
    g.beginPath();
    g.moveTo(cx - headR - 6, headY + 14);
    g.bezierCurveTo(cx - headR - 6, headY - headR - 22, cx + headR + 6, headY - headR - 22, cx + headR + 6, headY + 14);
    g.bezierCurveTo(cx + headR - 4, headY - 14, cx - headR + 4, headY - 14, cx - headR - 6, headY + 14);
    ink(g, l.headColor);
  }

  // The face: simple, kind storybook features.
  const eyeY = headY + 4;
  g.fillStyle = INK;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + s * 13, eyeY, 3.6, 4.6, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = INK;
  g.lineWidth = 2.6;
  for (const s of [-1, 1]) {
    g.beginPath();
    if (l.mood === 'sullen' || l.mood === 'stern') {
      g.moveTo(cx + s * 21, eyeY - 14);
      g.lineTo(cx + s * 6, eyeY - 9);
    } else {
      g.arc(cx + s * 13, eyeY - 4, 9, Math.PI * 1.2, Math.PI * 1.8);
    }
    g.stroke();
  }
  g.fillStyle = 'rgba(214, 120, 100, 0.35)';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(cx + s * 22, eyeY + 13, 6, 0, Math.PI * 2);
    g.fill();
  }
  g.beginPath();
  g.arc(cx + 1, eyeY + 9, 4, Math.PI * 0.1, Math.PI * 0.9);
  g.stroke();

  // Beard (over the chin) or a mouth.
  if (l.beard !== 'none' && l.build !== 'woman' && l.build !== 'child') {
    const len = l.beard === 'long' ? 62 : l.beard === 'full' ? 36 : 18;
    g.beginPath();
    g.moveTo(cx - headR + 4, headY + 6);
    g.bezierCurveTo(cx - headR + 2, headY + 30 + len * 0.4, cx - 16, headY + 30 + len, cx, headY + 32 + len);
    g.bezierCurveTo(cx + 16, headY + 30 + len, cx + headR - 2, headY + 30 + len * 0.4, cx + headR - 4, headY + 6);
    g.bezierCurveTo(cx + 20, headY + 22, cx - 20, headY + 22, cx - headR + 4, headY + 6);
    ink(g, l.hair, 2.5);
  }
  g.beginPath();
  const my = eyeY + 22;
  g.lineWidth = 2.6;
  if (l.mood === 'sullen') g.arc(cx, my + 10, 9, Math.PI * 1.2, Math.PI * 1.8);
  else if (l.mood === 'stern' || l.mood === 'neutral') {
    g.moveTo(cx - 7, my + 2);
    g.lineTo(cx + 7, my + 2);
  } else g.arc(cx, my - 5, 10, Math.PI * 0.2, Math.PI * 0.8);
  g.strokeStyle = INK;
  g.stroke();

  // Headwear over the hair.
  if (l.head === 'band') {
    g.beginPath();
    g.roundRect(cx - headR - 1, headY - 26, headR * 2 + 2, 12, 5);
    ink(g, l.headColor, 2.5);
  } else if (l.head === 'turban') {
    g.beginPath();
    g.ellipse(cx, headY - 24, headR + 8, 24, 0, Math.PI, Math.PI * 2);
    g.lineTo(cx + headR + 8, headY - 16);
    g.lineTo(cx - headR - 8, headY - 16);
    g.closePath();
    ink(g, l.headColor);
  } else if (l.head === 'helmet') {
    g.beginPath();
    g.arc(cx, headY - 6, headR + 4, Math.PI * 1.02, Math.PI * 1.98);
    g.lineTo(cx + headR + 6, headY - 4);
    g.lineTo(cx - headR - 6, headY - 4);
    g.closePath();
    ink(g, l.headColor);
    g.beginPath();
    g.moveTo(cx, headY - headR - 12);
    g.lineTo(cx, headY - 6);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(59, 42, 30, 0.5)';
    g.stroke();
  } else if (l.head === 'crown') {
    roundBlob(g, [[cx - 28, headY - 24], [cx - 28, headY - 50], [cx - 14, headY - 36], [cx, headY - 56], [cx + 14, headY - 36], [cx + 28, headY - 50], [cx + 28, headY - 24]]);
    ink(g, l.headColor);
  }
  g.restore();
}

/**
 * Christ and heavenly beings: a clearly human figure in white, radiating light. Christ has no facial detail
 * (CLAUDE.md, style bible). Arms a little open, as one who invites.
 */
function paintDivine(g: CanvasRenderingContext2D, id: string) {
  const cx = FIG_W / 2;
  const white = '#fffdf6', soft = '#f3ead6', line = 'rgba(176, 140, 80, 0.75)';
  const stroke = (fill: string) => {
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = line;
    g.lineJoin = 'round';
    g.stroke();
  };
  roundBlob(g, [[cx - 46, 150], [cx + 46, 150], [cx + 60, 490], [cx - 60, 490]]);
  stroke(white);
  for (const s of [-1, 1]) {
    // A mantle over the shoulders.
    roundBlob(g, [[cx + s * 6, 144], [cx + s * 56, 158], [cx + s * 64, 440], [cx + s * 26, 430], [cx + s * 16, 210]]);
    stroke(soft);
    // Open arms, palms forward.
    g.beginPath();
    g.moveTo(cx + s * 42, 165);
    g.lineTo(cx + s * 96, 268);
    g.lineTo(cx + s * 78, 280);
    g.lineTo(cx + s * 30, 200);
    g.closePath();
    stroke(white);
    g.beginPath();
    g.arc(cx + s * 90, 282, 10, 0, Math.PI * 2);
    stroke(soft);
  }
  // The head: a soft shape of light.
  g.beginPath();
  g.ellipse(cx, 92, 36, 40, 0, 0, Math.PI * 2);
  stroke('#fff8e6');
  g.beginPath();
  g.moveTo(cx - 38, 104);
  g.bezierCurveTo(cx - 44, 40, cx + 44, 40, cx + 38, 104);
  g.bezierCurveTo(cx + 46, 150, cx + 30, 160, cx + 26, 150);
  g.bezierCurveTo(cx + 34, 110, cx - 34, 110, cx - 26, 150);
  g.bezierCurveTo(cx - 30, 160, cx - 46, 150, cx - 38, 104);
  stroke(soft);
  if (id === 'jesus-christ') return;
  // Angels and other messengers have a light, simple face.
  g.beginPath();
  g.ellipse(cx, 100, 24, 28, 0, 0, Math.PI * 2);
  stroke('#fff8e6');
  g.fillStyle = g.strokeStyle = 'rgba(120, 90, 50, 0.7)';
  for (const s of [-1, 1]) g.fillRect(cx + s * 9 - 2, 95, 4, 5);
  g.beginPath();
  g.arc(cx, 106, 9, 0.25 * Math.PI, 0.75 * Math.PI);
  g.stroke();
}
