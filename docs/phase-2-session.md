# Session brief: Phase 2, the 1 Nephi release

_Written 2026-12-17, after the first build session and the first feedback round (cities 10× larger and set into the land, terrain that refines with zoom in the story lands only, the New World drawn 1.6× larger, painted kit pieces and standees for N3). This brief is for one long session. Later sessions work from [status.md](status.md)._

## How to start the session

Paste this as the first message:

> Read `CLAUDE.md`, `docs/phase-2-session.md`, `docs/status.md`, `docs/architecture.md`, `docs/authoring.md`, `docs/storyboard.md` (sections 2, 6 and the N rows of the step table) and `docs/style-bible.md`, and look at the boards in `docs/art/`. Then carry out `docs/phase-2-session.md` from milestone 1 to the end without stopping to ask, except for the items under "Ask before doing". Commit after each milestone and push at the end of each milestone.

---

## The goal

**By the end, 1 Nephi can be experienced from start to finish.** Every step from N1 to N11 opens a diorama (N10 a ship at sea) that matches the N3 standard. The Tree of Life is a world you can walk into, the family has a tree, and the plates have a visible thread. It is the first release a stranger could use: someone who has never read 1 Nephi should come away knowing the story and seeing the Savior at its centre. Examples are Lehi's vision of the One descending (1 Ne 1:9), the tree as the love of God (1 Ne 11:22), and Nephi's "I will go and do" (1 Ne 3:7).

**What it is not:** books after 1 Nephi, the coda, mobile layout, or search.

## Where things stand (read before building)

- **N3 is the only diorama**, and it is the pattern to copy: `content/stages/jerusalem.yaml` and `content/moments/lehi-nephi/n3-plates-of-brass.yaml`. N1, N2 and N4–N11 have moments with summaries, refs and stages, but no `elements` and no `tier: diorama`.
- **Stages exist** for every 1 Nephi place: `jerusalem`, `valley-of-lemuel`, `judean-wilderness`, `mountain-camp`, `nahom`, `old-world-bountiful` and `land-of-first-inheritance`. N10 has no stage (it is a journey moment with a `focus` at sea). The journeys `lehi-to-lemuel`, `return-for-the-plates`, `ishmaels-family-joins`, `lemuel-to-bountiful` and `lehis-ship` exist.
- **Scale:** content offsets are metres. Kit pieces draw at 4× (`PIECE_SCALE`), standees at 7 m before that, and the whole stage at 10× on the globe (`STAGE_SCALE`). The stage radius sets the flat pad cut into the land. Every stage sits on a pad that keeps the land's own biome. Settled stages get a packed-earth patch around their buildings.
- **Art:**
  - Kit pieces are code in `src/stage/pieces.ts`, built with `Builder` (`builder.ts`) and painted by `kitMaterial.ts` (patterns, ink, lamplit windows at night). All non-hotspot pieces of a stage are merged into one mesh.
  - Standees are painted by `src/stage/figures.ts` from a character's `look`. Only the N3 cast (Lehi, Sariah, Laman, Lemuel, Sam, Nephi, Laban, Zoram) has authored looks.
  - The cave and rocks are plain blobs, and objects (the plates, the Liahona) are still primitives.
- **The portal data exists** (`content/portals/tree-of-life.yaml` with its symbols and meanings, `nephis-vision.yaml`, `lehis-throne-vision.yaml`), and the schema has a `portal` element type, but there is no portal mode in the engine yet.
- **The family relations** (`src/data/relations.ts`) and the records (`content/records/plates-of-brass-record.yaml`, `small-plates.yaml`) exist as data with no UI.

## Ground rules

1. **Purpose first** (`CLAUDE.md`). Summaries, hotspots and captions are reverent and true to the text. Where a moment points to Christ, say so plainly.
2. **Never author from memory: read the verses** (`public/data/scripture/1ne.json`, or `content/` sources). Quotations must match word for word; the content build checks them.
3. **The storyboard wins**; "decided" items are final. The stories are data: per-moment facts go in `content/`, never in `src/`.
4. **Depiction:**
   - Christ and heavenly beings are clearly human figures in white with no facial detail, radiating light (`paintDivine` in `figures.ts`). This includes the angel at the cave (1 Ne 3:29–31) and the Lord in Nephi's vision.
   - Violence is implied, not shown: Laban, Nephi bound on the ship, the brothers' anger.
5. **Look like the boards.** Every new diorama is checked against `docs/art/` and N3. Take screenshots with the screenshot tool and look at them before moving on:
   - `npm run screenshots`, or one ad-hoc shot with `SHOT_DIR=<dir> SHOT_QUERY='step=n5-tree-of-life' npx tsx tools/screenshots.ts http://localhost:5173 n5`.
   - Don't judge frame rate in the desktop browser pane: it throttles when hidden. Use `window.__renderer.info` or Playwright.
