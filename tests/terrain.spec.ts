// The ground must not flicker while zooming into a city (Phase 2, milestone 1). The user saw the land
// around Jerusalem flash as the city loaded: one missing fine tile made the whole region fall back to a
// level-2 tile for a few frames, and every wheel tick culled edge tiles with last frame's camera.
// This zooms in with the wheel and checks, frame by frame, that the drawn tiles only ever get finer.
import { expect, test } from '@playwright/test';

type Frame = { keys: string[]; d: number };

test('zooming into Jerusalem never coarsens or drops the ground', async ({ page }) => {
  await page.goto('/?lat=31.778&lon=35.235&d=2500&tilt=35&year=-599');
  await page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });
  await page
    .waitForFunction(() => {
      const t = window.__app!.terrain();
      return t.wanted === 0 && t.inFlight === 0;
    }, null, { timeout: 90_000, polling: 250 })
    .catch(() => {});
  // A plain function body as a string: tsx's helpers don't exist in the page.
  await page.evaluate(`(() => {
    const w = window;
    w.__app.recordTerrain(true);
    w.__frames = [];
    function tick() {
      if (!w.__app.terrain().record) return;
      w.__frames.push({ keys: w.__app.terrain().keys, d: w.__app.view().distanceKm });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })()`);
  await page.mouse.move(640, 400);
  for (let i = 0; i < 45; i++) {
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(3000);
  const frames = (await page.evaluate(`(() => { window.__app.recordTerrain(false); return window.__frames; })()`)) as Frame[];
  expect(await page.evaluate(() => window.__app!.state().openStage)).toBe('jerusalem');

  const parse = (k: string) => k.split('/').map(Number) as [number, number, number, number];
  const problems: string[] = [];
  const goneAt = new Map<string, number>();
  for (let i = 1; i < frames.length; i++) {
    const prev = new Set(frames[i - 1].keys);
    const cur = new Set(frames[i].keys);
    // A tile that vanishes and is back within a few frames is a hole that flashed.
    for (const k of prev) if (!cur.has(k)) goneAt.set(k, i);
    for (const k of cur) if (!prev.has(k) && goneAt.has(k) && i - goneAt.get(k)! <= 3) problems.push(`frame ${i}: ${k} flashed out`);
    const removed = [...prev].filter((k) => !cur.has(k)).map(parse);
    for (const a of [...cur].filter((k) => !prev.has(k))) {
      const [face, level, x, y] = parse(a);
      // A tile that replaces a finer one under it is the ground getting coarser while zooming in.
      if (removed.some(([f, l, rx, ry]) => f === face && l > level && rx >> (l - level) === x && ry >> (l - level) === y))
        problems.push(`frame ${i} (${frames[i].d.toFixed(1)} km): ${a} replaced finer tiles`);
    }
  }
  expect(frames.length).toBeGreaterThan(100);
  expect(problems.slice(0, 10)).toEqual([]);
});
