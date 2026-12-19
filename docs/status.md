# Status and next steps

_Last updated 2026-12-19, during Phase 2 (milestone 3 built; waiting for the user's test on their second laptop). Read this first when starting a session, and update it when you finish._

## Documents
- [../CLAUDE.md](../CLAUDE.md): the project's purpose, which every scene, summary and design choice should serve. Commands and conventions.
- [architecture.md](architecture.md): the module map, the data flow, loading and level of detail, and how to extend the engine.
- [authoring.md](authoring.md): how to add moments, dioramas, teachings and journeys, use placement mode, and write summaries.
- [decisions.md](decisions.md): every notable decision so far, with its reason.
- [storyboard.md](storyboard.md): the decided story layout (108 steps), the timeline rules, teachings, genealogy, vision portals and the visit of Christ. It wins where it differs from the plan.
- [geography.md](geography.md): the New World's constraints from the text, the map and the coordinates.
- [style-bible.md](style-bible.md): palette, lighting, outlines, cutout rules, the depiction of Christ and angels, violence implied.
- [plan.md](plan.md): the approved technical plan (stack, data model, LOD, roadmap).
- [first-build-session.md](first-build-session.md): the brief the first build session followed.
- [screenshots/](screenshots/): reference images (`npm run screenshots`).

## Done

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

### Known gaps and rough edges
- **Night and other moment lighting** tint the grade; at night dioramas light their windows, but there is no darker sky or moonlight yet.
- **Only the N3 cast has authored looks**; everyone else gets a look filled in from group and roles. Author looks as each diorama is built.
- **Natural pieces** (the cave, rocks) are still plain blobs, and objects (the plates, the Liahona) are still primitives.
- **Key verses** exist for 16 of the 49 teachings (mostly 1 Nephi and 3 Nephi); the rest have summaries but empty `keyVerses`, so their cards skip level 2.
- **Terrain**: the New World silhouette is still a little "two-blob"; the east-jungle edge is nearly straight; the Nephi highlands read dark.
- **Performance** was measured only in the desktop preview pane (capped at 30 fps, about 28 draw calls and 445k triangles at region zoom). Check on a mid-range laptop.
- **No stage unloading** (an LRU) yet; it matters once there are many dioramas.
- **The coda (X1–X3) is placeholder cards.** The morph works (`?morph=1`, or `M` in dev) but isn't driven by the coda's steps yet.

## Next: Phase 2, the 1 Nephi release (started 2026-12-17)
The plan was settled in an interview with the user on 2026-12-17. The full brief is [phase-2-session.md](phase-2-session.md), and the decisions are in [decisions.md](decisions.md) under "Phase 2 planning". In short:

1. **Engine:** fix the ground flicker near Jerusalem, stage unloading, several moments per stage, **beats** (including beats on another stage), per-beat poses, and **painted pop-up art** from `public/art/`.
2. **N3 rebuilt** (a 1.5× wider, less crowded Jerusalem, Laban's compound and treasury, the plates of brass as a real object, bigger figures in action poses, a new cave), then **stop for the user's approval**.
3. **N1, N2, N5, N9, N11** as dioramas with beats.
4. **The Tree of Life portal.**
5. After those, if time allows: N4, N6, N7, N8, N10; Nephi's vision; night sky and animation; the family tree and Follow the Plates.

**Art:** the user generates the main cast and key objects with ChatGPT (Nano Banana before 2026-12-17) from prompt files (`docs/art/prompts-batch-<n>.md`; batch 1 is N3) and drops them in `art-src/incoming/`.

### Progress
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
- **Next, after approval:** milestone 3 (N1, N2, N5, N9, N11).
- **Milestone 3 is built and awaiting the user's test on their second laptop** (2026-12-19). [milestone-3-handoff.md](milestone-3-handoff.md) has been carried out:
  - **Batch 2 and 3 art is cut and in the game**: the painted tents, altar and ground mat; Lehi, Nephi, Laman, Lemuel, Sam and Sariah's new poses; six townspeople; six beasts; the forge, ore, timber, field and fruit tree; Nephi's plates.
  - **The camp**: the altar shrunk to waist height, and the river now runs through the mat's own painted stream (in from the west, out the east edge, south to the Red Sea).
  - **N1, N2, N3 and N5** retaken with the art; all read well.
  - **N9 (Bountiful)**: four beats, the seashore, the forge and the mocking, "I am thy brother" before the ship's frame, and the finished ship at the water. The sea runs along the stage's south side as `sea` pieces.
  - **N11 (the promised land)**: four beats, the landing with the ship on the west sea, the seeds with the beasts and ore at the forest edge, Nephi's plates, and his witness that the God of Israel "yieldeth himself... as a man" (1 Ne 19:10). The location moved to the drawn west shore (decisions.md).
  - New e2e tests for N1's and N5's frames; new reference shots for N1, N2, N5, N9 and N11. `npm test`, `tsc -b`, `vite build` and all 7 Playwright tests pass.
  - **Still to do:** the user's test on the second laptop, then their approval. Nephi has no own `walk` or `listen` painting (they borrow `carry-tools` and `ponder`). The pad at Bountiful shows a thin sandy band between the `sea` pieces and the globe's sea in wide views.
- **Next, after approval:** milestone 4, the Tree of Life portal (see [phase-2-session.md](phase-2-session.md)).
