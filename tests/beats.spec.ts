// Beats (Phase 2, milestone 1): N3 plays as five scenes. Next steps through them before the next step,
// figures persist and move between beats, and the last beat flies to the tents in the Valley of Lemuel.
import { expect, test } from '@playwright/test';

test('N3 steps through its beats, the last one on another stage', async ({ page }) => {
  await page.goto('/?step=n3-plates-of-brass');
  await page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });
  await expect(page.getByTestId('beat-card')).toContainText('Scene 1 of 5');
  await expect(page.getByTestId('beat-caption')).toContainText('the lot fell upon Laman');
  await expect.poll(() => page.evaluate(() => window.__app!.state().openStage), { timeout: 30_000 }).toBe('jerusalem');
  await expect.poll(() => page.evaluate(() => !!window.__app!.elementScreen('laman')), { timeout: 30_000 }).toBe(true);

  // Next goes to the next beat of the same step, not the next step.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('beat-card')).toContainText('Scene 2 of 5');
  expect(await page.evaluate(() => window.__app!.state().stepId)).toBe('n3-plates-of-brass');
  await expect.poll(() => page.evaluate(() => !!window.__app!.elementScreen('angel')), { timeout: 30_000 }).toBe(true);

  // Night falls for the third beat.
  await page.getByRole('button', { name: 'Next' }).click();
  expect(await page.evaluate(() => window.__app!.state().lighting)).toBe('night');

  // The fifth beat plays at the tents: the camera flies there and that stage opens.
  await page.getByRole('button', { name: 'Scene 5: Back at the tents' }).click();
  await expect(page.getByTestId('beat-caption')).toContainText('protected my sons');
  await expect.poll(() => page.evaluate(() => window.__app!.state().openStage), { timeout: 60_000 }).toBe('valley-of-lemuel');
  await expect.poll(() => page.evaluate(() => !!window.__app!.elementScreen('lehi')), { timeout: 30_000 }).toBe(true);

  // Next after the last beat moves on to the next step.
  await page.getByRole('button', { name: 'Next' }).click();
  await expect.poll(() => page.evaluate(() => window.__app!.state().stepId)).not.toBe('n3-plates-of-brass');
});

// Milestone 3: the vision frames. N1's throne-vision frame stands only in its second beat; N5's two frames
// stand for every beat.
test("N1's throne-vision frame stands in its second beat", async ({ page }) => {
  await page.goto('/?step=n1-lehis-vision&beat=2');
  await page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });
  await expect(page.getByTestId('beat-card')).toContainText('Scene 2 of 3');
  // The panel speaks in the record's own words: the chapters, then the beat's key verses in full.
  await expect(page.getByTestId('step-chapters')).toHaveText('1 Nephi 1');
  await expect(page.getByTestId('beat-verses')).toContainText('he saw One descending out of the midst of heaven');
  await expect.poll(() => page.evaluate(() => !!window.__app!.elementScreen('throne-vision')), { timeout: 30_000 }).toBe(true);

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByTestId('beat-card')).toContainText('Scene 3 of 3');
  await expect.poll(() => page.evaluate(() => !!window.__app!.elementScreen('throne-vision')), { timeout: 30_000 }).toBe(false);
});

test("N5's vision frames stand only in their beat", async ({ page }) => {
  await page.goto('/?step=n5-tree-of-life');
  await page.waitForFunction(() => window.__sceneReady === true && !!window.__app, null, { timeout: 90_000 });
  await expect.poll(() => page.evaluate(() => window.__app!.state().openStage), { timeout: 60_000 }).toBe('valley-of-lemuel');
  for (const [scene, shown, hidden] of [[1, 'frame-tree-of-life', 'frame-nephis-vision'], [4, 'frame-nephis-vision', 'frame-tree-of-life']] as const) {
    if (scene > 1) await page.getByRole('button', { name: /^Scene 4:/ }).click();
    await expect(page.getByTestId('beat-card')).toContainText(`Scene ${scene} of 4`);
    await expect.poll(() => page.evaluate((i) => !!window.__app!.elementScreen(i), shown), { timeout: 30_000 }).toBe(true);
    await expect.poll(() => page.evaluate((i) => !!window.__app!.elementScreen(i), hidden), { timeout: 30_000 }).toBe(false);
  }
});
