# Session brief: Phase 2, the 1 Nephi release

_Rewritten 2026-12-17 after the Phase 2 planning interview with the user. The first version of this brief (commit `01cb841`) was written before that interview; where they differ, this one wins. Phase 2 will take more than one session. Each session works from this brief and [status.md](status.md)._

## How to start a session

Paste this as the first message:

> Read `CLAUDE.md`, `docs/phase-2-session.md`, `docs/status.md`, `docs/architecture.md`, `docs/authoring.md`, `docs/storyboard.md` (sections 2, 6 and the N rows of the step table) and `docs/style-bible.md`, and look at the boards in `docs/art/`. Then carry on with `docs/phase-2-session.md` from the first milestone that isn't done. Stop at the N3 gate and for the items under "Ask before doing". Commit after each milestone and push at the end of each milestone.

---

## The goal

**By the end, 1 Nephi can be experienced from start to finish.** Every step from N1 to N11 opens a diorama (N10 a ship at sea) that plays as a short sequence of beats. The figures are painted pop-ups in action poses. The Tree of Life is a world you can walk into, and Nephi's vision shows the Savior at its centre. It is the first release a stranger could use: someone who has never read 1 Nephi should come away knowing the story and seeing the Savior at its centre. Examples are Lehi's vision of the One descending (1 Ne 1:9), the tree as the love of God (1 Ne 11:22), "I will go and do" (1 Ne 3:7), and the Lamb of God "slain for the sins of the world" (1 Ne 11:33).

**What it is not:** books after 1 Nephi, the coda, mobile layout, or search.

**Target hardware:** a laptop with built-in graphics, not only the user's laptop with a dedicated GPU. The user has a second laptop to test on at the end of milestone 3.

## Decisions from the planning interview (2026-12-17)

These are settled. They are also in [decisions.md](decisions.md), under "Phase 2 planning".

