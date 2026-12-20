# Milestone 4 handoff: feedback on the Tree of Life dream

_Written 2026-12-20, after commit 9406bbe. Next session: take the user's feedback on the dream and fix it. Write their list into this file as it comes, then tick items off._

## Where things live
- The scenes, poses, crowds and cameras: `content/portals/tree-of-life.yaml`. The symbols' cards (and their `from` scene) are at its top.
- The island and set-pieces: `src/portal/DreamWorld.tsx`. Layout constants `TREE`, `BUILDING`, `GULF` are [east, north] metres. `Painted` places a scenery painting as a camera-facing billboard (`width` × `PIECE_SCALE` 4 = metres): tree 16, building 30 (lifted 25 m), spring 10 (at the gulf head, `fade` blends its foot into the river). Hover tag heights are in `symbolTop`.
- The gulf is a Catmull curve through `GULF` points `[e, n, halfWidth, floorY]`: its head is behind the tree near the surface, and it slopes to `-DEPTH`. The field top is cut around it (`fieldShape`); the bed, water (scrolling), rod (12 m up), hills, tufts and stones, forbidden paths (`FORBIDDEN`), mist and sea clouds, and the sky dome are all in DreamWorld.tsx. Its textures are canvases drawn from the palette (`canvasTex`).
- A crowd with `along: [e, n]` is strung in a line from its offset (StandeeCrowd only).
- Pose cells per sheet: `art-src/sheets.yaml` (batch 4 at the end); new poses and their fallbacks in `src/data/poses.ts`.

## Judgement calls the user may want changed
- The "Partaking of the fruit" crowd is 4, not 10: it has only one pilgrim painting (`pilgrim-fruit-1`). More fruit-eaters would need new art or a mix of groups.
- Pilgrim crowds repeat faces (1–3 paintings per group). Crowds take art in turn; there is no per-person flip.
- Scene 1: man in white `stand` (caption is "stood before me"), Lehi `walk-dark`. His `lead` and `beckon` poses are unused so far.
- Scene 3: Sariah, Sam and Nephi `partake` (8:16); their `lost` and `hold-rod` poses are unused, as is Lehi's beckon-from-afar wording.
- The tree glow sprite draws first (`renderOrder -1`) so it shines around the painting; brighter in the last scene.
- The river, rod, path, forbidden paths and mist are still code shapes.

## The user's feedback (2026-12-20)
- [x] All scenes: tilt the camera down to look more straight at the characters.
- [x] 1/7: the river gorge needs more detail (rough sketch now) and should start further back, behind the tree, then come down.
- [x] 1/7: the island surface is one flat colour; make it more realistic.
- [x] 3/7: the spring painting must blend seamlessly into the code riverbed.
- [x] 3/7: the tree's glow should reach further.
- [x] 4/7: the rod of iron iron-coloured and raised higher off the ground.
- [x] 4/7: crowds more spread out, less clumped.
- [x] 4/7: remove the brown lines across the path.
- [x] 4/7: the mist of darkness should look like cloud, not transparent rectangles.
- [x] 5/7: lower the great and spacious building a little.
- [x] 6/7: no duplicate characters near the tree.
- [x] General: the horizon around the island needs mist or detail, not one flat colour.

### Agreed plan (grilled with the user, 2026-12-20)
- **Camera:** lower, near eye level (about 30–40° above the horizon), figures face-on.
- **Gorge:** its head is just behind the tree (north-east), and the spring sits near the surface. The bed slopes down to the full 40 m depth by mid-island. It gets jagged rims, rock strata on the walls and slowly flowing water (no boulders).
- **River:** recoloured to the spring painting's dark grey-brown (filthy water, 1 Ne 12:16). The painting's bottom fades into it (`PaintedFlat fade`, done).
- **Ground:** a mottled painted-grass texture, gentle hills in the open field only (the path, the tree area, the gorge rims and anywhere people stand stay flat), and scattered tufts and stones.
- **Sky:** pale cloud puffs around the island (dim grey in scene 1) plus a sky gradient dome.
- **Mist of darkness:** a dark, drifting bank of cloud puffs.
- **Forbidden paths:** keep them, redrawn as winding dirt paths that branch off and fade into the mist.
- **Rod:** iron-grey and a little metallic, at about waist height (12 m) on posts.
- **Crowds:** the rod and path crowds are strung along a line (a small engine change); the others get bigger discs and trimmed counts.
- **Building:** lift 40 → 25 m. **Glow:** about 65% wider (brighter in the last scene), light reaching 500 m.
- **6/7 at the tree:** Sariah, Sam, Nephi and one fruit pilgrim, so no repeated faces.

## Checking
- Seven scene screenshots into one sheet: a Playwright script that visits `?portal=tree-of-life&beat=1..7`, waits for `window.__sceneReady` plus 6 s, and screenshots at 1280×800 (run from inside the repo so `@playwright/test` resolves; Chrome channel). Then `npx tsx tools/contact-sheet.ts docs/screenshots/m4-dream-sheet.png <shots>`.
- `npx playwright test tests/portal.spec.ts` covers entering, the tree's card and leaving.
