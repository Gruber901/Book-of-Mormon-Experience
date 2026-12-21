// Takes the reference screenshots in docs/screenshots/ from a running dev server.
//   npm run dev            (in another terminal)
//   npm run screenshots    (or: tsx tools/screenshots.ts [base-url] [name-filter])
// Uses the installed Chrome (or Edge) through Playwright; it never downloads a browser.
import { chromium, type Browser } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
// SHOT_DIR and SHOT_QUERY take one ad-hoc shot (named by the filter) somewhere else, for work in progress.
const OUT = process.env.SHOT_DIR ?? join(ROOT, 'docs', 'screenshots');
const BASE = process.argv[2] ?? 'http://localhost:5173';
const FILTER = process.argv[3];

/** name → query string (see src/urlState.ts). */
export const SHOTS: Record<string, string> = {
  'globe-old-world': 'lat=24&lon=30&d=14000',
  'globe-new-world': 'lat=10&lon=-82&d=12000',
  'region-new-world': 'lat=7.9&lon=-89.3&d=4000&tilt=30',
  'region-zarahemla': 'lat=5.5&lon=-89.3&d=1100&tilt=50',
  'region-arabia': 'lat=24&lon=42&d=2600&tilt=30',
  'era-golden-ad100': 'lat=10&lon=-80&d=11000&year=100',
  'era-cool-ad350': 'lat=10&lon=-80&d=11000&year=350',
  'era-darkness-ad34': 'lat=10&lon=-80&d=11000&year=34&light=darkness',
  'morph-real-americas': 'lat=15&lon=-85&d=9000&morph=1&year=1827',
  'diorama-n1-vision': 'step=n1-lehis-vision&beat=2',
  'diorama-n2-altar': 'step=n2-into-the-wilderness&beat=2',
  'diorama-n3-jerusalem': 'step=n3-plates-of-brass',
  'diorama-n5-tree-of-life': 'step=n5-tree-of-life',
  'diorama-n9-ship-frame': 'step=n9-the-ship&beat=3',
  'diorama-n9-ship': 'step=n9-the-ship&beat=4',
  'diorama-n11-landing': 'step=n11-the-promised-land&beat=1',
  'diorama-n11-seeds': 'step=n11-the-promised-land&beat=2',
  'tour-590bc-lehis-trail': 'step=n10-the-crossing&lat=10&lon=10&d=13000',
  'tour-n3-from-region': 'step=n3-plates-of-brass&lat=26&lon=38&d=1800&tilt=25',
  // Last: the quality setting persists in localStorage.
  'quality-low': 'lat=5.5&lon=-89.3&d=1100&tilt=50&quality=low',
};

async function launch(): Promise<Browser> {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    } catch {
      /* try the next one */
    }
  }
  throw new Error('No installed Chrome or Edge found (this project never runs `playwright install`).');
}

mkdirSync(OUT, { recursive: true });
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const TIMES = process.env.SHOT_TIMES?.split(',').map(Number);
const shots = process.env.SHOT_QUERY ? { [FILTER ?? 'shot']: process.env.SHOT_QUERY } : SHOTS;
for (const [name, query] of Object.entries(shots)) {
  if (FILTER && !name.includes(FILTER)) continue;
  await page.goto(`${BASE}/?${query}`);
  await page.waitForFunction(() => (window as { __sceneReady?: boolean }).__sceneReady === true, null, { timeout: 60_000 });
  // SHOT_TIMES=0,1500,6000: shots that many ms after the scene is ready, to see a build-up as it plays (/scene-review).
  if (TIMES) {
    const t0 = Date.now();
    for (const t of TIMES) {
      await page.waitForTimeout(Math.max(0, t - (Date.now() - t0)));
      await page.screenshot({ path: join(OUT, `${name}-${String(t).padStart(5, '0')}.png`) });
      console.log(join(OUT, `${name}-${String(t).padStart(5, '0')}.png`));
    }
    continue;
  }
  // Wait for the terrain tiles to finish streaming in, then for the look, the morph and the pop-up to settle.
  await page
    .waitForFunction(() => {
      const t = (window as { __app?: { terrain(): { wanted: number; inFlight: number } } }).__app?.terrain();
      return !!t && t.wanted === 0 && t.inFlight === 0;
    }, null, { timeout: 60_000, polling: 250 })
    .catch(() => console.warn(`${name}: terrain still streaming`));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  console.log(join(OUT, `${name}.png`));
}
await browser.close();
