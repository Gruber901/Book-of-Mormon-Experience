// The vision's layout rules (docs/vision.md, rules 2, 3, 4 and 6), checked on every built beat once its
// build-up settles: every figure in frame, at a readable size, uncovered by panels, name tags and portals,
// and turned toward what it `faces`. A failure lists every problem in the beat, so one run shows them all.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type { LayoutItem, Rect } from '../src/dev/TestHooks';

const index = JSON.parse(readFileSync('public/data/index.json', 'utf8'));
const beats: { url: string; name: string }[] = [
  ...index.steps.filter((s: any) => s.beats?.length).flatMap((s: any) => s.beats.map((_: unknown, i: number) => ({ url: `step=${s.id}&beat=${i + 1}`, name: `${s.id} ${i + 1}` }))),
  ...index.portals.filter((p: any) => p.beats?.length).flatMap((p: any) => p.beats.map((_: unknown, i: number) => ({ url: `portal=${p.id}&beat=${i + 1}`, name: `${p.id} ${i + 1}` }))),
];

/** Smallest on-screen height (CSS px, 1280×800) at which a figure reads as a person, and a prop as a thing. */
const MIN_FIGURE = 40;
const MIN_OBJECT = 24;
/** A figure hidden more than this share behind a portal counts as covered. */
const COVERED = 0.4;
/** Two set pieces whose boxes share more than this share of the smaller one hide each other. */
const HIDDEN = 0.35;

const area = (r: Rect) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
const meet = (a: Rect, b: Rect): Rect => ({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });
const covers = (a: Rect, b: Rect) => area(meet(a, b)) / Math.max(1, Math.min(area(a), area(b)));
/** Whether a figure's face (the middle of its top tenth; paintings have clear margins) is under a rect. */
const onFace = (f: Rect, r: Rect) => {
  const x = (f.x0 + f.x1) / 2, y = f.y0 + (f.y1 - f.y0) / 10;
  return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
};
/** Two figures standing on each other: their middles within a quarter figure across and their feet close. */
const stacked = (a: Rect, b: Rect) => {
  const w = Math.min(a.x1 - a.x0, b.x1 - b.x0), h = Math.min(a.y1 - a.y0, b.y1 - b.y0);
  return Math.abs(a.x0 + a.x1 - b.x0 - b.x1) / 2 < w / 4 && Math.abs(a.y1 - b.y1) < h / 3;
};

async function settled(page: Page) {
  await page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });
  await page.waitForTimeout(6000); // pieces appear one by one; still boxes before then check an empty stage
  // The build-up and camera are done when the boxes stop moving.
  let last = '';
  await expect
    .poll(async () => {
      const now = JSON.stringify(await page.evaluate(() => window.__app!.layout().map((e) => [e.id, Math.round(e.box.x0), Math.round(e.box.y1)])));
      const same = now === last;
      last = now;
      return same;
    }, { timeout: 60_000, intervals: [1000] })
    .toBe(true);
}

