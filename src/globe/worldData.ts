// Loads the data maps written by tools/build-world-map.ts (public/world/) and samples them on the CPU.
// R = land relief (0 = water, 1..255 land), G = distance from the coast over water (0..oceanKm), B = biome.
import { LinearFilter, NoColorSpace, Texture } from 'three';
import type { LatLon } from './geo';

export type Box = { lat0: number; lat1: number; lon0: number; lon1: number };
export type WorldMeta = { globe: Box; detail: Box; oceanKm: number };
export type Lines = { coast: [number, number][][]; coastReal: [number, number][][]; americas: [number, number][][]; rivers: [number, number][][]; newWorldRivers: [number, number][][] };

export class DataMap {
  private tex: Texture | null = null;
  constructor(
    readonly box: Box,
    readonly w: number,
    readonly h: number,
    readonly data: Uint8ClampedArray,
    private readonly image: ImageBitmap | HTMLImageElement | null = null,
  ) {}

  /** The map as a GPU texture (main thread only; tile workers only sample the data). */
  get texture(): Texture {
    if (!this.tex) {
      const t = new Texture(this.image!);
      t.colorSpace = NoColorSpace;
      t.minFilter = LinearFilter; // no mipmaps: biome and distance values must not blur together
      t.magFilter = LinearFilter;
      t.generateMipmaps = false;
      // ImageBitmaps ignore flipY, so textures keep image order: shaders sample v = (lat1 - lat) / (lat1 - lat0).
      t.flipY = false;
      t.needsUpdate = true;
      this.tex = t;
    }
    return this.tex;
  }

  contains({ lat, lon }: LatLon) {
    return lat >= this.box.lat0 && lat <= this.box.lat1 && lon >= this.box.lon0 && lon <= this.box.lon1;
  }

  private px({ lat, lon }: LatLon): [number, number] {
    const b = this.box;
    return [((lon - b.lon0) / (b.lon1 - b.lon0)) * this.w - 0.5, ((b.lat1 - lat) / (b.lat1 - b.lat0)) * this.h - 0.5];
  }

  private at(x: number, y: number, c: number) {
    // Wrap longitude on the full globe; clamp everything else.
    const wraps = this.box.lon1 - this.box.lon0 >= 360;
    x = wraps ? ((x % this.w) + this.w) % this.w : Math.min(this.w - 1, Math.max(0, x));
    y = Math.min(this.h - 1, Math.max(0, y));
    return this.data[(y * this.w + x) * 4 + c];
  }

  /** Bilinear sample of a channel, 0..255. */
  sample(p: LatLon, c: 0 | 1 | 2): number {
    const [fx, fy] = this.px(p);
    const x = Math.floor(fx), y = Math.floor(fy), tx = fx - x, ty = fy - y;
    const a = this.at(x, y, c), b = this.at(x + 1, y, c), d = this.at(x, y + 1, c), e = this.at(x + 1, y + 1, c);
    return (a * (1 - tx) + b * tx) * (1 - ty) + (d * (1 - tx) + e * tx) * ty;
  }

  /** Nearest sample of a channel (for categories such as the biome). */
  nearest(p: LatLon, c: 0 | 1 | 2): number {
    const [fx, fy] = this.px(p);
    return this.at(Math.round(fx), Math.round(fy), c);
  }

  /** Relief 0..1 at a point; negative over water (so the sea floor drops away from the coast). */
  relief(p: LatLon): number {
    const [fx, fy] = this.px(p);
    const x = Math.floor(fx), y = Math.floor(fy), tx = fx - x, ty = fy - y;
    const v = (xx: number, yy: number) => {
      const r = this.at(xx, yy, 0);
      return r > 0 ? r / 255 : -0.02 - this.at(xx, yy, 1) / 255 / 20;
    };
    return (v(x, y) * (1 - tx) + v(x + 1, y) * tx) * (1 - ty) + (v(x, y + 1) * (1 - tx) + v(x + 1, y + 1) * tx) * ty;
  }
}

async function loadMap(url: string, box: Box): Promise<DataMap> {
  const blob = await (await fetch(url)).blob();
  // No premultiplication or color conversion: the channels are data, not color.
  const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  return new DataMap(box, bitmap.width, bitmap.height, data, bitmap);
}

export type World = { meta: WorldMeta; globe: DataMap; real: DataMap; detail: DataMap; lines: Lines };

let pending: Promise<World> | null = null;
/** Loads the world once; every caller shares the same promise. */
export function loadWorld(base = '/world/'): Promise<World> {
  pending ??= (async () => {
    const meta: WorldMeta = await (await fetch(`${base}meta.json`)).json();
    const [globe, real, detail, lines] = await Promise.all([
      loadMap(`${base}globe.png`, meta.globe),
      loadMap(`${base}globe-real.png`, meta.globe),
      loadMap(`${base}detail.png`, meta.detail),
      fetch(`${base}lines.json`).then((r) => r.json() as Promise<Lines>),
    ]);
    return { meta, globe, real, detail, lines };
  })();
  return pending;
}
