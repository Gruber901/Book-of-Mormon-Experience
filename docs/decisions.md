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
- **Labels are canvas-drawn sprites, not troika text.** Troika needs a font file, and shipping one would add a non-CC0 asset (the asset rule is CC0 or made by us). The sprites use the browser's own serif (Georgia, Palatino), keep a constant pixel size, fade by rank with altitude, hide past the horizon and declutter by priority. If an OFL font is approved later, swapping to troika touches only `src/globe/Labels.tsx`.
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

## Handoff (Milestone 6)
- **Four docs carry the project between sessions**: `status.md` (what's done and next, the backlog by phase), `architecture.md` (how the code fits and where to extend it), `authoring.md` (how to add content, with examples), and this file. `CLAUDE.md` keeps the purpose word for word and points to them, with the commands and conventions.
- **`npm run dev` builds the content first**, because `public/data` is gitignored and a fresh clone would otherwise start empty.
- **Open questions for the user** are listed in `status.md` under known gaps: approving an OFL font for troika labels, and the Joseph Smith history file before the coda.
