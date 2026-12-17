// The open stage's tile (set by StageLoader), so the camera can rest on it and placement mode can
// measure offsets from it. A plain module object: read it in frame loops, never in render.
export const openTile: { id: string | null; anchor: { lat: number; lon: number }; heightKm: number; radiusKm: number } = {
  id: null,
  anchor: { lat: 0, lon: 0 },
  heightKm: 0,
  radiusKm: 0,
};
