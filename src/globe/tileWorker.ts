// A tile-baking worker (src/globe/TerrainTiles.tsx keeps a small pool). It rebuilds the Surface from the
// raw data-map bytes once, then bakes tiles on request and transfers their arrays back.
import { buildTile, type TileKey } from './tiles';
import { Surface, type StageSite } from './surface';
import { DataMap, type Box } from './worldData';

type MapMsg = { box: Box; w: number; h: number; data: Uint8ClampedArray };
export type WorkerInit = { type: 'init'; globe: MapMsg; real: MapMsg; detail: MapMsg; stages: StageSite[] };
export type WorkerBuild = { type: 'build'; key: string; tile: TileKey };

let surface: Surface | null = null;
const map = (m: MapMsg) => new DataMap(m.box, m.w, m.h, m.data);

self.onmessage = (e: MessageEvent<WorkerInit | WorkerBuild>) => {
  const msg = e.data;
  if (msg.type === 'init') {
    surface = new Surface({ globe: map(msg.globe), real: map(msg.real), detail: map(msg.detail) }, msg.stages);
    return;
  }
  if (!surface) return;
  const { arrays, center } = buildTile(surface, msg.tile);
  (self as unknown as Worker).postMessage({ key: msg.key, arrays, center }, [arrays.pos.buffer, arrays.pos2.buffer, arrays.col.buffer, arrays.col2.buffer, arrays.hh.buffer, arrays.nrm.buffer, arrays.nrm2.buffer]);
};