### Art direction: a hybrid
- **3D** for the land, walls, houses, tents and the ship. These stay kit pieces in `src/stage/pieces.ts`, restyled closer to `docs/art/buildings.jpeg`.
- **Painted 2D pop-ups** for people, key objects (the plates, the Liahona, the bows, the sword) and story set-pieces (the cave mouth). They stand up out of the diorama like a pop-up book page, face the camera, and pop up when a beat begins.
- **Who makes the art:** the user generates the main cast and key objects with Nano Banana from prompts Claude writes. Claude paints crowds, minor and one-off figures in code (`src/stage/figures.ts`), as now.
- **Pose sheets, not single images:** one image per character with about 6 poses (standing, walking, praying or kneeling, pointing or teaching, carrying, sorrowing or bowed), in the style of `docs/art/characters.jpeg`. Claude cuts each sheet into separate figures. A beat picks a pose, and held objects are layered on separately. A new pose is generated only when the story truly needs one (Nephi bound, Nephi building the ship). Estimate: about 15 uploads for Phase 2, about 100 for the whole book.
- **The art pipeline:**
  - Claude writes each batch of prompts as a Markdown file, `docs/art/prompts-batch-<n>.md`, holding only what the next scenes need. Batch 1 is N3.
  - The user drops results in `art-src/incoming/`.
  - Claude cuts them out (background removed, sheets split, trimmed, resized, compressed) into `public/art/`, and keeps the originals in `art-src/`.
  - Until a batch arrives, scenes use the code-painted standees, so engine work never waits on art.
  - Generated images count as "made by us" (the user's decision).

### The plates of brass
- A thick stack of rectangular **brass** leaves (warm brass, not gold), held by rings on one edge, with fine engraved lines. Sized to read from the stage camera, like the standees. The rings are our artistic choice; the text gives no size, shape or binding.
- They follow the text: in an open chest in **Laban's treasury** (1 Ne 4:20), then in Nephi's arms as he carries "the engravings" out (4:24, 38), then in **Lehi's hands at the tent** as he searches them "from the beginning" (5:10).
- The props board's round gold "golden plates" read as treasure, not a record. Don't copy them.

### Jerusalem and N3
- The city is **1.5× wider**, with about **half as many houses**, open streets and a couple of plazas, so the story spots have room: the gate, Laban's compound, the street where Nephi finds Laban (1 Ne 4:7), and the temple on its mount.
- **Laban's house is a landmark:** a large walled compound with a courtyard and a separate treasury building, clearly unlike the mud-brick houses. It has **no "House of Laban" tag**; only Laban's own figure inside it is tagged. The hotspots stay.
- Figures are **bigger** and in **action poses** that match what they are doing in that beat.
- The **cave** (the cavity of a rock, 1 Ne 3:27) is rebuilt as a painted set-piece with a real mouth, not a blob.

### Beats
- A moment can hold an ordered list of **beats**: 2–4 where the story needs them, and one for simple moments.
- Each beat sets who is where, their pose, what they hold, one caption quoting a verse, and optionally the camera and lighting.
- Next and Play step through the beats before moving on to the next step. The scrubber stays on the step.
- **A beat can change stage.** The camera flies along the journey to the other stage, and the step doesn't change. In N3 that means flying from Jerusalem to the tents in the Valley of Lemuel.
- Poses belong to the beat, not the character. The character's `look` is the default.

### The Laban beat (1 Ne 4:7–19)
Laban lies drunk in the street (4:7), and Nephi stands over him holding the **sheathed** sword, bowed and hesitant. The caption is 4:10 ("I shrunk and would that I might not slay him") or 4:17. The next beat cuts to Nephi in Laban's garments at the treasury with Zoram (4:19–20). The act is never shown, only told in the summary.

### The Tree of Life portal
- A **3D ground island** (the path, the rod of iron, the river of filthy water) with **large painted pop-ups** for the tree, the great and spacious building "in the air" (1 Ne 8:26), the fountain and the figures. Orbit is limited to the front half, so the painted pieces never show their thin edges.
- The dream plays as **beats** following 1 Ne 8: the dark and dreary waste, the tree and its fruit, Lehi beckoning his family, the multitudes on the path, the mist, the building's mocking. The symbol cards are clickable at every beat.
- "A man... dressed in a white robe" (1 Ne 8:5) is drawn as a heavenly messenger: white, a light simple face, soft light. The text doesn't say who he is.

### Nephi's vision (in this phase, after the Tree of Life)
Seven framed storybook vignettes in sequence. Christ is always a clearly human figure in white with no facial detail, radiating light:
1. **Nazareth:** Mary, a normal mortal figure in soft blue and white, holding the child, a small bundle of light with no face (1 Ne 11:13, 20). Caption: "Behold the Lamb of God" (11:21).
2. **His ministry:** the figure of light going among the people, many kneeling (11:24).
3. **His baptism:** John and the figure of light in the river, the heavens open, a dove of light descending (11:27).
4. **The Twelve:** twelve plain figures following Him (11:29).
5. **Healing:** the sick rising, light spreading out from Him (11:31).
6. **The cross:** a distant hill at dusk with three small crosses and soft light on the centre one. There is no visible body and no wounds. Caption: 1 Ne 11:33.
7. **The building falls** (11:36).

If time runs short, Nephi's vision moves to Phase 3 rather than being rushed. Until then, its frame stays closed with a caption.

---

## Where things stand (read before building)

- **N3 is the only diorama**: `content/stages/jerusalem.yaml` and `content/moments/lehi-nephi/n3-plates-of-brass.yaml`. It is one frozen frame (the night of 1 Ne 4) and is rebuilt in milestone 2. N1, N2 and N4–N11 have moments with summaries, refs and stages, but no `elements` and no `tier: diorama`.
- **Stages exist** for every 1 Nephi place: `jerusalem`, `valley-of-lemuel`, `judean-wilderness`, `mountain-camp`, `nahom`, `old-world-bountiful` and `land-of-first-inheritance`. N10 has no stage (it is a journey moment with a `focus` at sea). The journeys `lehi-to-lemuel`, `return-for-the-plates`, `ishmaels-family-joins`, `lemuel-to-bountiful` and `lehis-ship` exist.
- **Scale:**
  - Content offsets are metres.
  - Kit pieces draw at 4× (`PIECE_SCALE`). Standees are 7 m before that.
  - The whole stage draws at 10× on the globe (`STAGE_SCALE`).
  - The stage radius sets the flat pad cut into the land.
- **Art:**
  - Kit pieces are code in `src/stage/pieces.ts`, built with `Builder` and painted by `kitMaterial.ts`. All non-hotspot pieces of a stage are merged into one mesh.
  - Standees are painted by `src/stage/figures.ts` from a character's `look`.
  - Cutouts are drawn by `src/stage/Cutout.tsx`; swapping in painted images starts there.
- **The portal data exists** (`content/portals/tree-of-life.yaml` with its symbols and meanings, `nephis-vision.yaml`, `lehis-throne-vision.yaml`), and the schema has a `portal` element type, but there is no portal mode in the engine yet.
- **The family relations** (`src/data/relations.ts`) and the records (`content/records/`) exist as data with no UI.
- **A known bug:** the ground around Jerusalem sometimes flickers when something in the city loads (the user saw it on their own laptop). It is not consistent. The last fix (`f0dd233`) didn't cover it.

## Ground rules

1. **Purpose first** (`CLAUDE.md`). Summaries, hotspots and captions are reverent and true to the text. Where a moment points to Christ, say so plainly.
2. **Never author from memory: read the verses** (`public/data/scripture/1ne.json`). Quotations must match word for word; the content build checks them.
3. **The storyboard wins**; "decided" items are final. The stories are data: per-moment facts (beats, poses, held items) go in `content/`, never in `src/`.
4. **Depiction:**
   - Christ is a clearly human figure in white with no facial detail, radiating light. This includes the Lord in Nephi's vision. The man in white in 1 Ne 8:5 has a light, simple face, like an angel.
   - Angels, such as the angel at the cave (1 Ne 3:29–31), are human figures in white with a simple, kind face, a soft glow and no wings (user decision, 2026-12-17).
   - Violence is implied, not shown: Laban, Nephi bound, the brothers' anger, the cross.
5. **Look like the boards.** Check every scene against `docs/art/` in a screenshot before moving on:
   - `npm run screenshots`, or one ad-hoc shot with `SHOT_DIR=<dir> SHOT_QUERY='step=n5-tree-of-life' npx tsx tools/screenshots.ts http://localhost:5173 n5`.
   - Don't judge frame rate in the desktop browser pane: it throttles when hidden. Use `window.__renderer.info` or Playwright.
6. **The budget:** at most about 150 draw calls and 500k triangles per scene with the terrain, on built-in graphics. Pop-up images load per stage and are freed when the stage unloads. Use texture atlases for a stage's figures where it helps the draw-call count.
7. **Verify each milestone:** `npm test`, `npm run build:content`, `npx tsc -b`, `npx vite build`, `npx playwright test`. Never run `playwright install`.
8. **Dev server:** Vite 8 allows one dev server per project. If `npm run dev` says another is running, use it (port 5173) or stop that process first. Worker code (`tileWorker.ts`) needs a page reload to pick up changes.
9. **Licensing:** scripture is Gutenberg #17. No Church art, logos or modern edition text. Assets are CC0, made in code, or generated by the user for this project.
10. **Record decisions** in `docs/decisions.md` as you go.

### Ask before doing
- Changing a "decided" storyboard item.
- Adding an app dependency over about 200 KB gzipped.
- Anything touching the coda (X1–X3).
- Any new depiction of Christ beyond what is decided above.

---

## Priority

Milestones 1–4 are the core of Phase 2. Milestones 5–8 follow in order and move to Phase 3 if they don't fit. Milestone 9 (handoff) closes every session.

## Milestone 1: Engine work

1. **Fix the ground flicker** around a stage while it loads. Reproduce it first: zoom into Jerusalem repeatedly from region zoom, on low and high quality. Suspects are tiles re-cut for the pad as the stage opens, the open-tile camera rest, and the pop-up ordering of the ground patch.
2. **Stage unloading:** an LRU of open stage bundles, their merged geometry and their pop-up textures.
3. **Several moments on one stage.** Jerusalem hosts N1 and N3. The Valley of Lemuel hosts N2, N5 and N6. Stepping between moments on one stage swaps elements without reloading the stage, and the pop-up replays only for the new elements.
4. **Beats:**
   - Add them to the schema and the content build (`beats` on a moment: per-beat elements or overrides, poses, held items, caption, optional camera, lighting and stage).
   - Make the tour step through beats, with Next, Previous and Play.
   - Show the beat number in the moment card.
   - A beat on another stage flies there along the moment's journey.
   - Keep the derived reading order and flashback rules unchanged at step level.
5. **Poses and held items** on cutouts, set per beat, with the character's `look` as the default.
6. **Painted pop-ups:**
   - `Cutout` draws an image from `public/art/` when one exists for the character and pose, and falls back to the code-painted standee otherwise.
   - The engine adds the wooden base, the contact shadow and, for divine figures, the glow, so the images don't need them.
   - Add a cut-out tool (`tools/cut-art.ts`) that removes the flat background, splits pose sheets, trims, resizes and writes `public/art/`, plus a manifest the content build checks.
7. **Batch 1 prompts:** `docs/art/prompts-batch-1.md` (written at the start of Phase 2).

Done when: tests pass; N1 and N3 open correctly at Jerusalem from the scrubber and the tour; a two-beat test moment steps through its beats, including one on another stage; and the flicker can't be reproduced.

## Milestone 2: N3 rebuilt, then stop for the user's approval

- **Jerusalem:** 1.5× wider, about half the houses, open streets and plazas.
- **Laban's compound:** walled, with a courtyard and the treasury. It is untagged; only Laban is tagged.
- **The cave** as a painted set-piece with a mouth.
- **The plates of brass** as the decided object, big enough to read.
- **N3's beats**, each read from the verses first:
  1. Laman asks at Laban's door and is thrust out (1 Ne 3:11–14). Day.
  2. The treasure rejected: the brothers offer their gold and silver and flee. They hide in the cavity of a rock, and the angel stands before them (3:22–31).
  3. By night: Nephi creeps in alone, "led by the Spirit" (4:5–6). He finds Laban fallen and stands over him with the sheathed sword (4:7–17), as decided above.
  4. The treasury: Nephi, in Laban's garments, with Zoram and the plates (4:19–24). Zoram's oath may be a hotspot (4:30–37).
  5. At the tents in the Valley of Lemuel (stage change): Sariah's joy and Lehi searching the plates (5:1–10).
- Use the Batch 1 art if it has arrived, and code-painted standees otherwise.
- **The gate:** take screenshots of every beat, show them to the user, and **wait for approval** before milestone 3. Adjust the look from their feedback first.

## Milestone 3: N1, N2, N5, N9, N11

Follow `docs/authoring.md` ("Upgrade a card to a diorama"). For every step:
- read the verses;
- set `tier: diorama`;
- write its beats;
- place elements with placement mode;
- add hotspots with refs;
- check that the moment's teaching banner appears over the speaker;
- add a reference screenshot to `tools/screenshots.ts`.

Write the prompt batch for each step's cast and props before building it. Build each scene's kit pieces as it needs them (tents and camp, rocks, the river valley, the altar of stones, the Bountiful shore, fruit trees, ore and fire, the ship under construction and finished). The ship was not built "after the manner of men" (1 Ne 18:2), so don't model it on a real historical ship.

| Step | What the scene shows (from the storyboard, checked against the verses) |
|---|---|
| N1 | Lehi's house in Jerusalem: the pillar of fire on a rock (1 Ne 1:6), Lehi on his bed, the mocking crowd. The portal frame for Lehi's throne vision stands closed with a caption. |
| N2 | The family leaving the city with tents and provisions; the camp in the Valley of Lemuel by the river; Lehi's altar of stones (1 Ne 2:7). |
| N5 | Lehi telling his dream at the tents, with two portal frames (the Tree of Life and Nephi's vision). |
| N9 | Bountiful: the shore, the ship rising, the brothers shocked (1 Ne 17:53–55). |
| N11 | The landing: tents on the shore, beasts in the forest, ores (1 Ne 18:23–25), and Nephi beginning his plates (1 Ne 19:1). |

Done when: these five and N3 are finished dioramas with beats, the screenshots look like the boards, and the user has tested on their second laptop (ask them).

## Milestone 4: The Tree of Life portal (the flagship)

1. **Portal mode in the engine:**
   - A glowing storybook frame (`type: portal`) stands in the N5 diorama.
   - Clicking it flies the camera through the frame into the portal's own world.
   - Exit returns to the exact view, step and beat.
   - The state lives in the store, and the scene loader swaps worlds.
2. **The world**, as decided above, from `content/portals/tree-of-life.yaml`:
   - a 3D ground island with the path, the rod and the river;
   - the mist of darkness (fog in the shader);
   - painted pop-ups for the tree (glowing white), the building in the air, the fountain and the figures;
   - Lehi's family placed as he saw them (1 Ne 8:13–18).
   - Orbit is limited to the front half.
3. **Beats** through the dream, following 1 Ne 8.
4. **Symbols are clickable**, and each shows its meaning quoted from the text's own interpretation, with refs. The tree's card makes the testimony plain: the love of God (1 Ne 11:22), shown in the condescension of God (1 Ne 11:16–33).
5. A Playwright test: open N5, click the frame, see a symbol card, exit back to N5.

### Settled in the M4 grill (2026-12-19)
- **Order:** start M4 now; M3 notes from the laptop test are fixed alongside. Write the prompt batch first (`docs/art/prompts-batch-<n>.md`: a scenery sheet with the tree, the building in the air and the fountain; a pose sheet for the man in white (stand, lead, beckon); dream poses for the family (Lehi eating and beckoning, Sariah/Sam/Nephi grasping the rod, eating, rejoicing); a pilgrims sheet (holding the rod, lost in mist, ashamed and falling away, mocking)). Build the portal engine now on a bare placeholder island; the dream's final look waits for the art.
- **World:** a separate scene. The globe is swapped out for the island in its own misty space.
- **Entry:** click the N5 cloud (a faint glimpse of the tree inside it, with an "Enter the dream" tag) **or** press Next on N5 beat 1 (`i-have-dreamed-a-dream`). The transition is a ~1 s fly into the cloud's white heart and the island fading up out of it; leaving reverses it. With reduced motion it is a cross-fade.
- **Beats:** the dream has its own beats in the panel, with a "Leave the dream" button always shown. Next on the last beat returns to N5 at the beat after the entry beat. The URL carries `?portal=tree-of-life&beat=n`. The seven beats: 1 the dark waste and the man in white (8:4–8); 2 the tree and its fruit (8:9–12); 3 Lehi beckons: Sariah, Sam and Nephi come, Laman and Lemuel won't (8:13–18); 4 rod, path, multitudes, mist (8:19–24); 5 the building mocks, the ashamed fall away (8:25–28); 6 those who held fast versus those lost, and Lehi's fear for his sons (8:30–38); 7 back at the tree with its meaning (11:21–22, 25).
- **Layout (default camera):** the field (8:9, 20) is seen from the front. The path runs from front-left to the tree at the back centre. The river runs front to back on the right, with its head (the fountain) near the tree. The rod runs along the bank beside the path. The building floats high, back right, across the river (8:26). The mist lies over the middle of the path, with strange roads branching into it.
- **Light:** beat 1 is a dim waste lit only by the man in white. From beat 2 the tree lights the field; in beats 4–5 the mist dims the middle; beat 7 is the brightest.
- **Mist:** a rolling band that nearly hides the figures in it, while the rod keeps a faint glow through it (8:24, 30).
- **Crowds:** code crowds of about 40 on the path and roads and about 30 at the building's windows, until the pilgrims sheet arrives.
- **Symbols:** clickable while on stage in the current beat (they glow on hover and show a tag). Cards quote the interpretation verses word for word (checked by the build) with refs, in place of the paraphrase. The tree's card quotes 1 Ne 11:21–23.
- **Other openings** (N1's throne vision, N5's Nephi's vision): clicking shows a card with the title, refs, summary and "This vision opens in a later release."

## Milestone 4b: The mini map (after M4 is approved, before M5)

Settled in the grill of 2026-12-20. A small map of the whole world in a corner, so the viewer keeps their bearings inside a diorama or vision.

- **Picture** (changed after the user's look: regional, see decisions.md "Mini map"): `npm run build:world` (`tools/build-world-map.ts`) also writes `public/world/minimap-old.png` and `minimap-new.png`, equirectangular images of the story's two regions in the palette's own sea bands and biome colours, so it always matches the terrain. No art batch.
- **Component:** `src/ui/MiniMap.tsx`, an `<img>` with an absolutely placed dot and name; lat/lon map to percent (`(lon + 180) / 360`, `(90 - lat) / 180`). Mounted next to `<Resizers />` in `App.tsx`.
- **The dot** marks the current step's place everywhere, on the globe too: the step's stage location, or its location for steps without a stage. Inside a vision it marks where the dreamer is (the portal's `frameMoment` → its stage's location) and the name reads "Valley of Lemuel — in vision". Steps with no place (cards, the coda) show the map with no dot.
- **Name:** the location's title beside the dot, in the parchment style.
- **Click:** flies the camera out to region distance over the place (`flyTo`), which closes an open diorama; in a vision it first calls `leavePortal`, then flies out.
- **Place and size:** bottom right, above the timeline (`bottom: var(--timeline-space)`), 2:1. Resizable by a corner handle like the panel and timeline (`useSaved('ui.miniMapW', 240)` in `src/ui/Resizers.tsx`, `--minimap-w`), clamped to 140–480 px.
- **Toggle:** a "Map" button with the Names and Quality buttons (top right), on by default and remembered (`ui.miniMap`).
- **Not in scope:** the coda's morph to the real Americas, other locations' dots, the journey trail, clicking elsewhere to travel.
- **Test:** one Playwright check in `tests/layout.spec.ts`: the map shows with a dot inside a stage and inside the dream, hides with the toggle, and the click returns to the globe. Contact sheet of the three states.

## Milestone 5: N4, N6, N7, N8, N10

| Step | What the scene shows |
|---|---|
| N4 | Ishmael's household joining; Nephi bound in the wilderness and loosed (1 Ne 7:16–18), shown with the cords falling, never a struggle. |
| N6 | The Liahona at the tent door (1 Ne 16:10); the departure toward Shazer. |
| N7 | The mountain camp: the broken steel bow, the new wooden bow, Nephi asking his father where to hunt (1 Ne 16:18, 23–24), the Liahona's writing. |
| N8 | Nahom: Ishmael's burial and the mourning of his daughters (1 Ne 16:34–35). Quiet and respectful. |
| N10 | The ship at sea in the storm, Nephi bound and then loosed (1 Ne 18:11–21). A small sea stage at the moment's `focus`: water around the ship, no land pad. Check the terrain and ocean shader under it. |

## Milestone 6: Nephi's vision

The second frame at N5 opens a world of seven framed vignettes, as decided above. Read 1 Ne 11–14 before writing any caption.

## Milestone 7: Lighting, motion and tags

- **A night sky for dioramas:** `lighting: night` darkens the sky and the light around the stage, not only the grade. It should be storybook night, deep blue, not black.
- **Animated pieces**, shader-only or uniform-driven: the pillar of fire (N1), the Liahona's spindles (N6), the ship rocking (N10).
- **Stage tags declutter** by priority, like globe labels.

## Milestone 8: Lehi's family tree and "Follow the Plates"

1. **Family tree panel** for a character (from the standee hotspot or the info panel). It shows ancestors above and descendants below from `src/data/relations.ts`. People alive in the scrubber year are highlighted. Unnamed relatives appear as a group ("the daughters of Ishmael").
2. **Follow the Plates, first stretch:** a gold thread on the globe and in the dioramas, from the plates of brass at Laban's treasury (N3), with the family to Bountiful and across the sea (N9–N11), and Nephi's own plates starting at the landing (N11), from `content/records/`. A toggle in the UI turns the thread on.

## Milestone 9: Handoff (end of every session)

- Update `status.md` (what's done, rough edges, the next milestone), `architecture.md` (beats, pop-up art, portal mode, stage LRU, sea stages) and `authoring.md` (beats, poses, the art pipeline, portals). Record decisions.
- Retake the screenshots and check that the smoke test covers N1, N3's beats, N5 (the portal) and N11.
