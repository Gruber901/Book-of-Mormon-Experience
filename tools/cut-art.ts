// Cuts the user's generated art (docs/art/prompts-batch-<n>.md) into the game's painted pop-ups.
//   npx tsx tools/cut-art.ts            processes every image in art-src/incoming/
//   npx tsx tools/cut-art.ts nephi.png  processes one
// For each image, art-src/sheets.yaml says what it holds. The tool keys out the flat green background,
// finds each sticker (a figure, object or set-piece inside its white border), orders them left to right and
// top row first, trims and sizes them, and writes WebP files to public/art/ plus public/art/manifest.json.
// The original moves to art-src/originals/. The image work runs in the installed Chrome through Playwright
// (canvas decoding and WebP encoding), so the project needs no image library.
import { chromium, type Browser } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { parse } from 'yaml';

const ROOT = join(import.meta.dirname, '..');
const INCOMING = join(ROOT, 'art-src', 'incoming');
const ORIGINALS = join(ROOT, 'art-src', 'originals');
const OUT = join(ROOT, 'public', 'art');
const MANIFEST = join(OUT, 'manifest.json');

type Sheet =
  | { kind: 'figure'; character: string; cells: string[] }
  | { kind: 'object'; cells: { object: string; variant: string }[] }
  | { kind: 'scenery'; scenery: string }
  | { kind: 'scenery'; cells: string[] }
  | { kind: 'ground'; scenery: string };
type Image = { src: string; w: number; h: number; looks?: 'left' | 'right' };
type Manifest = { figures: Record<string, Record<string, Image>>; objects: Record<string, Record<string, Image>>; scenery: Record<string, Image> };

/** Longest side, in pixels, by kind: figures stay sharp at the stage camera without wasting memory. */
const MAX_PX = { figure: 640, object: 512, scenery: 1024, ground: 1536 } as const;

const sheets: Record<string, Sheet> = parse(readFileSync(join(ROOT, 'art-src', 'sheets.yaml'), 'utf8'));
const manifest: Manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { figures: {}, objects: {}, scenery: {} };
const IMAGE = /\.(png|jpe?g|webp)$/i;
const files = process.argv.slice(2).length ? process.argv.slice(2) : existsSync(INCOMING) ? readdirSync(INCOMING).filter((f) => IMAGE.test(f)) : [];
if (!files.length) {
  console.log('No images in art-src/incoming/.');
  process.exit(0);
}

async function launch(): Promise<Browser> {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      /* try the next one */
    }
  }
  throw new Error('No installed Chrome or Edge found (this project never runs `playwright install`).');
}

// Runs in the page: decode, key, find stickers, crop, scale, encode. A string so tsx adds no helpers.
const CUT = `async ({ dataUrl, expected, maxPx }) => {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, W, H);
  const px = id.data;
  // Green screen: how much greener than red and blue a pixel is. Clear green is background; a thin band of
  // partly green pixels at the white border's edge becomes semi-transparent and loses its green cast.
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = px[i * 4], gr = px[i * 4 + 1], b = px[i * 4 + 2];
    const d = gr - Math.max(r, b);
    let a = d > 70 ? 0 : d < 25 ? 255 : Math.round(255 * (70 - d) / 45);
    if (d > 0 && a > 0) px[i * 4 + 1] = Math.max(r, b);
    px[i * 4 + 3] = a;
    solid[i] = a > 128 ? 1 : 0;
  }
  // Connected stickers (4-neighbour flood fill over the solid mask).
  const label = new Int32Array(W * H);
  const comps = [];
  const stack = new Int32Array(W * H);
  for (let start = 0; start < W * H; start++) {
    if (!solid[start] || label[start]) continue;
    const n = comps.length + 1;
    let sp = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, area = 0;
    stack[sp++] = start; label[start] = n;
    while (sp) {
      const p = stack[--sp];
      const x = p % W, y = (p - x) / W;
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && solid[p - 1] && !label[p - 1]) { label[p - 1] = n; stack[sp++] = p - 1; }
      if (x < W - 1 && solid[p + 1] && !label[p + 1]) { label[p + 1] = n; stack[sp++] = p + 1; }
      if (y > 0 && solid[p - W] && !label[p - W]) { label[p - W] = n; stack[sp++] = p - W; }
      if (y < H - 1 && solid[p + W] && !label[p + W]) { label[p + W] = n; stack[sp++] = p + W; }
    }
    comps.push({ n, x0, y0, x1, y1, area });
  }
  // Keep the stickers, not specks: anything under 1% of the biggest is noise.
  const biggest = Math.max(0, ...comps.map((k) => k.area));
  let found = comps.filter((k) => k.area > biggest * 0.01);
  if (found.length !== expected) return { error: 'found ' + found.length + ' stickers, expected ' + expected };
  // Rows: sort by the middle's height, start a new row when a sticker's middle is below the row's bottom.
  found.sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1));
  const rows = [];
  for (const k of found) {
    const row = rows[rows.length - 1];
    if (row && (k.y0 + k.y1) / 2 < Math.max(...row.map((r) => r.y1))) row.push(k);
    else rows.push([k]);
  }
  found = rows.flatMap((r) => r.sort((a, b) => a.x0 - b.x0));
  g.putImageData(id, 0, 0);
  const out = [];
  for (const k of found) {
    const pad = 4;
    const x0 = Math.max(0, k.x0 - pad), y0 = Math.max(0, k.y0 - pad), x1 = Math.min(W - 1, k.x1 + pad), y1 = Math.min(H - 1, k.y1 + pad);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    // Only this sticker: clear pixels of any neighbour inside the box.
    const crop = g.getImageData(x0, y0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = label[(y + y0) * W + x + x0];
      if (l && l !== k.n) crop.data[(y * w + x) * 4 + 3] = 0;
    }
    const cc = document.createElement('canvas');
    cc.width = w; cc.height = h;
    cc.getContext('2d').putImageData(crop, 0, 0);
    const s = Math.min(1, maxPx / Math.max(w, h));
    const oc = document.createElement('canvas');
    oc.width = Math.round(w * s); oc.height = Math.round(h * s);
    const og = oc.getContext('2d');
    og.imageSmoothingQuality = 'high';
    og.drawImage(cc, 0, 0, oc.width, oc.height);
    out.push({ w: oc.width, h: oc.height, data: oc.toDataURL('image/webp', 0.9) });
  }
  return { out };
}`;

