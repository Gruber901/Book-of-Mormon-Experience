# Session brief: the first build session (Phase 1 foundations)

_Revised 2026-12-16. This is a one-time brief for the first build session: one long, autonomous Opus session. Later sessions work from [status.md](../status.md) and the handoff docs this session writes._

## How to start the session

Paste this as the first message:

> Read `CLAUDE.md`, `docs/archive/first-build-session.md`, `docs/storyboard.md`, `docs/plan.md` and `docs/status.md`, in that order. Then carry out `docs/archive/first-build-session.md` from milestone 1 to the end without stopping to ask, except for the items under "Ask before doing". Commit and push after each milestone.

---

## Why this session is different

Every later session builds on what this one decides: the data model, the shape of the world, the look, and the engine's seams. Those choices are hard to undo, and they need judgment across the whole book. Content authoring (one book after another), more dioramas, and UI features are repetitive work on stable foundations, so later sessions handle them.

**This session's job:** leave behind a world that is complete, true to the text, and good to look at. That means a globe with the real Old World and the invented New World, all 107 storyboard steps in the data and on a working scrubber, and an engine whose patterns later sessions copy instead of invent.

**It is not this session's job** to build dioramas beyond one reference stage, to make character art, or to finish the whole UI.

## Ground rules

1. **Purpose first.** `CLAUDE.md`: every scene, summary and design choice is a testimony of Jesus Christ. Summaries are reverent and accurate to the text. Where a moment points to Christ (prophecies of Him, the atonement, His visit), the summary says so plainly. Never invent doctrine or events; quote or paraphrase the verses.
2. **The storyboard wins** over the plan where they differ. Decisions marked "decided" in `storyboard.md` are final. Don't reopen them.
3. **The code is an engine and the stories are data.** Any per-moment, per-place or per-person fact goes in `content/`, never in `src/`.
4. **Verify everything you build.** At each milestone these must pass: `npm test`, `npm run build:content`, `tsc -b`, and `vite build`. For anything visual, take Playwright screenshots (Chromium is pre-installed; don't run `playwright install`), look at them, and iterate until they look right. Keep the final screenshots in `docs/screenshots/`.
5. **Commit and push at the end of each milestone** to the current working branch, with a clear message.
6. **Network:** `naturalearthdata.com` and most data sites are blocked. GitHub is reachable: use `raw.githubusercontent.com/nvkelso/natural-earth-vector/...` for Natural Earth. If you can't get real elevation data, derive Old World relief from Natural Earth land, lakes, rivers and a hand-made relief mask rather than stalling.
7. **Licensing:** the scripture text is Gutenberg #17 (public domain). Use no Church art, logos, or the modern Church edition's text. Assets must be CC0 or made by us.

### Ask before doing
- Changing any "decided" item in the storyboard.
- Adding a dependency over about 200 KB gzipped to the app bundle. Dev-only tools are fine.
- Anything touching the coda (X1–X3) beyond placeholder cards. The user supplies the Joseph Smith source text later.

### Decide yourself, and record it
Anything else: library choices, file layout, exact coordinates, colors, shader details. Write each notable decision as one line in `docs/decisions.md` (create it), with the reason.

---

## Milestone 1: Data model v2 (the contract everything else uses)

Implement the "Next: Phase 1, step 1" list in `status.md`, designed carefully because every later session writes content against it.

- **Schemas** (`src/data/schema.ts`):
  - **Stage:** place, anchor, radius, region, appearance states over time, camera default, and optional base elements.
  - **Moment:** stage, `year` (plus `range` if it spans years), `order` within the year, `tier: diorama | card`, cast, props, element placements (offsets in meters), captions/hotspots, refs, summary, `era`, and optional `chapterTitle` (for the visit of Christ).
  - **ChronicleCard, Teaching, VisionPortal, Journey** as in the storyboard. Journey waypoints can point at stages or lat/lon.
  - **Character** `relations` must be enough to build the family trees in storyboard §5 (parents, spouses, children). **Record-keeper handoffs** must be modelled in data so the "Follow the Plates" thread can be derived later.
  - **Era** loses `scrubberWeight`.
- **Derived data in the build:**
  - The ordered step list for the scrubber, sorted by `(year, order)`.
  - Reading order, derived from each step's first ref.
  - Flashback labels: whenever reading order jumps back in time, generate text such as "80 years earlier".
  - The chapter-coverage warning.
  - An index bundle plus per-stage bundles.
- **Fix a doc inconsistency:** `plan.md` says 600 BC is stored as -599, but `src/data/time.ts` stores years as written (-600). Keep the `time.ts` convention and fix the plan text.
- **Migrate** the sample content to the new shapes and delete the old `scenes/` and `events/` types.
- **Tests:** reading-order derivation (including the Ether and Zeniff flashbacks), step ordering, coverage, and the relation graph.

## Milestone 2: The 107-step skeleton (all of the book in data)

Author every step in `storyboard.md` §8 as content, so the scrubber and tour are complete from day one.

- **For every step:** id (use the storyboard numbers in the id, e.g. `n3-plates-of-brass`), stage or card, year (with `approx` and the text's own date phrase where there is one), refs, era, `tier: card` by default, and a 1–2 sentence summary written from the verses.
- **Every stage** (about 40) gets a location entry. Coordinates for New World stages come from Milestone 3, so do that first or iterate.
- **About 16 journeys**, with waypoints and years.
- **Teachings:** create all of them (about 40) with title, speakers, audience, moment and refs. For the 1 Nephi teachings and the visit of Christ (C5a–C7c), also choose the key verses and write the summaries. For the rest, leave `keyVerses` empty; later sessions fill them in.
- **Characters:** everyone named in 1 Nephi, with full relations, plus the record keepers and kings the genealogy layers need.
- **The build must report zero uncovered chapters.**
- Read the actual verses for each step (`content/scripture/verses.json`). Don't author from memory. Check years against the text's dates, e.g. "the Nth year of the reign of the judges" is year 92 − N BC.

## Milestone 3: The world map (the hardest creative work, so do it with care)

Design the New World. It is one artistic interpretation, and it must satisfy the text's internal geography. Write the constraints out first in `docs/geography.md`, each with its refs, then draw the map to meet them:

- Land southward and land northward, joined by a **narrow neck** with a "narrow pass", about a day and a half's journey across for a Nephite (Alma 22:32).
- The **narrow strip of wilderness** runs from the east sea to the west sea and divides Nephi from Zarahemla (Alma 22:27).
- **The Sidon** rises in the southern wilderness near Manti and flows north past Zarahemla. Gideon is on its east side. Melek and Ammonihah are to the west.
- The land of Nephi lies higher than Zarahemla ("up" and "down" in the text). Lehi lands on the west coast (the land of first inheritance).
- The east-coast forts (Moroni, Lehi, Morianton, Gid, Mulek, Nephihah, Omner) lie near the east sea. Antiparah, Judea and Cumeni are on the south-west frontier. Bountiful lies just south of Desolation at the neck.
- Land northward: Desolation, the hill Shim, Ramah/Cumorah "by the waters of Ripliancum", Moron.
- Travel times stated in the text should be roughly consistent with the distances on the map.

**Outputs:**
- `content/world/newworld.geojson` (coastlines, rivers and named regions).
- A painted heightmap. Generate it in code from control shapes (ridges, valleys, the Sidon basin) so it can be edited and regenerated.
- `tools/build-world-map.ts`. It combines Natural Earth (with the Americas removed) and the New World into an equirectangular biome/color map, a heightmap and coastline line data in `public/`.
- Coordinates for every stage.

The New World sits in the Americas' longitude band. Keep it believable in size: about the scale of Central America, not a continent.

Also write `docs/geography.md`: the constraints and the refs that support each one, plus a rendered map image. This document is what later sessions follow when they place anything.

## Milestone 4: The globe and the art direction

Build the visual language that every later diorama must match. Start from the user's chosen style-board images in `docs/art/` (made from [art/style-board-prompts.md](../art/style-board-prompts.md)): a warm, painterly family-board-game look, with characters detailed enough to be charming but simple enough to reproduce. If no images are there yet, ask the user for them before you lock the palette. Write `docs/style-bible.md` first: palette hex codes (terrain biomes, ocean bands, era colors, people tints), toon ramp, outline weight, paper grain, cutout rules (white border, base disk), the depiction rules for Christ and angels, and "violence implied, not shown".

Then build:
- **Globe:** a low-poly cube-sphere displaced by the heightmap and flat-shaded by biome. A toon ocean with banded color and coastal foam. Coastline outlines. An atmosphere rim.
- **Post-processing:** outlines, paper grain and warm grading, with a quality toggle.
- **Labels:** troika SDF text that fades with altitude.
- **Era lighting hooks,** wired to the year even if they're simple at first:
  - the globe goes golden for the Era of Peace and cools after AD 201;
  - the three days of darkness at AD 34.
- **Prove the morph:** the X1 cross-fade from the imagined New World to the real Americas. A basic version is enough.

Iterate with screenshots until it looks like a hand-made storybook globe, not a default Three.js demo. Check performance against plan §5. Use r3f-perf in dev.

## Milestone 5: Engine skeleton (the patterns later sessions will copy)

- **Store** (zustand): current step, year derived from the step, mode (tour, explore, or inside a portal), selection, and camera target.
- **Camera rig:** globe orbit, fly-to a lat/lon and distance, and the zoom tiers (globe, region, stage) from plan §5.
- **Local tangent-frame math:** converting meter offsets to positions on the sphere, with tests.
- **Scrubber:** step-based widths, era bands, scroll-shaped ticks on moments with a teaching, the star at AD 34, the year label, keyboard control.
- **Tour:** Next, Previous and Play; reading order by default with a chronological toggle; the flashback banner.
- **Info panel:** the moment card (summary, refs, verses loaded from the per-book files), and teaching cards with their three levels.
- **Map markers:** card-tier moments, journeys drawn up to the current year, and stage appearance by year.
- **One reference diorama: N3 (the plates of brass) at Jerusalem.** Use simple kit pieces (primitive or CC0, recolored to the palette) and placeholder cutouts: a colored silhouette on a base disk with a name label. Its job is to set the patterns for stage loading, element placement, cutouts, hotspots and the scene fade-in, so make the code clean and reusable.
- **Dev placement mode:** click the terrain, get lat/lon or a stage offset, copy YAML.
- **Playwright smoke test:**
  - the app loads;
  - scrubbing to 590 BC shows Lehi's trail;
  - zooming into Jerusalem loads N3;
  - clicking Laban's house opens 1 Ne 3–4.

## Milestone 6: Handoff (as important as the code)

Later sessions keep going with only these docs and the code, so write them for a capable engineer who missed this session.

- **`docs/architecture.md`:** module map, data flow (YAML → build → bundles → store → render), how LOD and loading work, where to add new things, and the extension points (a new element type, a new appearance, a new portal world).
- **`docs/authoring.md`:** step-by-step guides with copy-paste examples:
  - add a moment;
  - upgrade a card to a diorama;
  - add a teaching;
  - add a journey;
  - place things with placement mode;
  - write a summary in the right voice (three good examples and one bad one).
- **`docs/status.md`:** rewritten to show what's done, what's next, and a short prioritised backlog. The backlog should follow the Phase 2–8 roadmap below.
- **`CLAUDE.md`:** keep the purpose section word for word. Add short sections for commands, conventions (years, refs, ids) and "read these docs first".
- **`docs/decisions.md`:** complete.

---

## If time runs short

Cut in this order, from first to cut to last:
1. Polish of the X1 morph
2. Placement mode
3. Era lighting beyond a basic version
4. Teaching summaries outside 1 Nephi and 3 Nephi
5. The N3 diorama's level of detail (keep the patterns, cut the dressing)

**Never cut:** the data model, the 107 steps with refs, the geography doc and map, the style bible, or the handoff docs.

## What comes after (for later sessions)

1. **Phase 2, the 1 Nephi release:**
   - N1–N11 as dioramas, following N3's pattern.
   - The Tree of Life portal.
   - The Lehi household tree.
   - "Follow the Plates", first stretch.
   - About 15 cutouts.
2. **Phases 3–7, book by book.** Each one:
   - fill in key verses and teaching summaries;
   - upgrade the "diorama first" moments from the storyboard's priority list;
   - add the people and their relations.
3. **Phase 8, polish:** search, deep links, accessibility, touch.

Each later session should start from `docs/status.md` and end by updating it.
