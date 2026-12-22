# Decisions

One line per notable decision, with the reason. Newest at the bottom of each section. Decisions marked "decided" in [storyboard.md](storyboard.md) are not repeated here.

## Data model (Milestone 1)
- **Years are stored as written** (600 BC = -600, no year 0), following `src/data/time.ts`; `plan.md` was corrected. Reason: authors copy years straight from the text, and `yearsBetween` handles the missing year 0.
- **A step is a Moment or a ChronicleCard**; both share `StepBase` (step number, year, order, refs, summary). Reason: the scrubber and the tour treat them the same, and only moments have stages and elements.
- **Moments may have no stage** if they give a `focus` point or a `journey` (ocean crossings). Diorama moments must have a stage. Reason: "Ocean journey" is not a place to build.
- **Stages point at a Location**, and their anchor defaults to its position. Reason: labels, journeys and stages share one set of coordinates.
- **Family relations store only `parents` and `spouses`**; children and siblings are derived (`src/data/relations.ts`). Reason: one-way storage can never contradict itself.
- **Record-keeper chains are their own type (`content/records/`)**, a list of handoffs with keeper, year, place and refs. Reason: "Follow the Plates" draws straight from it, and it is not a property of any one person.
- **Elements are a discriminated union** (`kit`, `cutout`, `crowd`, `object`, `portal`, `caption`) shared by stages and moments, with optional `range`, `states` and `hotspot`. Reason: one loader, one placement mode, and new element types are one schema entry plus one component.
- **Kit piece names are a fixed list** in `src/data/kit-pieces.ts`, checked by the build. Reason: a typo in content should fail the build, not render nothing.
- **Reading order sorts by each step's first ref**, ties broken by chronology. Reason: the storyboard says reading order is derived, never authored.
- **Flashback banners** appear on backward jumps of 2+ years and on forward jumps of 50+ years, with rounded figures ("about 80 years"). A step can override the text with `flashback`. Reason: small forward steps are just the story moving on.
- **Chapter coverage is a warning, not an error.** Reason: half-authored books should still build; the status doc tracks reaching zero.
- **Moment elements ship in the stage bundle** (`public/data/stages/<stage>.json`), keyed by moment. Reason: zooming into a stage loads everything it can show in one request.

