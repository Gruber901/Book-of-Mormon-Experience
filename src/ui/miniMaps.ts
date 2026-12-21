// The mini map's two regional pictures (public/world/minimap-<id>.png, drawn by tools/build-world-map.ts):
// close enough that journey trails read, one for the Old World story and one for the New World.
export const MINI_MAPS = {
  old: { lat0: 12, lat1: 38, lon0: 27, lon1: 67 },
  new: { lat0: -6, lat1: 27, lon0: -100, lon1: -80 },
} as const;

export type MiniMapId = keyof typeof MINI_MAPS;

/** Width over height of a map as seen (longitude shrinks with latitude). */
export const aspectOf = (b: (typeof MINI_MAPS)[MiniMapId]) => ((b.lon1 - b.lon0) * Math.cos((((b.lat0 + b.lat1) / 2) * Math.PI) / 180)) / (b.lat1 - b.lat0);
