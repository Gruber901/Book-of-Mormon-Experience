// The architecture kit in the scene. Kit elements are built as painted geometry (src/stage/pieces.ts,
// src/stage/builder.ts) and merged: every kit piece of a stage without a hotspot becomes one mesh, one
// draw call, drawn by the kit material (src/stage/kitMaterial.ts). Pieces with hotspots get a mesh of
// their own so they can be clicked. toon() remains for standees, objects and crowds.
import { Color, DataTexture, Matrix4, MeshToonMaterial, NearestFilter, RedFormat, type BufferGeometry } from 'three';
import type { ElementT } from '../data/schema';
import { isKitPiece } from '../data/kit-pieces';
import { Builder } from './builder';
import { PIECE_BUILDERS } from './pieces';
import { kitMaterial } from './kitMaterial';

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

/** The one kit material, shared by every diorama. */
export const KIT_MATERIAL = kitMaterial();

/** A stable number from an element id, so each piece's variations never change between visits. */
export function seedOf(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h >>> 0) % 100000;
}

type KitEl = Extract<ElementT, { type: 'kit' }>;

/**
 * Builds kit elements into one geometry in the stage's local frame (metres; x east, y up, z south).
 * `delays` gives each element's pop-up delay in seconds. With `local`, the element sits at the origin
 * (for a mesh placed by its own group).
 */
export function buildKit(elements: { el: KitEl; delay: number }[], local = false): BufferGeometry {
  const b = new Builder();
  for (const { el, delay } of elements) {
    if (!isKitPiece(el.piece)) continue;
    b.delay = delay;
    // A piece drawn along a path (a river, a shoreline) is built in the stage frame, path in metres.
    if (el.path) {
      PIECE_BUILDERS[el.piece as keyof typeof PIECE_BUILDERS](b, { color: el.color, seed: seedOf(el.id), path: el.path, width: el.width });
      continue;
    }
    const at: [number, number, number] = local ? [0, 0, 0] : [el.offset[0], el.up, -el.offset[1]];
    b.with({ at, rotY: local ? 0 : (-el.rotation * Math.PI) / 180, scale: PIECE_SCALE * (local ? 1 : el.scale) }, () =>
      PIECE_BUILDERS[el.piece as keyof typeof PIECE_BUILDERS](b, { color: el.color, seed: seedOf(el.id), variant: el.variant }),
    );
  }
  return b.geometry();
}

export const IDENTITY = new Matrix4();
