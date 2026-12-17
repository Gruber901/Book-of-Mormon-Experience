// Biome indices stored in the B channel of the world data maps (tools/build-world-map.ts).
// Colors live in the style bible (docs/style-bible.md) and src/style/palette.ts.
export const BIOME = {
  water: 0,
  desert: 1,
  steppe: 2,
  hills: 3,
  fields: 4,
  forest: 5,
  jungle: 6,
  jungleHighland: 7,
  mountain: 8,
  snow: 9,
  sand: 10,
  valley: 11,
  tundra: 12,
} as const;

export type BiomeName = keyof typeof BIOME;
export const BIOME_COUNT = 13;