6. **Verify each milestone:** `npm test`, `npm run build:content`, `npx tsc -b`, `npx vite build`, `npx playwright test`. Never run `playwright install`.
7. **Dev server:** Vite 8 allows one dev server per project. If `npm run dev` says another is running, use it (port 5173) or stop that process first. Worker code (`tileWorker.ts`) needs a page reload to pick up changes.
8. **Licensing:** scripture is Gutenberg #17. There is no Church art, logos or modern edition text. Assets are CC0 or made by us (made in code is the default).
9. **Record decisions** in `docs/decisions.md` as you go.

### Ask before doing
- Changing a "decided" storyboard item.
- Adding an app dependency over about 200 KB gzipped.
- Anything touching the coda (X1–X3).
- Depicting any scene of Christ's mortal life inside Nephi's vision (1 Ne 11): Mary with the child, His baptism, the Twelve, the cross. Propose how it will look first, following the depiction rule. The cross in particular needs the user's view.

---

## Milestone 1: Engine work for many dioramas

1. **Stage unloading**: an LRU of open stage bundles and their merged geometry, so walking N1→N11 doesn't keep every stage's mesh alive.
2. **Several moments on one stage.** Jerusalem hosts N1 (Lehi's house) and N3 (Laban's house). The Valley of Lemuel hosts N2, N5 and N6. Check that a stage shows the right moment's elements and camera for each step, and that stepping between moments on one stage swaps elements without reloading the stage (the pop-up should replay for the new elements only).
3. **Stage tags declutter.** Standee name tags overlap when people stand close (Sam, Laman and Lemuel at the cave in N3). Give stage tags the same priority declutter as globe labels.
4. **A night sky for dioramas**: moment `lighting: night` should darken the sky and the light around the stage, not only the grade (N3; N10's storm is `storm`). Keep it readable: storybook night, deep blue, not black.
5. **Animated pieces** where the text calls for motion: the pillar of fire (N1), the Liahona's spindles (N6), the ship rocking (N10). Use shader-only or uniform-driven motion; avoid per-frame React state.

Done when: tests pass, and N1 and N3 both open correctly at Jerusalem from the scrubber and the tour.

## Milestone 2: The 1 Nephi art kit

Each item is built in `pieces.ts` (or `figures.ts`) and checked in a screenshot against the boards:
- **Camp:** a family tent with ropes and an open door, a tent cluster piece (like `houses`), a cook fire (glow), bundles, waterskins, camels or donkeys as simple painted pieces. The text says "provisions" and "tents" (1 Ne 2:4; 16:12); keep to what it names.
- **Wilderness:** proper rocks and outcrops (faceted, stone pattern, not blobs), a rewritten cave with a mouth, acacia-like trees, a river and valley piece for the Valley of Lemuel (1 Ne 2:6–9: a river running into the Red Sea).
- **Bountiful:** shore, fruit trees and wild honey (1 Ne 17:5–6), the mountain where Nephi prays, ore and a fire for the tools (1 Ne 17:9–11), and the ship under construction and finished. Upgrade `ship`. The text says it was not after the manner of men (1 Ne 18:2), so don't model it on a real historical ship.
- **Objects:** the Liahona (a round ball of curious workmanship with two spindles, 1 Ne 16:10), the plates of brass, the broken steel bow and the new wooden bow (1 Ne 16:18, 23), and Laban's sword (sheathed and implied only).
- **Looks** for Ishmael, his wife, his sons and his daughters (unnamed in the text: use `unnamedRelatives` and crowd standees), and the angel (divine rule).
- **Divine and vision figures** reuse `paintDivine`.

Done when: a single "kit sheet" debug stage (dev only, e.g. `?stage=kit-sheet`) shows every piece. That gives the user one page to review the art.

## Milestone 3: The dioramas, N1 to N11

Follow `docs/authoring.md` ("Upgrade a card to a diorama") for each. For every step:
- read the verses;
- set `tier: diorama`;
- place elements with placement mode;
- add hotspots with refs;
- add one caption quoting the key verse;
- check that the moment's teaching banner appears over the speaker;
- add a reference screenshot to `tools/screenshots.ts`.

| Step | What the scene shows (from the storyboard, checked against the verses) |
|---|---|
| N1 | Lehi's house in Jerusalem: the pillar of fire on a rock (1 Ne 1:6), Lehi on his bed, the mocking crowd. The portal frame for Lehi's throne vision stands here; if milestone 4 runs long, the frame may stay closed. |
| N2 | The family leaving the city with tents and provisions; the camp in the Valley of Lemuel by the river; Lehi's altar of stones (1 Ne 2:7). |
| N3 | Already built. Add the storyboard's other vignettes if time allows: the first ask, the treasure rejected, and the return to the tents with Sariah's joy (1 Ne 5:1–9). |
| N4 | Ishmael's household joining; Nephi bound in the wilderness and loosed (1 Ne 7:16–18). Show this with the cords falling, never a struggle. |
| N5 | Lehi telling his dream at the tents, with two portal frames (the Tree of Life, Nephi's vision). |
| N6 | The Liahona at the tent door (1 Ne 16:10); the departure toward Shazer. |
| N7 | The mountain camp: the broken bow, the new bow, Nephi asking his father where to hunt (1 Ne 16:23–24), the Liahona's writing. |
| N8 | Nahom: Ishmael's burial and the mourning of his daughters (1 Ne 16:34–35). Quiet and respectful. |
| N9 | Bountiful: the shore, the ship rising, the brothers shocked (1 Ne 17:53–55). |
| N10 | The ship at sea in the storm, with Nephi bound and then loosed (1 Ne 18:11–21). Make it a small sea stage at the moment's `focus`: water around the ship, no land pad. Its scene sits on the ocean, so check the terrain and ocean shader under it. |
| N11 | The landing: tents on the shore, beasts in the forest, ores (1 Ne 18:23–25), and Nephi beginning his plates (1 Ne 19:1). |

**Look for each:** Each scene gets a ground patch, a few trees or rocks, the cast as standees, and props. Aim for N3's density, not more. Budget per scene: under about 150 draw calls and 500k triangles with the terrain.

Done when: Play runs N1→N11 in tour mode, every step lands on a finished diorama, and the screenshots look like the boards.

## Milestone 4: The Tree of Life portal (the flagship)

Storyboard section 6.
1. **Portal mode in the engine.** A glowing storybook frame (the schema already has a `type: portal` element; `ElementView` needs to draw it) stands in the N5 diorama. Clicking it flies the camera through the frame into the portal's own world, a separate scene with its own look (dreamlike palette, parchment void, floating island). Exit returns to the exact view and step. Put the state in the store; the scene loader swaps worlds.
2. **The world:** build it from `content/portals/tree-of-life.yaml`:
   - the path, the rod of iron, the mist of darkness (fog in the shader);
   - the river of filthy water and the great and spacious building across it;
   - the tree, glowing white, with its fruit;
   - Lehi's family placed as he saw them (1 Ne 8:13–18: Sariah, Sam and Nephi come; Laman and Lemuel would not).
3. **Symbols are clickable**, and each shows its meaning quoted from the text's own interpretation, with refs (the data is already there). The tree's card should make the testimony plain: the love of God (1 Ne 11:22), shown in the condescension of God (1 Ne 11:16–33).
4. **Nephi's vision** (the second frame): if time allows, a simple panorama of scenes in sequence. Ask first about depicting the scenes of Christ's life (see "Ask before doing"). Otherwise leave the frame closed with a caption.
5. A Playwright test: open N5, click the frame, see a symbol card, exit back to N5.

## Milestone 5: Lehi's family tree and "Follow the Plates"

1. **Family tree panel** for a character (from the standee hotspot or the info panel). It shows ancestors above and descendants below from `src/data/relations.ts`. People alive in the scrubber year are highlighted. Unnamed relatives appear as a group ("the daughters of Ishmael"). Start with Lehi's and Ishmael's households.
2. **Follow the Plates, first stretch:** a gold thread on the globe and in the dioramas, from the plates of brass at Laban's house (N3) with the family to Bountiful and across the sea (N9–N11), and Nephi's own plates starting at the landing (N11), from `content/records/`. A toggle in the UI turns the thread on.

## Milestone 6: Handoff

- Update `status.md` (move Phase 2 to Done, list rough edges), `architecture.md` (portal mode, stage LRU, sea stages) and `authoring.md` (portals, the new kit pieces, family tree data). Record decisions.
- Retake all screenshots and check that the smoke test covers N1, N5 (the portal) and N11.
- Write down what Phase 3 should start with.

## If time runs short

In order of priority: milestone 3 for N1, N2, N5, N9, N11 → milestone 4 (the Tree of Life only) → milestone 2 items those scenes need → the rest of milestone 3 → milestone 1 extras (night sky, animation) → milestone 5. Leave clean seams and list what's missing in `status.md`.

## Open questions for the user (ask once, early, then carry on)

- How does the app run on the user's own laptop (frame rate, any stutter when zooming near a city)? The numbers so far come only from headless runs and the throttled preview pane.
- Are the painted standees and kit pieces close enough to the boards, or should a different direction (more texture, different proportions) be set before 30 more figures are made?
