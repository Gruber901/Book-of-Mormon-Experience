// The palette from docs/style-bible.md, taken from the chosen style board (docs/art/). Every color the
// renderer uses comes from here, so changing the look is one file.
import { BIOME, BIOME_COUNT } from '../globe/biomes';

export const PALETTE = {
  sand: '#e8d2a6',
  ochre: '#d9a441',
  terracotta: '#c8694a',
  olive: '#8fa05a',
  jungle: '#4e7f45',
  slate: '#8a8f96',
  riverTeal: '#3e9a9a',
  deepSea: '#2f5e86',
  parchment: '#f3e9d2',
  woolBrown: '#7a5b45',
  warmGold: '#d8b04a',
  softWhite: '#faf7f0',
  ink: '#3b2a1e',
} as const;

/** Terrain colors by biome index (src/globe/biomes.ts). */
export const BIOME_COLORS: string[] = (() => {
  const c: string[] = new Array(BIOME_COUNT).fill('#ff00ff');
  c[BIOME.water] = '#2c6f94';
  c[BIOME.desert] = '#e7c272';
  c[BIOME.steppe] = '#cdb46e';
  c[BIOME.hills] = '#9db35e';
  c[BIOME.fields] = '#d8bb5e';
  c[BIOME.forest] = '#62904a';
  c[BIOME.jungle] = '#4c9a4e';
  c[BIOME.jungleHighland] = '#3f7f5a';
  c[BIOME.mountain] = '#a9b0b8';
  c[BIOME.snow] = '#eef2f4';
  c[BIOME.sand] = '#ead3a0';
  c[BIOME.valley] = '#8db85a';
  c[BIOME.tundra] = '#a8ae8e';
  return c;
})();

/** Toon ocean bands, from the shore outward, with the distance (km) where each band starts. */
export const OCEAN_BANDS: { color: string; fromKm: number }[] = [
  { color: '#f3f8f2', fromKm: 0 }, // foam
  { color: '#8fd6cc', fromKm: 6 }, // shallows
  { color: '#3fb0b0', fromKm: 40 }, // coastal teal
  { color: '#2c82a8', fromKm: 160 }, // open sea
  { color: '#2f5e86', fromKm: 450 }, // deep
  { color: '#284f75', fromKm: 900 }, // abyss
];

/** People tints for territories and cutout accents (storyboard §5, layer 3). */
export const PEOPLE_COLORS: Record<string, string> = {
  israelite: '#c9a46a',
  nephite: '#3f6fa8',
  lamanite: '#b5543c',
  mulekite: '#8a6fb0',
  jaredite: '#7a5a9a',
  zoramite: '#a88a3a',
  'anti-nephi-lehi': '#5a9a7a',
  gadianton: '#4a4a52',
  ishmaelite: '#b08a5a',
  divine: '#fff6dc',
  other: '#8a8f96',
};

/** Era lighting: a warm or cool grade blended over the whole scene. */
export const MOODS = {
  neutral: { tint: '#fff4e0', strength: 0.08 },
  golden: { tint: '#ffd27a', strength: 0.32 },
  cool: { tint: '#a8b8d8', strength: 0.16 },
} as const;

export const hexToRgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