const browser = await launch();
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
let failed = 0;
for (const file of files) {
  const stem = basename(file, extname(file));
  const sheet = sheets[stem];
  const path = existsSync(file) ? file : join(INCOMING, file);
  if (!sheet) {
    console.error(`${file}: not in art-src/sheets.yaml (name the file as its prompt says)`);
    failed++;
    continue;
  }
  // Scenery sheets hold one set-piece (`scenery`) or several (`cells`); a ground mat is one big piece.
  const cells = 'scenery' in sheet ? [sheet.scenery] : sheet.cells;
  const mime = /\.png$/i.test(file) ? 'image/png' : /\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg';
  const dataUrl = `data:${mime};base64,${readFileSync(path).toString('base64')}`;
  const res = (await page.evaluate(`(${CUT})(${JSON.stringify({ dataUrl, expected: cells.length, maxPx: MAX_PX[sheet.kind] })})`)) as
    | { error: string }
    | { out: { w: number; h: number; data: string }[] };
  if ('error' in res) {
    console.error(`${file}: ${res.error}. Check the background is flat green and the stickers don't touch.`);
    failed++;
    continue;
  }
  res.out.forEach((o, i) => {
    const bytes = Buffer.from(o.data.split(',')[1], 'base64');
    // `old`: the entry being replaced, whose hand-set `looks` (the way the figure faces) a re-cut keeps.
    const write = (dir: string, name: string, old?: Image): Image => {
      mkdirSync(join(OUT, dir), { recursive: true });
      writeFileSync(join(OUT, dir, `${name}.webp`), bytes);
      return { src: `${dir}/${name}.webp`, w: o.w, h: o.h, ...(old?.looks && { looks: old.looks }) };
    };
    const cell = cells[i];
    if (sheet.kind === 'figure' || (typeof cell === 'string' && cell.includes(':'))) {
      // A cell `<character>:<pose>` is a figure on any sheet, and overrides a figure sheet's character.
      const [ch, pose] = (cell as string).includes(':') ? (cell as string).split(':') : [(sheet as { character: string }).character, cell as string];
      (manifest.figures[ch] ??= {})[pose] = write('figures', `${ch}-${pose}`, manifest.figures[ch]?.[pose]);
    } else if (sheet.kind === 'object') {
      const { object, variant } = sheet.cells[i];
      (manifest.objects[object] ??= {})[variant] = write('objects', `${object}-${variant}`);
    } else {
      const name = 'scenery' in sheet ? sheet.scenery : sheet.cells[i];
      manifest.scenery[name] = write('scenery', name, manifest.scenery[name]);
    }
  });
  if (path.startsWith(INCOMING)) {
    mkdirSync(ORIGINALS, { recursive: true });
    renameSync(path, join(ORIGINALS, basename(path)));
  }
  console.log(`${file}: ${res.out.length} cut (${cells.map((c) => (typeof c === 'string' ? c : `${c.object}:${c.variant}`)).join(', ')})`);
}
await browser.close();
mkdirSync(OUT, { recursive: true });
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
process.exit(failed ? 1 : 0);
