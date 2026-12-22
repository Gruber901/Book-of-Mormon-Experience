# History

What has been built, oldest first. The current state and next steps are in [status.md](status.md).

### Phase 0 (foundations)
Scaffold; scripture parsed from Gutenberg #17 (6,604 verses in 239 chapters); refs and years with tests; the content build.

### Phase 1 (the first build session)
- **Data model v2**: stages and moments, chronicle cards, teachings, vision portals, record-keeper chains, journeys, families stored as parents and spouses. Reading order and flashback banners are derived. A chapter-coverage check and a word-for-word quotation check run in the content build.
- **All 108 storyboard steps** with years, refs and summaries; 67 locations, 38 stages, 138 characters (including the whole Jaredite line), 22 journeys, 49 teachings, 7 vision portals. Every chapter is covered.
- **The New World**: geography written up from the text with refs, drawn as `content/world/newworld.geojson`, and checked by tests (neck width, the Sidon's course, travel times).
- **The world map build**: globe, real-Americas and New World detail data maps, coastlines and rivers, all generated in code from Natural Earth and hand-made relief.
- **The style bible and the storybook globe**: low-poly toon terrain, the banded toon ocean, ink coastlines, an atmosphere rim, one post-process pass (edges, grade, grain), canvas labels that fade by rank, era lighting (golden, cool from AD 201, the darkness at AD 34), the X1 morph to the real Americas, and a quality toggle.
- **The engine skeleton**: the store, a camera rig with fly-to and zoom tiers, tested tangent-frame math, the step-based scrubber (era bands, scroll ticks, the AD 34 star, the year label, keyboard), the tour (Previous, Play, Next; reading or chronological order; flashback banners), the info panel (moment card, verses from the per-book files, teaching cards with three levels), stage markers by appearance, journeys drawn up to the current time, and stage loading.
- **One reference diorama, N3 at Jerusalem**: the walled city from primitive kit pieces, placeholder standees, hotspots, the teaching banner and the pop-up fade-in.
- **First feedback round**: cities drawn 10× larger, dioramas set on level pads in the land (no tile), a quadtree terrain that gains detail as you zoom (workers, ocean in the shader), painted kit pieces in one merged mesh per stage, a denser Jerusalem (`houses` blocks), lamplit windows at night, and painted standees from character `look`s (the N3 cast has authored looks). Then: the New World land drawn 1.6× larger (authored at true size), and full terrain detail only in the story lands.
- **Dev tools**: placement mode (`P`), URL views, `npm run screenshots`, r3f-perf (`?perf`), and the Playwright smoke test (the app loads; 590 BC shows Lehi's trail; zooming into Jerusalem loads N3; clicking the house of Laban opens 1 Ne 3–4).

## Phase 2: the 1 Nephi release (started 2026-12-17)
- **Milestone 1 (engine) is done** (2026-12-17):
  - The ground flicker is fixed, with a regression test.
  - Stage memory is bounded.
  - Beats work, including beats on another stage.
  - Per-beat poses work.
  - Painted pop-ups and the cutter (`tools/cut-art.ts`) are in.
  - **Batch 1 art is cut and in the game.**
  - N3 already plays as five beats on today's Jerusalem layout, with the painted cast, plates and cave.
- **Still open from milestone 1:** stage tag declutter and the night sky are in milestone 7. N1 is still a card (milestone 3).
- **Milestone 2 (N3 rebuild) is approved by the user and pushed** (2026-12-17). Later feedback was folded in: scenes land closer, and the camp tents are large enough to walk into.
  - Jerusalem is 1.5× wider with half the houses.
  - Laban's compound and treasury are in.
  - The cave scene has room between figures.
  - Names show on hover or click, and figures stand on shadows instead of bases.
  - The camp waits for batch 2 art (`docs/art/prompts-batch-2.md`: tents, the altar and a painted ground mat).
  - Night beats don't darken the scene yet (milestone 7).
- **The painted land** (2026-12-17, from user feedback at the Valley of Lemuel; awaiting the user's look): trails painted onto the ground, smooth-lit slopes with warm light and cool shadow, colour drift, darker hollows, blended biome edges, coasts that slope up from the sea, and wider pad blends. See decisions.md, "The painted land". **Images are now generated with ChatGPT**, not Nano Banana.
  - Still rough: the sea's shallow band shows a rectangular edge near the Gulf of Aqaba (the detail map's box), and the three trails between Jerusalem and the valley run side by side.
- **Milestone 3 is built** (2026-12-19), from [archive/milestone-3-handoff.md](archive/milestone-3-handoff.md):
  - **Batch 2 and 3 art is cut and in the game**: the painted tents, altar and ground mat; Lehi, Nephi, Laman, Lemuel, Sam and Sariah's new poses; six townspeople; six beasts; the forge, ore, timber, field and fruit tree; Nephi's plates.
  - **The camp**: the altar shrunk to waist height, and the river now runs through the mat's own painted stream (in from the west, out the east edge, south to the Red Sea).
  - **N1, N2, N3 and N5** retaken with the art; all read well.
  - **N9 (Bountiful)**: four beats, the seashore, the forge and the mocking, "I am thy brother" before the ship's frame, and the finished ship at the water. The sea runs along the stage's south side as `sea` pieces.
  - **N11 (the promised land)**: four beats, the landing with the ship on the west sea, the seeds with the beasts and ore at the forest edge, Nephi's plates, and his witness that the God of Israel "yieldeth himself... as a man" (1 Ne 19:10). The location moved to the drawn west shore (decisions.md).
  - New e2e tests for N1's and N5's frames; new reference shots for N1, N2, N5, N9 and N11. `npm test`, `tsc -b`, `vite build` and all 7 Playwright tests pass.
- **Milestone 4b, the mini map** (2026-12-20): `src/ui/MiniMap.tsx` and two regional pictures, `public/world/minimap-old.png` and `minimap-new.png` (built by `tools/build-world-map.ts` in the palette's biome colours and sea bands). A dot and name on the step's place, in a vision where the dreamer is; the journey trails; toggle, resize and fly-out click. The layout suite (34 tests) and unit tests pass.
- **Milestone 3 feedback (N1, N2, N5, N9, N11) is fixed**, from the user's list in [milestone-3-feedback.md](milestone-3-feedback.md). All of it is done: the 11 scene fixes, cloudy vision portals, journey transitions along the trail, and scripture-first text (the panel prints each beat's key verses and the step's chapters; paraphrase gone from those five steps). Approved.
- **Scenes now appear one by one** (setting, then objects, then figures, 0.25 s apart), and N9's ship frame and ship build plank by plank.
- **The second milestone-3 review (12 items) is fixed** (section 2 of [milestone-3-feedback.md](milestone-3-feedback.md)), including the rule that a big stage is first seen whole while it builds.
- **The vision is written down and checked (2026-12-20):** [vision.md](vision.md) holds eight rules drawn from all earlier feedback, a per-scene checklist and a feedback ledger. The content build checks names against the text and counts paraphrase; `tests/layout.spec.ts` checks every beat's figures for frame, size, overlap and facing; figures take `faces: <id>` (N1, N2, N5, N11 converted); `/scene-review` shoots build-ups (`SHOT_TIMES`) and reviews them before the user sees a scene; `/vision-update` (also run by `/handoff`) reads new feedback with `tools/feedback.ts` and folds it into the vision.
- **Jerusalem's small houses are bigger (2026-12-21):** 13 single houses at `scale: 2` with taller doors (about 24 m against 28 m figures) replace the four tight blocks and four singles; one olive moved off the mockers. All 18 layout tests of N1–N4 pass before and after. Contact sheet `docs/screenshots/jerusalem-houses-sheet.png`. The user chose to leave Laban's and Ishmael's `house-large` doors (about 9–12 m) and bulk as they are, though they now look small beside them.
- **Scripture-first N3 is done (2026-12-21).** Every beat has its agreed `keyVerses` and a one-quote caption, figures face who they speak to, and the altar in the valley moved so tent 3 no longer hides it on beat 5. Beat 2 now shows only the brothers and the angel at the cave: Laban, the gold and silver (with their card) and the plates were out of frame and are removed (the user's choice). Its title still says "The treasure rejected, and the angel".
- **N4, Ishmael's family joins (1 Ne 7), is built with its batch 6 art (2026-12-21).** Six beats: the house of Ishmael, the company divided, Nephi bound and praying, the bands loosed, "I did frankly forgive them", and the thanks at Lehi's tent. All six pass the layout check. Contact sheet `docs/screenshots/m5-n4-sheet.png`.
- **Milestone 4, the Tree of Life dream, is built with its art (9406bbe, 2026-12-20). The user's 12 feedback items are built (2026-12-20): eye-level cameras, a detailed gulf from behind the tree, a textured field with hills, sky and cloud mist.** A second round of feedback is also built (2026-12-20): resizable and collapsible side panel and timeline, "The Wilderness" (was "The Wilderness Road"), N1–N3 scene fixes, N5's vision frames only in their own beat, and in the dream a cracked waste with drifting gloom, a 3 s walk to the tree, the river and gorge moved east with the family west of it, an even mist with cloudy edges, and a 1.5× building. N6 and N7 have no scene: a painted card with one verse rises over the place, then fades (`popup` on a moment). Batch 5 art ([prompts-batch-5.md](art/prompts-batch-5.md)) is cut (2026-12-20): the Liahona and broken bow cards, back-view pilgrims (`pilgrim-rod-1..6`, `pilgrim-lost-1..4`) and the family's `hold-rod` poses. The notes for that session are in [milestone-4-handoff.md](milestone-4-handoff.md). `?portal=tree-of-life&beat=n` opens a scene directly; contact sheet `docs/screenshots/m4-dream-sheet.png`.
- **Milestone 4b, the mini map, is built (2026-12-20):** bottom right above the timeline, a gold dot and name for the step's place ("— in vision" inside a dream), a "Hide map" button, a corner handle to resize it, and a click that flies out to the region (leaving a vision first). After the user's first look it is regional, not whole-world: the lands of the east, or the New World alone once the story is there, with the journey trails drawn as they grow. Pictures: `public/world/minimap-old.png` and `minimap-new.png` from `npm run build:world` (bounds in `src/ui/miniMaps.ts`). Test: "mini map" in `tests/layout.spec.ts`; contact sheet `docs/screenshots/m4b-minimap-sheet.png`.
- **Dream symbols are clickable again (2026-12-20):** the tree's wide glow and the mist puffs' faded corners were catching every click, so the river, rod and building only ever showed the tree's card. The glow ignores the pointer and a puff counts only in its middle.
- **N9's cameras are at eye level (2026-12-21):** tilt 68–69 on all four beats, tents and trees spread out, beat 2 looking west along the shore; all four pass the layout check. Contact sheet `docs/screenshots/n9-eye-level-sheet.png`.
