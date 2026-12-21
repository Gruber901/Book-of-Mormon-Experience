// Painted pop-up art (Phase 2 decision: people, key objects and set-pieces are painted 2D images).
// tools/cut-art.ts cuts the user's generated sheets into public/art/ and writes public/art/manifest.json;
// this module reads the manifest and loads the images as textures. Anything without a painting falls back
// to the code-painted standee (src/stage/figures.ts) or the kit piece of the same name.
import { poseDef } from '../data/poses';
import { useEffect, useState } from 'react';
import { SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { Lru } from '../util/lru';

/** `looks`: which way the painted figure looks (set by hand in the manifest; a re-cut drops it), so `faces` can turn it. */
export type ArtImage = { src: string; w: number; h: number; looks?: 'left' | 'right' };
export type ArtManifest = {
  /** character id → pose → image */
  figures: Record<string, Record<string, ArtImage>>;
  /** object id → variant → image (the variant "default" is used when an element names none) */
  objects: Record<string, Record<string, ArtImage>>;
  /** set-piece name → image */
  scenery: Record<string, ArtImage>;
};

const EMPTY: ArtManifest = { figures: {}, objects: {}, scenery: {} };
let manifest: ArtManifest = EMPTY;
let pending: Promise<ArtManifest> | null = null;

/** The manifest, loaded once (an app with no art yet gets an empty one). */
export function loadArtManifest(): Promise<ArtManifest> {
  pending ??= fetch('/art/manifest.json')
    .then((r) => (r.ok ? r.json() : EMPTY))
    .catch(() => EMPTY)
    .then((m: ArtManifest) => (manifest = { ...EMPTY, ...m }));
  return pending;
}

/** The manifest once loaded; until then (a frame or two) everything uses its fallback. */
export function useArtManifest(): ArtManifest {
  const [m, setM] = useState(manifest);
  useEffect(() => {
    let live = true;
    loadArtManifest().then((x) => live && setM(x));
    return () => {
      live = false;
    };
  }, []);
  return m;
}

export function figureArt(m: ArtManifest, character: string, pose: string | undefined): ArtImage | undefined {
  const poses = m.figures[character];
  if (!poses) return undefined;
  // A pose the sheet lacks takes the nearest painted pose (src/data/poses.ts `alt`), then the character's
  // standing painting or any of theirs, rather than mixing in a code-painted figure. A lying pose is the
  // exception: a standing painting would read wrong, so it falls to the code-painted figure on its side.
  if (pose && poses[pose]) return poses[pose];
  const def = poseDef(pose);
  for (const a of def?.alt ?? []) if (poses[a]) return poses[a];
  if (def?.lying) return undefined;
  return poses.stand || Object.values(poses)[0];
}

export function objectArt(m: ArtManifest, object: string, variant: string | undefined): ArtImage | undefined {
  const v = m.objects[object];
  return v ? (variant && v[variant]) || v.default || Object.values(v)[0] : undefined;
}

/**
 * Recently used textures. Older ones are disposed (their GPU memory freed); three uploads a disposed
 * texture again if a mesh still draws it, so eviction is never wrong, only slower.
 */
const textures = new Lru<string, Promise<Texture>>(64, (p) => p.then((t) => t.dispose()));
const loader = new TextureLoader();

export function artTexture(src: string): Promise<Texture> {
  let p = textures.get(src);
  if (!p) {
    p = loader.loadAsync(`/art/${src}`).then((t) => {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
    textures.set(src, p);
  }
  return p;
}

/** The texture for an image, or null while it loads (and when there is no image). */
export function useArtTexture(img: ArtImage | undefined): Texture | null {
  const [tex, setTex] = useState<{ src: string; t: Texture } | null>(null);
  useEffect(() => {
    if (!img) return;
    let live = true;
    artTexture(img.src)
      .then((t) => live && setTex({ src: img.src, t }))
      .catch(() => console.warn(`art: could not load ${img.src}`));
    return () => {
      live = false;
    };
  }, [img?.src]); // eslint-disable-line react-hooks/exhaustive-deps
  return img && tex?.src === img.src ? tex.t : null;
}
