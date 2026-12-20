# Milestone 4 handoff: feedback on the Tree of Life dream

_Written 2026-12-20, after commit 9406bbe. Next session: take the user's feedback on the dream and fix it. Write their list into this file as it comes, then tick items off._

## Where things live
- The scenes, poses, crowds and cameras: `content/portals/tree-of-life.yaml`. The symbols' cards (and their `from` scene) are at its top.
- The island and set-pieces: `src/portal/DreamWorld.tsx`. Layout constants `TREE`, `BUILDING`, `GULF` are [east, north] metres. `Painted` places a scenery painting as a camera-facing billboard (`width` × `PIECE_SCALE` 4 = metres): tree 16, building 30 (lifted 40 m), spring 11 (at the gulf floor, `-DEPTH`). Hover tag heights are in `symbolTop`.
- Pose cells per sheet: `art-src/sheets.yaml` (batch 4 at the end); new poses and their fallbacks in `src/data/poses.ts`.

## Judgement calls the user may want changed
- The "Partaking of the fruit" crowd is 4, not 10: it has only one pilgrim painting (`pilgrim-fruit-1`). More fruit-eaters would need new art or a mix of groups.
- Pilgrim crowds repeat faces (1–3 paintings per group). Crowds take art in turn; there is no per-person flip.
- Scene 1: man in white `stand` (caption is "stood before me"), Lehi `walk-dark`. His `lead` and `beckon` poses are unused so far.
- Scene 3: Sariah, Sam and Nephi `partake` (8:16); their `lost` and `hold-rod` poses are unused, as is Lehi's beckon-from-afar wording.
- The tree glow sprite draws first (`renderOrder -1`) so it shines around the painting; brighter in the last scene.
- The river, rod, path, forbidden paths and mist are still code shapes.

## Checking
- Seven scene screenshots into one sheet: a Playwright script that visits `?portal=tree-of-life&beat=1..7`, waits for `window.__sceneReady` plus 6 s, and screenshots at 1280×800 (run from inside the repo so `@playwright/test` resolves; Chrome channel). Then `npx tsx tools/contact-sheet.ts docs/screenshots/m4-dream-sheet.png <shots>`.
- `npx playwright test tests/portal.spec.ts` covers entering, the tree's card and leaving.
