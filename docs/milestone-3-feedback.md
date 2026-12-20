# Handoff: milestone 3 feedback session

_Written 2026-12-19. Built in `d5a84dd`; the user hasn't reviewed it yet. Read [status.md](status.md) first._

## What to show the user (open with `/?step=<id>&beat=<n>`, 1-based)
- `n1-lehis-vision` 1–3: the pillar of fire, Lehi on his bed with the throne-vision frame, the painted townspeople mocking.
- `n2-into-the-wilderness` 1–4 and `n5-tree-of-life` 1–4: the camp with the painted tents, mat and altar.
- `n9-the-ship` 1–4 (Bountiful) and `n11-the-promised-land` 1–4 (the landing): new this session.
- Reference shots of each are in `docs/screenshots/diorama-*.png`.

## Judgement calls the user may want to revisit
- The land of first inheritance moved from lon −93.05 to −93.42, onto the drawn west shore (decisions.md).
- In the camp, the code river now joins the mat's own painted stream. The altar is 6 m wide (waist high).
- In N9 beat 1 Nephi rejoices with his `stretch-hand` painting (the same one as beat 3). Nephi's `walk` and `listen` borrow `carry-tools` and `ponder`.
- N11 beat 4 is the Christ beat: Nephi reads to his family at dusk, with the caption from 1 Ne 19:10. Nothing of the Passion is shown.
- Ship and frame are at scale 2.2–2.5, about four figures long.

## The user's feedback (2026-12-19)
Tested from 600 BC through the reading order. Not approved yet; fix these, then show again.

**Scenes** (beat numbers are 1-based)
- [x] `n1-lehis-vision` 1: flip Lehi so he faces the pillar of fire.
- [x] `n1-lehis-vision` 2: replace the golden portal ring with a cloudy opening that blends smoothly out of the scene (all portals).
- [x] `n1-lehis-vision` 3: flip the mocking people so they face Lehi.
- [x] `n2-into-the-wilderness` 3: river wider and more curvy.
- [x] `n2-into-the-wilderness` 4: the river behind the two boys is chopped into pieces; make it one connected river.
- [x] `n5-tree-of-life` 2: flip Lehi so he faces the boys.
- [x] `n9-the-ship` 1: one seamless ocean (now three choppy blocks); default view must show the tents and trees.
- [x] `n9-the-ship` 2: default zoom too close.
- [x] `n9-the-ship` 3: Nephi bigger.
- [x] `n9-the-ship` 4: seamless ocean.
- [x] `n11-the-promised-land` 1: seamless ocean.
- [x] `n11-the-promised-land` 2: the garden stands upright; lay it flat on the ground.

**General**
- [x] Geographic transitions are too fast: the camera should travel along the drawn trail, so it reads as a journey.
- [x] Text: drop the paraphrased summaries. Almost all text should be the Book of Mormon's own words, with a few key verses in the side panel, and each step shows the chapters it covers (e.g. "1 Nephi 1:1–19" or "1 Nephi 1–3").

Text done 2026-12-19 for N1, N2, N5, N9 and N11: each beat prints 1–3 key verses in full (chosen with the user), the step shows its chapters, and the paraphrase is gone; beat titles stay as headings (`docs/screenshots/panel-key-verses-*.png`). N3, the hotspots and the teaching cards still paraphrase.

Scene fixes done 2026-12-19. The portal look followed the same day: every portal is now a soft cloud parting on light (`src/stage/VisionCloud.tsx`). Figures take `flip: true` to face the other way; rivers and shores are now one smooth `stream`/`sea` piece along a `path` (see authoring.md).

## Second review (2026-12-19), all done
- [x] N1 s1: arriving on a big stage, the camera first shows the whole stage building, then flies to the scene (`withOverview` in `src/state/actions.ts`, `then` on `CameraTarget`; general rule).
- [x] N2 s3: the hole behind the river. Terrain tiles on a stage pad were culled at the natural ground height, not the flattened one (`node()` in `src/globe/TerrainTiles.tsx`).
- [x] N3 s1: camera lower (tilt 60).
- [x] N3 s5: shadows and mats no longer show before their figure pops (`PopUp` hides the group until its turn).
- [x] Portal clouds smaller (`PortalFrame` radius 2.8 × piece scale, was 4).
- [x] N5 s4: Nephi moved clear of the portal.
- [x] N7, N8: no written summary; one beat each with key verses (1 Ne 16:23, 29; 16:34, 39).
- [x] N9 s1: the banner rises a fixed height in pixels above the speaker, clear of the people around.
- [x] N9 s4: the ship's floor is laid with the keel, so no hole shows while the planks go on.
- [x] N11 s1: wide view looking north (ship left, family centre, tents right). s2: animals 1.8× bigger. s4: Nephi faces his family.

## How to change things fast
- Placement is in `content/stages/*.yaml` (lasting things) and `content/moments/lehi-nephi/n*.yaml` (beats). Run `npm run build:content` after every yaml edit, or the app shows stale data.
- Figures are 7 m before scaling; a `scenery` element's `width` is in the same units (tent 34, altar 6, beast 5–11).
- `rotation` is degrees clockwise from north. A `sea` piece's water lies to its south at 0, so outward-facing pieces take rotation = −90 − θ, where θ is the outward angle from east. A `stream` runs north–south at 0.
- Camera `heading` is the direction looked: 180 looks south, 270 west. Set `at` 30–60 m to the screen's left of the subject, which the info panel covers.
- Painted figures point the way they're drawn (Nephi's `speak` points to screen-right and his `stretch-hand` to screen-left; the brothers' `mock` points right). To aim a gesture, move the person or set `flip: true`.

## Gotchas
- The Browser pane draws a blank canvas (no WebGL), so check scenes with `tools/screenshots.ts` (see status.md) and review several at once with `tools/contact-sheet.ts`.
- New World lat/lon in a URL must go through `enlargeNewWorld` (`src/globe/enlarge.ts`), or the camera lands kilometres off.
