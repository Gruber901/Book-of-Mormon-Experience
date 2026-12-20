// Milestone 4: the Tree of Life opens as a world of its own. Clicking N5's cloud goes in; the dream's
// symbols open cards in the record's own words; leaving returns to N5's next scene. Next on N5's first
// scene also goes in, and a vision not built yet shows a card instead.
import { expect, test, type Page } from '@playwright/test';

const ready = (page: Page) => page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });
const portal = (page: Page) => page.evaluate(() => window.__app!.state().portal);

async function clickElement(page: Page, id: string) {
  await expect.poll(() => page.evaluate((i) => window.__app!.elementScreen(i), id), { timeout: 30_000 }).not.toBeNull();
  const p = await page.evaluate((i) => window.__app!.elementScreen(i), id);
  await page.mouse.click(p!.x, p!.y);
}

test('the Tree of Life: enter by the cloud, open a symbol, leave to N5', async ({ page }) => {
  await page.goto('/?step=n5-tree-of-life');
  await ready(page);
  await expect.poll(() => page.evaluate(() => window.__app!.state().openStage), { timeout: 60_000 }).toBe('valley-of-lemuel');
  await page.waitForTimeout(3000); // the scene pops up
  await clickElement(page, 'frame-tree-of-life');
  await expect.poll(() => portal(page), { timeout: 10_000 }).toBe('tree-of-life');
  await expect(page.getByTestId('portal-card')).toContainText('Scene 1 of 7');
  await expect(page.getByTestId('beat-caption')).toContainText('dressed in a white robe');

  await page.getByRole('button', { name: /^Scene 2:/ }).click();
  await page.waitForTimeout(3500); // the camera moves to the tree
  await clickElement(page, 'symbol-tree');
  await expect(page.getByTestId('selection-card')).toContainText('Behold the Lamb of God');

  await page.getByRole('button', { name: 'Leave the dream' }).click();
  await expect.poll(() => portal(page), { timeout: 10_000 }).toBeNull();
  await expect(page.getByTestId('beat-card')).toContainText('Scene 2 of 4');
});

test('Next on N5 goes into the dream; Next past its end comes back', async ({ page }) => {
  await page.goto('/?portal=tree-of-life&beat=7');
  await ready(page);
  await expect.poll(() => portal(page)).toBe('tree-of-life');
  await expect(page.getByTestId('beat-verses')).toContainText('it is the love of God');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.poll(() => portal(page), { timeout: 10_000 }).toBeNull();
  expect(await page.evaluate(() => window.__app!.state().stepId)).toBe('n5-tree-of-life');

  await page.getByRole('button', { name: /^Scene 1:/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.poll(() => portal(page), { timeout: 10_000 }).toBe('tree-of-life');
});

test("Nephi's vision is not open yet: its cloud shows a card", async ({ page }) => {
  await page.goto('/?step=n5-tree-of-life&beat=4'); // Nephi ponders beside it
  await ready(page);
  await expect.poll(() => page.evaluate(() => window.__app!.state().openStage), { timeout: 60_000 }).toBe('valley-of-lemuel');
  await page.waitForTimeout(3000);
  await clickElement(page, 'frame-nephis-vision');
  await expect(page.getByTestId('selection-card')).toContainText('opens in a later release');
  expect(await portal(page)).toBeNull();
});