for (const beat of beats) {
  test(`layout: ${beat.name}`, async ({ page }) => {
    await page.goto(`/?${beat.url}`);
    await settled(page);
    const items: LayoutItem[] = await page.evaluate(() => window.__app!.layout());
    const panels: Rect[] = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid$="-card"], [data-testid="info-panel"], [data-testid="flashback-banner"]')]
        .map((e) => e.getBoundingClientRect())
        .filter((b) => b.width && b.height)
        .map((b) => ({ x0: b.left, y0: b.top, x1: b.right, y1: b.bottom })),
    );
    const vw = page.viewportSize()!;
    const screen = { x0: 0, y0: 0, x1: vw.width, y1: vw.height };
    const figures = items.filter((e) => e.type === 'cutout');
    const problems: string[] = [];
    const tall = (e: LayoutItem) => Math.round(e.box.y1 - e.box.y0);

    for (const e of items.filter((e) => ['cutout', 'crowd', 'object', 'portal'].includes(e.type ?? ''))) {
      if (covers(e.box, screen) < 0.8) problems.push(`${e.id} is out of frame`);
      if (e.type === 'cutout' && tall(e) < MIN_FIGURE) problems.push(`${e.id} is ${tall(e)} px tall (figures ≥ ${MIN_FIGURE})`);
      if (e.type === 'object' && tall(e) < MIN_OBJECT) problems.push(`${e.id} is ${tall(e)} px tall (objects ≥ ${MIN_OBJECT})`);
    }
    for (const f of figures) {
      if (panels.some((p) => onFace(f.box, p))) problems.push(`a panel covers ${f.id}'s face`);
      for (const o of items) {
        if (o === f) continue;
        if (o.type === 'portal' && covers(f.box, o.box) > COVERED) problems.push(`portal ${o.id} covers ${f.id}`);
        if (o.type === 'cutout' && o.id < f.id && stacked(f.box, o.box)) problems.push(`${f.id} and ${o.id} stand on each other`);
        if (o.tags.some((t) => onFace(f.box, t))) problems.push(`${o.id}'s name covers ${f.id}'s face`);
      }
    }
    // Rule 4: a set piece hidden behind another (the gold ore behind a tent, N11).
    const sets = items.filter((e) => e.type === 'scenery');
    sets.forEach((a, i) => sets.slice(i + 1).forEach((b) => covers(a.box, b.box) > HIDDEN && problems.push(`${a.id} and ${b.id} hide each other`)));
    // Rule 4: a pop-up card fits on screen (the Liahona card ran off the top).
    const card = page.locator('[data-testid="story-popup"]');
    const popup = (await card.count()) ? await card.boundingBox() : null; // boundingBox alone waits for a card
    if (popup && (popup.y < 0 || popup.y + popup.height > vw.height)) problems.push('the pop-up card runs off screen');
    const tags = items.flatMap((e) => e.tags.map((t) => ({ id: e.id, t })));
    tags.forEach((a, i) => tags.slice(i + 1).forEach((b) => covers(a.t, b.t) > 0.2 && problems.push(`the names of ${a.id} and ${b.id} overlap`)));
    for (const e of items.filter((e) => e.faces)) {
      const t = items.find((o) => o.id === e.faces);
      if (!t) continue;
      const right = (t.box.x0 + t.box.x1) / 2 > (e.box.x0 + e.box.x1) / 2;
      if (e.looks.some((l) => l !== right)) problems.push(`${e.id} looks away from ${e.faces}`);
    }
    expect(problems, `layout problems in ${beat.name}`).toEqual([]);
  });
}

// The mini map (milestone 4b): a dot inside a stage and inside the dream, the New World map there, a toggle, and a
// click back to the globe.
test('mini map', async ({ page }) => {
  await page.goto('/?step=n3-plates-of-brass&beat=1');
  await settled(page);
  await expect(page.getByTestId('minimap-dot')).toHaveText('Jerusalem');
  await expect(page.getByTestId('minimap-card')).toHaveAttribute('data-map', 'old');
  await page.getByRole('button', { name: 'Hide map' }).click();
  await expect(page.getByTestId('minimap-card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show map' }).click();
  await page.goto('/?step=n11-the-promised-land&beat=1');
  await expect(page.getByTestId('minimap-card')).toHaveAttribute('data-map', 'new');
  await page.goto('/?portal=tree-of-life&beat=1');
  await settled(page);
  await expect(page.getByTestId('minimap-dot')).toHaveText(/— in vision$/);
  await page.getByTestId('minimap-card').click({ position: { x: 120, y: 60 } });
  await expect.poll(() => page.evaluate(() => [window.__app!.state().portal, window.__app!.state().openStage, window.__app!.view().distanceKm > 1000]), { timeout: 20_000 }).toEqual([null, null, true]);
});
