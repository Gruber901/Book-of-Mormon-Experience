// The first build session's smoke test (docs/archive/first-build-session.md, Milestone 5).
import { expect, test, type Page } from '@playwright/test';

const ready = (page: Page) => page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });

declare global {
  interface Window {
    __sceneReady?: boolean;
  }
}

test('the app loads', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await ready(page);
  await expect(page.getByTestId('scrubber')).toBeVisible();
  await expect(page.getByTestId('info-panel')).toContainText('Another Testament of Jesus Christ');
  expect(errors).toEqual([]);
});

test("590 BC shows Lehi's trail", async ({ page }) => {
  await page.goto('/');
  await ready(page);
  // Step through the tour with the keyboard until the timeline reads 590 BC (through the dream on N5).
  for (let i = 0; i < 60; i++) {
    const label = await page.evaluate(() => document.querySelector('[data-testid=year-label]')?.textContent ?? null);
    if (label?.includes('590 BC')) break;
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(150);
  }
  await expect(page.getByTestId('year-label')).toContainText('590 BC');
  const journeys = await page.evaluate(() => window.__app!.visibleJourneys());
  expect(journeys).toContain('lemuel-to-bountiful');
  expect(journeys).toContain('lehis-ship');
});

test('zooming into Jerusalem loads N3, and clicking the house of Laban opens 1 Ne 3–4', async ({ page }) => {
  await page.goto('/?lat=31.778&lon=35.235&d=400&tilt=50&year=-599');
  await ready(page);
  // Zoom in with the mouse wheel until the stage opens.
  await page.mouse.move(640, 400);
  for (let i = 0; i < 40; i++) {
    const d = await page.evaluate(() => window.__app!.view().distanceKm);
    if (d < 5) break; // close enough to open the stage, with the whole city (and Laban's house, east of centre) on screen
    await page.mouse.wheel(0, -400);
    await page.waitForTimeout(60);
  }
  await expect.poll(() => page.evaluate(() => window.__app!.state().openStage)).toBe('jerusalem');
  await expect.poll(() => page.evaluate(() => window.__app!.elementScreen('laban-house'))).not.toBeNull();
  await page.waitForTimeout(1500); // let the pieces pop up

  const p = await page.evaluate(() => window.__app!.elementScreen('laban-house'));
  await page.mouse.click(p!.x, p!.y);
  const card = page.getByTestId('selection-card');
  await expect(card).toContainText('The house of Laban');
  await expect(card).toContainText('1 Ne. 3–4');
  await expect(card).toContainText('I will go and do the things which the Lord hath commanded');
});