## Content skeleton (Milestone 2)
- **108 steps, not 107**: the storyboard's tables list 108 numbered steps (C5a–e and C7a–c expand C5 and C7). All are authored.
- **Lehi's wilderness years follow the text, not the storyboard's rough years**: N6 597, N7 596, N8 595, N9 592 BC, because 1 Ne 17:4 says they sojourned eight years before reaching Bountiful.
- **A6 starts in 91 BC** (Alma 17:6, "in the first year of the judges"), **A12 is 74 BC** (the eighteenth year, Alma 35:13–16), and **A16 is 73 BC** (Alma 49:1, eleventh month of the nineteenth year); the storyboard's years were approximate.
- **Z9 (Helam) starts in 145 BC** and runs to 120 BC, so reading order shows the storyboard's "back again" flashback into Mosiah 23–24.
- **Words of Mormon (S12) is dated AD 385** in the Mormon & Moroni era: it is Mormon writing after Cumorah. Reading order still places it between Omni and Mosiah, which gives the storyboard's "forward ~500 years, then back".
- **Mormon's aside to the Gentiles (C8) is `undated`** and sits at AD 34 after the visit, where the text puts it.
- **J4 also covers Ether 5**, so every chapter is referenced; X2 cites Ether 5 too.
- **Coda cards (X1–X3) are placeholders** whose first ref is Moroni 10, so reading order keeps them at the very end. They are written once the user supplies the Joseph Smith source.
- **Cumorah and Ramah are one stage (`hill-ramah`)**, with states for the Jaredite camp, the ruins, the Nephite gathering and the aftermath (Ether 15:11; Morm 6:2). Reason: the text identifies them, and Z5's explorers find the same battlefield.
- **M7 is set on "a hill in the land northward"**: the text does not say where Moroni hid the plates, so the place is labelled as a storytelling choice.
- **The whole Jaredite line of Ether 1:6–32 is in the data** as characters with parents (and `descendsFrom` where the text says "descendant of"), so the Jaredite ladder is derived, not drawn.
- **Location ids that would clash with a character get a prefix** (`city-of-gideon`, `land-of-helam`, `land-of-amulon`), because entity ids are shared.
- **One-year steps back get no flashback banner** unless the step authors one: they are two threads of the same season.
- **Every quotation in content is checked word for word** against the verse text by `tools/check-quotes.ts`, which runs as part of `npm run build:content`.
- **Lineage notes stay inside the text**: no traditions the Book of Mormon does not state (e.g. Ishmael's tribe).

## Geography and world map (Milestone 3)
- **The New World is a hand-drawn interpretation**, placed in the Americas' longitude band at Central America's scale (0.6°–21°N), and every place carries `interpreted: true`. Reason: the text gives relative geography only; the coda's morph shows the real coastline, so the map never claims to be real.
- **Every placement follows a constraint in `docs/geography.md`**, and `src/data/geography.test.ts` checks the key ones (neck width, the Sidon's flow and banks, north and south of the strip and the neck, travel times, coastal places). Reason: later edits should fail a test, not drift from the text.
- **The relief is hand-made, not a DEM.** The Old World comes from Natural Earth outlines (public domain) plus hand-placed ridges, plateaus and biome masks (`content/world/old-world-relief.json`); the New World from shapes in `newworld.geojson`. Reason: no elevation data with a clean license was reachable, and the storybook look wants simplified, readable relief anyway.
- **The map is built in code** (`tools/build-world-map.ts`) into data PNGs: R = height, G = distance to the ocean (0–1200 km), B = biome index. Reason: one texture drives displacement, flat biome colors and the ocean's depth bands, and the build is deterministic.
- **The New World gets a detail patch** (1024×1536 over 1°S–23°N, 97°–81°W) on top of the 2048×1024 globe. Reason: the Book of Mormon lands are small, and the camera spends most of its time there.
- **Coastlines are roughened by deterministic midpoint displacement** at build time. Reason: the authored coast stays simple to edit, and the render still has a natural edge.
- **The Sidon flows north into a bay of the north shore**, rising in the narrow strip near Manti (Alma 16:6; 22:27–29).
- **Some places moved to fit travel times**: Helam is about 295 km from Zarahemla (twelve days with flocks), Ammonihah about 100 km north of Melek (three days), Jershon on the coast just south of Bountiful (Alma 27:22).
- **`public/world/` is generated and gitignored**; `npm run build` and `npm run dev` build it when it is missing.

## Globe and art direction (Milestone 4)
- **The style bible (`docs/style-bible.md`) and `src/style/palette.ts` are the one source of colors.** Every shader reads the palette; changing the look is one file plus the doc.
- **One kilometre is one unit**, and the globe's sea level has radius 6371. Positions on the globe come from `src/globe/geo.ts` (+y north, lon 0 on +x, east toward -z). Stage contents use a local east/up/south frame in metres (`stageMatrix`), so kit pieces need no globe math, and Three.js computes model-view matrices in double precision, which keeps metre-scale dioramas steady at 6371 km from the origin.
- **No logarithmic depth buffer**: the camera rig sets near and far every frame from its altitude (`clipPlanes`). Reason: postprocessing's depth-based edges work with a normal depth buffer, and the ratio stays within 24-bit precision from 0.15 km to 32,000 km.
- **Terrain is baked on the CPU** from the data PNGs into non-indexed geometry (one flat biome color per facet; normals from screen-space derivatives). Each vertex carries both the imagined and the real-Americas position and color, so the X1 morph is one uniform. The detail patch dissolves out with a dither as the base globe dissolves in.
- **Toon shading is relative to the ground**: the ramp is applied to a facet's tilt toward the light compared with flat ground, plus a gentle whole-sphere term and a slight brightening with height. Reason: plain N·L on a sphere draws concentric bands across the globe.
- **The key light follows the view** (upper left, toward the viewer), so the visible side is always sunlit like a board on a table. There is no night side.
- **Relief is exaggerated about 4×** (`RELIEF_KM = 34` for a relief of 1.0). Reason: at region zoom real relief is invisible.
- **The biome channel is majority-filtered at build time** (two 3×3 passes over land), so biomes read as painted patches rather than speckle.
- **One post-process pass** (`StorybookEffect`) does ink edges from depth, the era grade, the darkness, paper grain and a vignette. Low quality skips post-processing entirely and shows the grade and the darkness as DOM overlays; it also uses coarser terrain.
- **Era lighting**: golden (the visit of Christ and the Era of Peace) warms the grade and turns the atmosphere rim to gold; from AD 201 the look is cool and slightly desaturated (4 Ne 1:24–26); a moment with `lighting: darkness` (AD 34) takes the frame to near black, falling fast and lifting slowly. The rules live in `src/state/look.ts` with tests.
- **Labels are canvas-drawn sprites, not troika text.** Troika needs a font file, and shipping one would add a non-CC0 asset (the asset rule is CC0 or made by us). The sprites use the browser's own serif (Georgia, Palatino), keep a constant pixel size, fade by rank with altitude, hide past the horizon and declutter by priority. **Confirmed by the user (2026-12-16): keep canvas labels; no font file is shipped.**
- **Performance at region zoom** (high quality): about 28 draw calls and 445k triangles per frame (globe 196k, New World patch 115k, ocean 37k, lines). The budget is 150 calls and 500k triangles. The desktop preview pane caps at 30 fps in both quality modes, so a real check on a mid-range laptop is still to do.
- **Screenshots are reproducible**: `npm run screenshots` (with `npm run dev` running) writes `docs/screenshots/` through Playwright using the installed Chrome or Edge.

## Engine skeleton (Milestone 5)
- **One zustand store** (`src/state/store.ts`) holds the step, year, mode, order, selection, camera target, morph, quality, placement and the open stage. Frame-rate state (the live camera view, the open tile, the eased look) lives in plain module objects read inside `useFrame`, so the camera never re-renders React.
- **Going to a step is one action** (`goToStep` in `src/state/actions.ts`): it sets the time, the lighting and the camera target together, as the storyboard asks. `cameraFor` frames a diorama at its stage camera, a card-tier moment at region zoom, a journey-only moment by fitting its waypoints, and a chronicle card by its location or region.
- **Timeline logic is pure and tested** (`src/state/timeline.ts`): equal-width scrubber slots, era bands, tour neighbours, Play's dwell (+3 s with a teaching), stage appearance by year, and journeys drawn up to a time. Journey time is `year + t`; a step pins time to the end of its year, so its journey shows complete.
- **Finished journeys linger for 15 years, fading** (`TRAIL_MEMORY_YEARS`), so the family's whole trail is visible while it still matters (590 BC shows the road from Jerusalem to Bountiful and the ship setting out). `fadesOut: true` journeys disappear within a year.
- **The scrubber's arrow keys step through time; the global arrow keys step the tour** (reading or chronological order). Dragging changes time without flying; releasing flies (in Tour mode). Explore mode never moves the camera.
- **Dioramas are board-game tiles**: a thick beveled disc set into the terrain at the stage anchor, with the stage's base elements (filtered by appearance and range) and the current moment's elements, or the stage's most recent diorama moment when the current step is elsewhere. Elements pop up one after another when the camera comes within 12 km.
- **Pieces are drawn larger than life**: kit pieces at 4× (`PIECE_SCALE`), standees about twice that again (`FIGURE_M = 4` m before scaling). Offsets stay true metres. Reason: from the stage camera (about 600 m) life-size people are a few pixels tall. This is a board game, not a survey.
- **Placeholder standees are canvas-drawn silhouettes** in the people's tint with a white paper border and a wooden base; divine figures are white with a glow and no face, per the depiction rule. Swapping in painted art touches only `src/stage/Cutout.tsx`.
- **A teaching's banner appears automatically over its speaker** in the moment the teaching belongs to (`ElementView`), so authors don't repeat it in elements.
- **N3 shows the night of 1 Ne 4**: the city, the house of Laban and the treasury as hotspots, Nephi, Zoram, the plates of brass, and the brothers by the cavity of a rock outside the walls. Laban's death is not shown.
- **The stage camera rests on the open tile** (`src/stage/openTile.ts`), not the coarse terrain under it.
- **Tests reach the 3D scene through `window.__app`** (`src/dev/TestHooks.tsx`): visible journeys, element screen positions and the live view. Playwright uses the installed Chrome (`channel: 'chrome'`) and reuses the dev server on port 5173, because Vite 8 refuses a second dev server for the same project.
- **`npm test` builds the content first** (`pretest`), because the timeline tests read the built index.

## First feedback round (2026-12-17)
The user asked for bigger cities, scenes that fit into the map, terrain that gains detail as you zoom, and art closer to the boards in `docs/art/`.
- **Dioramas are drawn 10× larger than life on the globe** (`STAGE_SCALE` in `src/globe/geo.ts`): Jerusalem's stage is about 4.5 km across on a globe where 1 unit is 1 km. Reason: only the story's places matter, not true proportions, and at true size a city was a speck at region zoom. Content offsets stay in metres; the scale is applied once, in `stageMatrix`.
- **No tile under a diorama.** Each stage gets a level pad cut into the terrain (`src/globe/surface.ts`: the mean ground height around the anchor, flattened over 0.75 × the stage radius and blended back to the hills by 1.6×). Settled stages paint a ragged patch of packed earth around their buildings. The stage camera rests on the pad height.
- **The terrain is a quadtree that refines with zoom** (`src/globe/tiles.ts`, `TerrainTiles.tsx`): each cube face splits into 64 × 64-cell tiles down to level 13 (about 2 m cells), splitting when a cell would be more than 14 px on screen (20 px on low quality). Fine detail is band-limited fBm noise over the map relief, scaled by biome, so mountains get crags and plains stay gentle; zoomed out it is the same low-poly globe as before. Tiles are baked in a pool of Web Workers (`tileWorker.ts`); a parent draws until all four children are ready, and skirts hide cracks. Trees are baked into tiles from level 8 down.
- **The ocean is drawn in the terrain shader** where the height is below sea level, so coasts are exact at every level of detail and the ink coastline comes from the height's screen derivative. The separate ocean sphere and coastline meshes are gone (rivers remain as lines).
- **Kit pieces are built in code as painted geometry** (`src/stage/builder.ts`, `pieces.ts`) and drawn by one shader (`kitMaterial.ts`): a three-step toon ramp with warm light and cool shadow, procedural patterns (stone courses, plaster with cracks, wood grain, thatch, foliage, cloth stripes), ink on each face's edges, contact shadow near the ground, and windows that glow with lamplight at night. All kit pieces of a stage without a hotspot are merged into one mesh (one draw call), and they pop up in order through a shader uniform. Reason: the art boards are painted, ink-lined miniatures; primitives with flat toon colors could not get there, and hundreds of separate meshes cost too many draw calls. Glb models can still replace a piece later.
- **A `houses` kit piece** draws a seeded block of 5–7 houses with alleys, so a city reads as dense without hundreds of elements. Each element's variations are seeded by its id, so they never change between visits.
- **Standees are painted on a canvas from a character `look`** (`src/stage/figures.ts`; optional `look` in character YAML: build, skin, robe, tunic, mantle, sash, hair, beard, headwear, pose, held item, mood), after the "Board game character standees" sheet: big heads, simple kind faces, white sticker border, wooden base. Missing looks are filled from the character's group and roles. Christ and heavenly beings are painted white with no facial detail and a glow (the depiction rule). Standees are 7 m tall before the 4× piece scale, so they stand above the houses like game pieces.
- **The pad covers the whole stage and is not painted** (2026-12-17, after the user saw a green disc and land poking through the city): the pad flattens the full stage radius and keeps the land's own biome. Coarse tiles flatten a pad wider by about two of their cells, so their big facets can't rise through the city while finer tiles load. The diorama's ground never pops up, so it is there before the buildings rise.
- **Terrain never leaves a hole while zooming**: a tile stays until all four finer tiles are ready, and when a coarse tile was forgotten (zooming out), the finer tiles still in the cache fill in until it is rebuilt.
- **Place labels hide near an open stage**, where the stage's own tags take over.
- **The New World is drawn 1.6× larger than authored** (user decision, 2026-12-17; `src/globe/enlarge.ts`). Authors keep writing true distances (`docs/geography.md`, the travel-time tests); the world build enlarges `newworld.geojson` and the content build enlarges every New World lat/lon in its output (locations, stage anchors, journey waypoints, moment focus points) and New World regions' framing distance. The scale is exact over the whole landmass and eases back to none 3,400 km out, so ocean routes and the real world don't move. The detail map grew to 1536 × 2304 over 8°S–30°N, 103°–77°W to keep its resolution.
- **Full terrain detail only where the story happens** (user decision, 2026-12-17): the Old World from the tower to Bountiful (10°–42°N, 26°–64°E), the New World detail box, and 250 km around every stage. Elsewhere tiles stop at level 5 (about 5 km facets), so the rest of the globe stays low-poly however close the camera comes.

## Handoff (Milestone 6)
- **Four docs carry the project between sessions**: `status.md` (what's done and next, the backlog by phase), `architecture.md` (how the code fits and where to extend it), `authoring.md` (how to add content, with examples), and this file. `CLAUDE.md` keeps the purpose word for word and points to them, with the commands and conventions.
- **`npm run dev` builds the content first**, because `public/data` is gitignored and a fresh clone would otherwise start empty.
- **Open question for the user**: the Joseph Smith history file before the coda (see `status.md`). The label font question is settled: canvas labels stay.

## Phase 2 planning (2026-12-17)
The user and Claude planned Phase 2 in an interview. The full plan is [phase-2-session.md](phase-2-session.md); these are the decisions.
- **A hybrid look: 3D world, 2D painted pop-ups for people and key objects.** The land, walls, houses, tents and ship stay 3D kit pieces. People, key objects and story set-pieces (the cave mouth) become painted images that stand up and face the camera. Reason: the gap between N3 and the boards is mostly in the figures and props, which code painting can't match; flat buildings would look like stage scenery from the side as the camera orbits.
- **The user generates the main cast and key objects; Claude paints crowds and minor figures in code.** The user uses Nano Banana, from prompt files Claude writes (`docs/art/prompts-batch-<n>.md`, one batch per set of scenes), and drops results in `art-src/incoming/`. **These images count as "made by us"** (user decision). Claude cuts them into `public/art/` and keeps the originals in `art-src/`.
- **Characters are generated as pose sheets** (about 6 poses per image, with `docs/art/characters.jpeg` as the style reference), not one image per beat. Beats pick a pose; held objects are layered on separately. Reason: the art scales with the number of recurring characters (about 100 uploads for the whole book), not the number of beats, and one sheet keeps a character consistent.
- **Moments play as beats** (2–4 where the story needs them). Each beat sets positions, poses, held items and a caption, and optionally the camera, lighting and stage. **A beat can change stage**: the camera flies along the journey, and the step doesn't change. Reason: one frozen frame can't show people doing what they do in the story, and following the family between places is the heart of 1 Nephi.
- **Poses belong to the beat, not the character**; the character's `look` is the default.
- **The plates of brass are a stack of rectangular brass leaves on rings, engraved, in warm brass, not gold.** The rings are our artistic choice; the text gives no size, shape or binding. Reason: a book of leaves supports Lehi searching them "from the beginning" (1 Ne 5:10), and brass versus gold keeps them distinct from Mormon's plates. The props board's round gold plates read as treasure and are not copied. They start in Laban's treasury (1 Ne 4:20) and travel with Nephi, then Lehi.
- **Jerusalem is 1.5× wider with about half the houses**, and Laban's house is a walled compound with a treasury as the landmark. The compound gets no tag of its own; only Laban's figure is tagged (user decision). Reason: the city read as crowded and small, and the story spots need room.
- **Figures are bigger and in action poses** (user decision).
- **The Laban beat shows Nephi standing over the fallen, drunken Laban with the sheathed sword, bowed and hesitant** (1 Ne 4:7–17), then cuts to the treasury. The act is never shown. Reason: the passage's weight is Nephi's reluctance and why the record mattered, and showing that keeps violence implied.
- **The Tree of Life is a 3D ground island with painted pop-ups** for the tree, the building in the air, the fountain and the figures. Orbit is limited to the front half, and the dream plays as beats following 1 Ne 8. The man in white (1 Ne 8:5) is drawn in white with a soft glow.
- **Nephi's vision is in Phase 2**, as seven framed vignettes with Christ always the figure of light (user decision). The cross is **a distant hill at dusk with three small crosses and soft light on the centre one**, with no body or wounds visible, captioned with 1 Ne 11:33 (user decision). Mary is a normal mortal figure; the child is a small bundle of light with no face.
- **The N3 rebuild is a gate**: Claude stops for the user's approval of the new look before building other dioramas. Reason: every other scene copies N3.
- **Priority**: engine work, N3, then N1/N2/N5/N9/N11, then the Tree of Life are the core of Phase 2 (user decision). The other dioramas, Nephi's vision, night sky and animation, and the family tree and Follow the Plates follow, and move to Phase 3 if they don't fit.
- **The target is a laptop with built-in graphics.** The user's own laptop (dedicated GPU) runs smoothly, with an occasional ground flicker near Jerusalem as the city loads; a second laptop will be the test machine.

## Phase 2, milestone 1: engine work
- **The ground flicker near Jerusalem had two causes, both fixed** (`src/globe/TerrainTiles.tsx`). First, the tile cache could forget the in-between levels under the drawn tiles, so one missing fine tile made the whole region fall back to a level-2 tile for several frames; ancestors of drawn tiles are now never evicted. Second, the terrain culled with last frame's camera matrix, so every wheel tick dropped edge tiles for one frame; it now refreshes the camera's matrix first. A split tile also merges back only below 0.8× the split size, so tiles near the threshold don't flip between levels. `tests/terrain.spec.ts` zooms into Jerusalem and fails if the ground ever gets coarser or a tile flashes out.
- **Beats are data on the moment, with their elements in the stage bundles** (`beats` in `src/data/schema.ts`). A stage bundle lists every diorama moment that plays there, even for one beat, with `null` for beats on other stages, so a beat can change stage without any special loading. Reason: one loader, and a beat's people live where they're drawn.
- **A figure keeps its element id across beats and walks to its new place.** Elements are keyed by id instead of by moment, so only new figures pop up. Reason: the story reads as continuous (Laman walks from Laban's door to the cave), and nothing re-pops needlessly.
- **A beat's verse is a DOM caption strip, not a 3D tag.** Reason: a storybook text panel stays readable at any camera angle and never collides with the scene's tags.
- **A teaching's banner shows on the moment's first beat only.** Reason: it followed its speaker through every scene.
- **Poses are a fixed list (`src/data/poses.ts`) shared by the painted sheets and the code-painted fallback.** A missing painting falls back to the character's standing painting before any code-painted figure, so the two styles don't mix on one character.
- **The art cutter runs in the installed Chrome** (`tools/cut-art.ts` through Playwright): canvas decoding, green keying, sticker detection by flood fill, WebP encoding. Reason: no image library to add, and it reads any format Nano Banana gives. The originals are kept in `art-src/originals/` (committed, about 2 MB each) so the art can be re-cut.
- **Angels have faces** (user decision, 2026-12-17, after seeing the painted angel): human figures in white with a simple, kind face, a soft glow and no wings. The no-face rule stays for Christ. Light face detail is also fine for the man in white of 1 Ne 8:5 (user decision, 2026-12-20).
- **Stage memory is bounded**: stage bundles in an LRU of 8; painted and code-painted figure textures in LRUs of 64 that dispose what they drop; a diorama frees its merged geometry and tags when it closes or rebuilds.

## Phase 2, milestone 2: Jerusalem rebuilt (2026-12-17)
- **Names show on hover or click, not all the time** (user feedback: the tags at the cave overlapped). Hovering a figure shows its name; clicking pins it until clicked again; a "Show names" button shows them all. Banners for teachings still show in a moment's first beat.
- **Painted figures stand on a soft shadow, not a wooden base** (user feedback: code-drawn pieces beside the painted art looked mixed). The code-painted fallback figures use the same shadow.
- **The camp gets painted set-pieces and a painted ground mat** (batch 2: `docs/art/prompts-batch-2.md`). The user asked whether the plain ground should be painted too; yes, as a top-down mat that lies flat (`scenery` with `lie: true`), so the camp reads as one painting. Until it arrives, the camp's scenery slots fall back to the kit tent and altar.
- **Jerusalem is 1.5× wider with about half the houses** (680 × 520 m inside the walls, centred on the stage; 4 house blocks and 4 single houses instead of 8 and 4), with streets, a well and a few olive trees. Laban's compound is a low-walled courtyard east of the main street, with his house and a new `treasury` piece drawn larger (×1.3, ×1.4) as the landmark. Following the user, no tag names the compound.
- **Laban is found in the street outside his own gate** in the third beat ("I beheld a man, and he had fallen to the earth before me": 1 Ne 4:7), and the cave is outside the south wall, painted and wide enough for the five figures to stand apart.
- **Scenes land a little closer** (user feedback): every diorama camera lands at 0.82 of its authored distance (`LANDING_ZOOM` in `src/state/actions.ts`), so content distances keep their proportions.
- **The kit tent is a Bedouin "house of hair"** (user feedback: bigger, more realistic): long and low, dark goat-hair stripes, a roof sagging between rows of poles, guy ropes, cloth back and sides, an open front on a rug. Camp tents are sized so the figures could walk in (user feedback): the front edge stands about 30 m, a little above a 28 m figure, so the kit tent is scaled 3.6–4.2. A low camera (tilt 64) shows it fairly, since flat standees look short from above. A scenery element's `width` is the painting's own size, and its `scale` only enlarges the kit fallback. The painted tents from batch 2 replace them when they arrive.

## The painted land (2026-12-17)
User feedback on the Valley of Lemuel: the land was nearly two colours, its slopes broke into harsh angles, and the red trail cut in and out of the ground. Asked whether to use code or texture images, we chose **code first** (textures repeat or blur across a globe that zooms from orbit to a camp); a single grain texture from ChatGPT stays an option if it still feels too clean. The user now generates images with ChatGPT instead of Nano Banana.
- **Trails are painted on the ground.** The terrain shader draws each visible journey from a small data texture (`src/globe/trails.ts`): a brushed path with an ink edge, about 4 px wide from afar and at least 40 m up close, dashed at sea. It lies exactly on every hill and valley at every zoom. The segment maths uses precomputed arc normals and chord lengths, because float32 dot products near 1 are too coarse for a path metres wide on a 6,371 km globe. `Journeys.tsx` now only feeds the routes and draws the travellers' tokens.
- **The land is lit by smooth normals with a hint of the facet** (72% smooth), on a soft-shouldered version of the three-step toon ramp. Trees and tile skirts keep their crisp facets. It still reads low-poly, but light rolls over hills.
- **Warm light, cool shadow**: shadowed slopes shade toward violet-blue and lit faces toward gold, instead of toward grey.
- **Colour drift**: the shader adds patches of warmer, rosier or paler, greener colour at five sizes (90 km down to about 0.5 km). Each size fades out before it is smaller than a few pixels, so nothing shimmers.
- **Hollows are darker and ridges lighter**, baked per facet from how far the ground around a vertex stands above it.
- **Biome edges are blended** across the biome map's pixels on fine tiles, so map pixels no longer show as pale rectangles.
- **Coasts slope up from the sea.** `reliefToKm` is now continuous through the shore: the land's 0.5 km base and the sea's first 1 km drop ease in over the last fraction of a map pixel. Before, every coast was a wall, drawn as a row of saw-teeth. Beach sand fades out up the slope and applies at every tile size, so neighbouring tiles agree.
- **Stage pads blend over 2.4 radii** (was 1.6), so the ground eases down to a scene instead of stepping.

## Phase 2, milestone 3: N1, N2, N5, N9, N11 (2026-12-19)
- **The camp lives on the stage**, not in N3's last beat: the ground mat, the tents, the altar and the river belong to `valley-of-lemuel`, so every moment there (N2, N3, N5, N6) shares one camp.
- **The river runs through the painted mat.** Batch 2's ground mat paints a stream across its north side; rather than hide it, the code river comes in from the west, the mat's own stream carries it past the tents, and kit `stream` pieces take it south from the mat's east edge toward the Red Sea (1 Ne 2:8–9).
- **The altar stands about waist high** (painting 6 m wide beside 7 m figures). At 12 m it stood over Lehi.
- **The ship's stem and stern curl**, because it was built "not after the manner of men" (1 Ne 18:2); the frame curls the same way, so beat 3 of N9 reads as the same ship unfinished.
- **Small crowds are standees**: 16 or fewer with a `pose` or painted `art` stand as people (N1's mocking crowd uses the six painted townspeople), larger ones stay pawns.
- **A lying pose with no painting falls to the code-painted figure**, not the standing painting, since a standing figure can't lie on a bed.
- **Missing poses borrow a near painting through `alt`**: Nephi's `walk` shows his walking-with-a-sack painting (`carry-tools`), and his `listen` shows `ponder`, until he has his own.
- **The land of first inheritance moved to the drawn shore** (lon −93.05 → −93.42, still 3.2°N). The old point lay about 25 km inland of the drawn coast, but on landing the family "did pitch our tents" (1 Ne 18:23), in "the place of their fathers’ first inheritance, and thus bordering along by the seashore" (Alma 22:28). The geojson coast there is near −93.3 to −93.5, so the point now matches both.
- **Sea at a stage is drawn with `sea` kit pieces.** A level pad never quite meets the globe's sea, so three `sea` pieces curve round the pad's sea side (south at Bountiful, west at the landing), their water running past the pad's edge.
- **Beats that face the sea turn the camera** (`heading: 180` at Bountiful, `270` at the landing) so the sea and the ship lie beyond the family instead of behind the camera.
- **N11's Christ beat stays plain**: Nephi reads and testifies to his family at dusk, with the caption from 1 Ne 19:10 ("yieldeth himself... as a man, into the hands of wicked men, to be lifted up"). The text names the scourging and the cross; the scene shows none of it.

## Milestone 3 feedback: scene fixes (2026-12-19)
- **`flip`** on any element mirrors a painted figure or flat, so figures face who they speak to without new art.
- **Rivers and shores follow a `path`.** Chained `stream` and `sea` segments looked choppy; a `path` draws one smooth Catmull-Rom band instead (the valley of Lemuel, Bountiful and the land of first inheritance). The river Laman is 34 m wide and joins the camp mat's painted stream at both edges. A sea's open water is filled out radially from the stage's centre past the stage pad (2600 m), in a colour that, lit, matches the globe's shallows, so the stage sea runs into the globe's sea without a seam.

## Milestone 3 feedback: the record's own words (2026-12-19)
The user dislikes paraphrased paragraphs and wants the panel to be almost all real verses.
- **Beats give `keyVerses`** (1–3 refs, chosen with the user) and the panel prints them in full under the beat's title, with chapter headings where a beat spans chapters. The paraphrased `text` and the step `summary` are dropped from N1, N2, N5, N9 and N11; beat titles stay as one-line headings (the user's choice over dropping them too).
- **`summary` is optional** for a moment whose beats all give key verses; the content build requires one otherwise, so cards and other steps keep theirs until they get beats.
- **Every step shows the chapters it covers** under its title ("1 Nephi 8–15", "1 Nephi 17:1–18:4"), from `spanLabel` in `src/data/refs.ts`; whole chapters print without verses.
- **The build checks the verses fit**: key verses within the beat's refs (an error), the beat's refs within the step's (a warning), and each beat's caption quoted from the beat's own verses (`tools/check-quotes.ts`). The check caught N11's landing beat citing 1 Ne 18:22, which belongs to N10; it now cites 18:23.
- **N5's last beat** now also covers 1 Ne 11:21–22 ("it is the love of God"), so its key verses can name the meaning of the tree.

## Milestone 3 feedback: journey transitions (2026-12-19)
- **Moves between places travel the trail.** When the tour goes from one place to another (a new step, or a beat on another stage) and a journey links them, the camera rises to the trail, follows its points along the great circles the trail is drawn on at a steady pace (3.5–12 s, longer for longer journeys, at a height that grows with the route), then comes down to the scene. The trail draws and the timeline's year counts along with it, and Play waits until it arrives (`src/state/travel.ts`, `routeFlight` in `src/camera/view.ts`).
- **Which journey:** the new step's own, then the old step's, then any on the move between their years; both places must lie within 120 km of a waypoint on it, the new one later on the route. Within one step only its own journey counts, and going back in time never travels, so ‹ and scrubbing jumps still fly as before. A step that frames a whole journey (N10) counts as being at its end, so Bountiful → N10 sails the whole crossing and N10 → N11 just comes down.
- **Partial trails follow the great circle** (`journeyAt`), so the travellers' token stays under the travelling camera; before, the ship's leg across the date line went the long way round in lat/lon.
- **`frame()` averages on the sphere**, so N10's view looks over the Pacific instead of across the globe to Africa.

## Milestone 3 feedback: cloudy vision portals (2026-12-19)
- **A vision opens in cloud, not in a ring.** The golden torus read as a hard object dropped into the scene. Every portal element now draws `VisionCloud` (`src/stage/VisionCloud.tsx`): one camera-facing card whose shader turns a slow vortex of painted cloud (parchment lit to soft white, shaded toward slate) around a warm light that grows white at the heart, with faint rays. The cloud's outer edge is ragged and thins to nothing, and a wide soft halo carries the light outward, so the vision seems to open in the air of the diorama itself (1 Ne 1:8, "he saw the heavens open"). It swells open over 2.4 s when its beat begins.
- **It is made in code**, so it needs no art and stays within the palette. It takes `children`, so the Tree of Life portal (milestone 4) can put its door or a glimpse of its world inside the same opening.
- **N1 beat 2's opening moved beside Lehi's house** (offset [-205, -40], camera pulled back a little) and hangs well above the ground, so it reads as the heavens opening over him rather than something standing in the street.

## Milestone 4 build: how the dream runs (2026-12-19)
- **One `beat` in the store.** While `portal` is set, `beat` and `lighting` are the portal's; the step stays N5, so the timeline, URL and Play need no second set of state.
- **The dream stands at `DREAM_AT` (50° S, 140° W), open ocean**, and the globe is not drawn while inside, so nothing of the earth shows through the dream.
- **Diorama reused.** The dream is a `Diorama` with a stand-in bundle and a forced scene, so cutouts, crowds, pop-up and lighting all come free; the island's shapes are its children.
- **A white veil** hides every swap (enter, leave, deep link): a short fly into the cloud, then 0.4 s of white. Reduced motion skips the fly.
- **N5's dream cloud moved into scene 1's view** (`[40, -55]`), beside the family as Lehi tells the dream, so it can be found and clicked.
- **No teaching banners inside a vision**, and the dark waste is unlit so the man in white's light reads as light, not a burnt patch.
- **The dream's layout follows a reference picture the user chose (2026-12-20)**, its arrangement only; nothing from the picture is copied into the repo or the prompts. Seen from the near end, the path runs straight up to a glowing tree; the rod lies beside it on the bank of a deep gulf cut down the right side, with the river at its bottom ("a great and a terrible gulf", 1 Ne 12:18), its head by the tree; the building stands in the air across the gulf (1 Ne 8:26); the mist lies over the near half of the path. The wide scenes look up the path from low down (tilt about 28).

## Milestone 4 plan: the Tree of Life (2026-12-19)
- **The dream is a separate scene with its own seven beats**, entered from N5 by clicking the cloud or by Next on beat 1, and left by a button or by Next past the last beat, landing on N5 beat 2 (user decisions). The full list is in [phase-2-session.md](phase-2-session.md) under "Settled in the M4 grill".
- **Symbol cards quote scripture word for word**, not paraphrase; the tree's card quotes 1 Ne 11:21–23, which ties the tree to "the Lamb of God… the Son of the Eternal Father." The cross is left for Nephi's vision (user decision).
- **The art comes before the dream's look**: the prompt batch goes out first, and the portal engine is built on a placeholder island meanwhile (user decision).

## Public hosting (2026-12-19)
- **Cloudflare Workers at `book-of-mormon-explorer.alexgruber496.workers.dev`**, built by Cloudflare from `main` on every push (`npm run build`, then `npx wrangler deploy`, which finds `dist` itself; Node from `.node-version`). The Workers flow replaced the Pages one in the dashboard; the workers.dev subdomain is kept as is. It was chosen over Netlify for its unlimited free bandwidth, since every visit loads about 10 MB of textures and data. It serves at the root, so the app's `/data/...` fetches need no base path.
- **Listed (user, 2026-12-22):** search engines may index the site: `public/robots.txt` allows all and `index.html` has no `noindex`. This replaces "unlisted until the 1 Nephi release is approved". Work in progress ships as-is (dev tools already drop out of production builds).

## Scenes appear one by one (2026-12-19)
- **One pop-up clock for everything.** `KIT_UNIFORMS.uPop` (seconds since the camera came close) now drives every element: kit pieces through their `delay` attribute, cutouts and the rest through `PopUp`'s `at`. `schedule()` in `Diorama.tsx` gives the new elements of each beat a start time: setting (kit, scenery, portals) first, then objects, then figures, 0.25 s apart, or closer so a scene starts within 3 s. The caption is immediate. Elements already on stage don't pop again, and figures that persist walk on. Each pop takes 0.7 s (`POP_S`).
- **Next mid-reveal rushes.** A new beat first jumps the clock past everything already scheduled, so what was still waiting appears at once and the new beat's items start their own sequence.
- **Built pieces grow part by part.** Kit vertices carry a `grow` attribute (anchor + axis). `Builder.part(after, from, axis, f)` times a step, and the part grows along that axis out of its anchor; before its turn it is shrunk to a point so nothing shows as a sliver. Only N9's ship frame (keel, posts, then rib by rib) and ship (keel, five inked planks a side, deck, posts, mast, yard, then the sail unrolling down, about 3 s) build this way. The barge shares the hull but still pops as one piece. Hotspot kit pieces now animate too.

## Second milestone-3 review (2026-12-19)
- **Big stages are seen whole first.** When a step arrives on a diorama stage from elsewhere and its first scene is framed much closer than the stage (under 1/1.5 of the stage view), the camera first goes to the stage's own wide view. It waits there until the scene has finished appearing (or 8 s), then flies in. Any drag or zoom cancels the second leg.
- **No written summaries for card steps.** N7 and N8 show key verses, like the dioramas, not a paraphrased summary (user: no AI-written chapter summaries).
- **Stage banners rise a fixed pixel height** above the speaker, so they clear neighbours at any zoom.


## Milestone 4 art (2026-12-20)
- **Dream set-pieces turn to the camera.** The painted tree, building and spring are billboards, since the dream's scenes look at them from every side. The tree's glow draws first so it shines around the painting, not over it. A hovered painting brightens instead of glowing.
- **Pilgrims by group.** The pilgrim sheet is cut as `pilgrim-rod|lost|fruit|ashamed-N`, so each crowd (`art: pilgrim-rod`) takes only its own people. The partaking crowd is 4, since it has one painting.
- **Two characters on one figure sheet:** a cell `<character>:<pose>` overrides the sheet's character (`brothers-dream`).

## Milestone 4 feedback (2026-12-20)
- **The dream's river is grey-brown, not blue,** to match the spring painting and 1 Ne 12:16's "filthy" water.
- **Dream cameras sit near eye level** (tilt 52–62), so the figures are seen face-on; a sky dome and cloud puffs fill the horizon this now shows.
- **Crowds can be strung along a line** (`along`), so the people on the path hold the rod one after another instead of standing in a clump.
- **The forbidden paths are real dirt paths** that branch off the main path and fade into the mist, so they read as ways people wander off.

## Milestone 4 feedback, round 2 (2026-12-20)
- **"The Wilderness", not "The Wilderness Road":** the label must come from the text (1 Ne 2:4, "departed into the wilderness").
- **A vision portal stands only in the beat that tells it** (N5: the Tree of Life cloud in beat 1, Nephi's vision in beat 4), so finished or future dreams take no space.
- **Figures walk no faster than 150 m/s,** so a long move (Lehi to the tree) reads as travel, about 3 s. **A camera hop within a stage is no faster either,** so the camera keeps the walker in view.
- **Speaker banners sit just beside the speaker's head,** off to the right, for all stages (N3's "I will go and do" covered Nephi's face).
- **Small steps can be a pop-up card instead of a scene:** a moment's `popup: { art, verse }` shows `public/art/objects/<art>.webp` with one verse over the place, then fades (N6 the Liahona, N7 the broken bow).
- **Panel sizes are the user's:** the side panel and timeline resize by dragging their edge and collapse with a chevron; sizes are kept in localStorage.

## Mini map (2026-12-20)
- A whole-world map, bottom right, on by default and toggleable, marks the current step's place everywhere; in a vision it marks where the dreamer is. Built from the globe data so it always matches the terrain. Clicking flies out to the globe (leaving a vision first). Moved from M7 to right after M4 so M5's scenes are built with it. Details: phase-2-session.md, "Milestone 4b".
- **As built, regional not whole-world (user feedback, 2026-12-20):** the map shows the story's region close enough for the journey trails to read, drawn on it as they grow. Two pictures, bounds in `src/ui/miniMaps.ts`: the lands of the east (Jerusalem to Bountiful, Shinar and Moriancumer), and the New World alone, used once the step's place is west of 30° W. A step with no place keeps the last map. The saved size is the longer side. A step without a stage marks its journey's end. The name sits left of the dot (the map is against the screen's right edge) and may spill past the frame, so long names like "Valley of Lemuel — in vision" read whole. The map counts as a panel in the layout test, so it may never cover a face.

## The vision as checks (2026-12-20)
- **[docs/vision.md](vision.md) is the definition of done:** eight rules drawn from all earlier feedback, a per-scene checklist and a feedback ledger. `/scene-review` runs it before the user sees a scene.
- **`faces` replaces hand-set `flip` for figures:** the painting's facing (`looks` in the manifest) and the target's side of the screen decide the mirror each frame, so a figure keeps looking at its target from any camera angle. `flip` stays as the fallback for paintings without `looks`.
- **The build checks words, not just quotations:** crowd labels and bare captions must occur in the text (errors); paraphrased prose in built scenes is counted in one warning line, to shrink over time, not blocked, since N3 and the stages still carry it.
- **Layout is a test, not a judgement:** `tests/layout.spec.ts` checks every beat for figures out of frame, too small (< 40 px; props < 24 px at 1280×800), standing on each other, faces under a panel or a name, portals over figures, and figures looking away from their `faces` target. Faces are tested as a point (the middle of the figure's top tenth), since paintings have clear margins.
- **The vision keeps learning:** `/vision-update` reads the user's messages since the ledger's last row (`tools/feedback.ts`), sharpens or adds rules, and turns feedback given in two rounds into a check. `/handoff` runs it when a session had feedback.
- **Water fills its channel (vision rule 3):** a river fills its gorge bank to bank, a few metres below the rim, never a thin stream deep down; `/scene-review` checks it by eye.
- **Set pieces turn partway to the camera:** upright scenery paintings (tents, beasts, ore) turn 60% of the way from their set rotation toward the camera (`PaintedFlat` `billboard={0.6}`), so they never show edge-on but still keep the layout's sense of direction.

- **Vision round 2026-12-21:** new rule 9 (panels and maps hug their content); rule 2 now says a speaker others face must face back, and `build:content` warns when a faced `speak` figure has no `faces` (first wording flagged every faced figure; n2, n5 and n11 were fine, so it was narrowed). Reason: "n1 3/3 lehi is facing the wrong way" was the eighth facing fix.
- **Set pieces and pop-ups are layout-tested (vision rule 4):** `tests/layout.spec.ts` fails a beat where two upright scenery paintings share more than 35% of the smaller one's box (ground mats are typed `mat` and skipped), or where the pop-up card runs off the screen.
- **Eye level on land is tilt 68–70 (vision rule 6):** user feedback on N9. Land stages have no sky, so a higher tilt shows the dark above the horizon; adding a sky would lift that limit. N9 beat 2 now looks west along the shore, because looking north at eye level put the tents behind the forge.
- **The layout check ignores what the camera cannot see:** `layout()` in `src/dev/TestHooks.tsx` gives an empty box to anything level with or behind the camera and to set pieces wholly off screen. They used to project mirrored and huge, and failed as hiding each other. A figure out of view still fails.

## N4, Ishmael's family joins (2026-12-21)
- **The binding is not shown:** beat 3 opens with Nephi already bound and praying, his brethren standing apart, and beat 4 shows the cords fallen (violence is implied, 1 Ne 7:16-18).
- **Unnamed people who act get a character file named in the record's words** ("One of the daughters of Ishmael"); the rest of the household are crowds. The crowds step out of beats 3 and 4, so nobody stands on the stage twice.

## Claude setup for Opus 5.6 (2026-12-21)
- **Small fixes, not a rewrite:** nothing in the setup was tied to Opus 5.5. The YAGNI line in CLAUDE.md now asks for the simplest solution rather than "one-liner solutions", because Opus 5.6 takes blanket style rules more literally.
- **`npm run test:layout` is the one way to run the layout check** (four workers). `playwright.config.ts` keeps one worker for the other browser tests.
- **Kept on purpose:** the 200,000-token compaction window and Sonnet for subagents (lower token use), and medium effort as the default.

## N10, the crossing (2026-12-21)
- **A sea stage is `terrain: sea`:** it has no land pad. The globe's own sea bed and ocean run under it, and a `swell` kit piece adds foam crests and the wash along the hull.
- **Elements take `up`** (metres above the ground, negative sinks). The ship is sunk to float at its waterline, and each person's `up` follows the deck, which rises toward the bow.
- **At sea the ship is there from the first frame.** Elsewhere pieces appear one by one, but here that left people standing in the air while the hull was built under them.
- **The storm is on the voyage's own route:** `the-great-waters` is an interpreted place in the open Pacific (6 S, 172 E), and the route's middle waypoint moved there from 8 S, 150 E, clear of the islands. The camera now sails from Bountiful to the storm, and from the storm to the promised land.
- **The binding is not shown,** as in N4: beat 3 opens with Nephi already bound, and beat 6 shows his brethren loosing him.
- **Nephi's wife is `nephis-wife`, "The wife of Nephi".** The text does not name her or say which daughter she was. She is painted as the third daughter, not the one who pleaded for Nephi in N4.
- **Kneeling, sitting and child paintings carry a `scale`:** every painting is drawn a standing figure's full height, so these are scaled until heads match.
- **Storm waves stand only in front of the ship,** sunk so their cut edges stay under water. One behind it showed its edges and hid the other set pieces.
- **The ship has no shields along its side** (user, 2026-12-22): the text mentions none and they did not read. The deckhouse narrows with the hull so it stays on the deck.
