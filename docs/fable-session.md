# Session brief: "Set up the world" (Fable: decisions and foundations)

_Revised 2026-12-16. A one-time brief for a single Fable session. Fable makes the choices that are hard to undo and need judgment across the whole book, proves them where paper isn't enough, and writes the plan that Opus sessions build from. Later sessions work from [status.md](status.md) and the docs this session writes._

## How to start the session

Paste this as the first message:

> Read `CLAUDE.md`, `docs/fable-session.md`, `docs/storyboard.md`, `docs/plan.md` and `docs/status.md`, in that order. Then carry out `docs/fable-session.md` from milestone 1 to the end without stopping to ask, except for the items under "Ask before doing". Commit and push after each milestone.

---

## Who does what

**Fable (this session) decides.** The data contract, the New World geography, the art direction, the engine architecture, and the ordered work plan for Opus.

**Opus (later sessions) builds.** Authoring the 107 steps, teachings and characters. The world-map build tool, the globe, post-processing and labels. The store, camera, scrubber, tour and info panel. The N3 reference diorama, placement mode, and the tests and screenshots for all of it.

**Rule of thumb:** if a choice would be expensive to change once Opus has written content or code against it, Fable makes it here and writes it down. If the work applies a pattern that is already decided, leave it for Opus.

## Ground rules

1. **Purpose first.** `CLAUDE.md`: every scene, summary and design choice is a testimony of Jesus Christ. Summaries are reverent and accurate to the text, say plainly where a moment points to Christ, and never invent doctrine or events.
2. **The storyboard wins** over the plan where they differ. Items marked "decided" in `storyboard.md` are final.
3. **The code is an engine and the stories are data.** Per-moment, per-place and per-person facts go in `content/`, never in `src/`.
4. **Keep the build green.** At each milestone, `npm test`, `npm run build:content` and `tsc -b` pass.
5. **Commit and push at the end of each milestone** to the current working branch.
6. **Network:** `naturalearthdata.com` is blocked; use `raw.githubusercontent.com/nvkelso/natural-earth-vector/...`.
7. **Licensing:** scripture is Gutenberg #17. No Church art, logos or modern-edition text. Assets are CC0 or ours.

### Ask before doing
- Changing any "decided" item in the storyboard.
- Adding a dependency over about 200 KB gzipped to the app bundle.
- Anything touching the coda (X1–X3) beyond placeholder cards. The user supplies the Joseph Smith source later.

### Decide yourself, and record it
Everything else. Write each notable decision as one line in `docs/decisions.md` (create it), with the reason.

---

## Milestone 1: The data contract

Everything Opus writes is written against this, so design it carefully.

- **Schemas** in `src/data/schema.ts`:
  - **Stage:** place, anchor, radius, region, appearance states over time, camera default, optional base elements.
  - **Moment:** stage, `year` (plus `range`), `order` within the year, `tier: diorama | card`, cast, props, element placements (meter offsets), captions/hotspots, refs, summary, `era`, optional `chapterTitle`.
  - **ChronicleCard, Teaching, VisionPortal, Journey** as in the storyboard. Journey waypoints can point at stages or lat/lon.
  - **Character** relations rich enough for the family trees in storyboard §5, and **record-keeper handoffs** modelled so "Follow the Plates" can be derived.
  - **Era** loses `scrubberWeight`.
- **`docs/data-model.md`:** specify the derived data precisely enough that Opus can implement it without judgment calls: step order by `(year, order)`, reading order from each step's first ref, flashback labels ("80 years earlier"), the chapter-coverage warning, and the index and per-stage bundles. Cover the edge cases: the Ether and Zeniff flashbacks, moments spanning years, `approx` years, and "the Nth year of the judges" = 92 − N BC.
- **Exemplars:** migrate the sample content, and write one of each shape for Opus to copy: N3 as a diorama moment, one card moment, one teaching with key verses and summary, one journey, and Lehi with full relations. Write them from the verses in `content/scripture/verses.json`. They must validate.
- **Fix the doc inconsistency:** `plan.md` says 600 BC is stored as -599; `time.ts` stores -600. Keep `time.ts` and fix the plan.

**Leave to Opus:** implementing the derived data in the build, and its tests.

## Milestone 2: The geography

The New World is one artistic interpretation that must satisfy the text's internal geography. This is the hardest creative call in the project.

- **`docs/geography.md`:** write out the constraints, each with its refs, before drawing anything:
  - Land southward and land northward joined by a **narrow neck** with a "narrow pass", about a day and a half across (Alma 22:32).
  - The **narrow strip of wilderness** from east sea to west sea, dividing Nephi from Zarahemla (Alma 22:27).
  - **The Sidon** rises near Manti and flows north past Zarahemla; Gideon to its east, Melek and Ammonihah to the west.
  - Nephi lies higher than Zarahemla. Lehi lands on the west coast.
  - The east-coast forts near the east sea; Antiparah, Judea and Cumeni on the south-west frontier; Bountiful just south of Desolation at the neck.
  - Land northward: Desolation, the hill Shim, Ramah/Cumorah by Ripliancum, Moron.
  - Stated travel times roughly consistent with map distances (include a check table).
- **The map design:** `content/world/newworld.geojson` with coastlines, rivers, named regions and the control shapes for relief (ridges, valleys, the Sidon basin). Scale about that of Central America, in the Americas' longitude band.
- **Coordinates for every stage** (about 40) in content.
- **A rendered map image** in `docs/geography.md`. A quick script is fine; it only has to show that the constraints hold.

**Leave to Opus:** `tools/build-world-map.ts`, the Natural Earth merge, heightmap generation and the `public/` outputs.

## Milestone 3: The art direction

- Start from the user's chosen style-board images in `docs/art/` (from [art/style-board-prompts.md](art/style-board-prompts.md)). **If none are there, ask the user for them before locking the palette.**
- **`docs/style-bible.md`:** palette hex codes (biomes, ocean bands, era colors, people tints), toon ramp, outline weight, paper grain, cutout rules (white border, base disk), the depiction of Christ and angels, and "violence implied, not shown". Include the era-lighting intent (golden in the Era of Peace, cooling after AD 201, the three days of darkness at AD 34) and the X1 morph intent.
- **One small proof:** a test scene with a patch of globe terrain, the ocean bands and one cutout, rendered to `docs/screenshots/` with Playwright (Chromium is pre-installed; don't run `playwright install`). It only needs to show that the bible produces the intended look. Mark the code as a starting point.

**Leave to Opus:** the full globe, ocean, post-processing, labels, era lighting, the X1 morph and performance work.

## Milestone 4: The architecture

**`docs/architecture.md`**, written as the design Opus builds:
- the module map and data flow (YAML → build → bundles → store → render);
- the store shape (zustand state and actions: step, derived year, mode, selection, camera target);
- the camera rig and zoom tiers (plan §5);
- the local tangent-frame math (meter offsets to sphere positions), as a formula Opus can implement and test;
- LOD and loading;
- the diorama pattern: stage loading, element types, cutouts, hotspots and fade-in;
- the extension points (a new element type, appearance or portal world);
- the performance budgets from plan §5.

Where a type is the contract between modules (the element registry, the store), put it in `src/` as a typed stub.

Also start **`docs/authoring.md`** with the parts that need judgment: the summary voice (three good examples and one bad one) and pointers to the exemplars from Milestone 1. Opus writes the step-by-step guides.

## Milestone 5: The Opus work plan

Later sessions keep going with only these docs and the code, so write them for a capable engineer who missed this session.

- **Rewrite `docs/status.md`** as what's done plus an ordered list of work packages, each sized for one Opus session, with its goal, the docs to read, the outputs, dependencies, and a definition of done (the checks above plus `vite build` and screenshots for visual work). Suggested order:
  1. **Content build v2:** derived data, tests (including the Ether and Zeniff flashbacks).
  2. **The 107-step skeleton**, split by book range: every step with id (`n3-plates-of-brass`), year, refs, era, tier and a 1–2 sentence summary from the verses; about 16 journeys; all teachings (key verses for 1 Nephi and C5a–C7c only); characters for 1 Nephi plus record keepers and kings. Done when the build reports zero uncovered chapters.
  3. **World-map build tool.**
  4. **Globe and art,** following the style bible.
  5. **Engine:** store, camera, scrubber, tour, info panel, map markers.
  6. **N3 reference diorama,** placement mode and the Playwright smoke test (app loads; 590 BC shows Lehi's trail; zooming to Jerusalem loads N3; clicking Laban's house opens 1 Ne 3–4).
  7. **Phases 2–8,** as in "What comes after".
- **`CLAUDE.md`:** keep the purpose section word for word. Add commands, conventions (years, refs, ids), the docs to read first, and a line that geography, the style bible and `decisions.md` aren't reopened without asking the user.
- **`docs/decisions.md`:** complete.

---

## If time runs short

Cut in this order: the art proof render, the travel-time check table, the exemplars beyond N3 and Lehi, the typed stubs in `src/`.

**Never cut:** the schemas, the data-model spec, the geography doc with stage coordinates, the style bible, the architecture doc, or the Opus work plan.

## What comes after (for later sessions)

1. **Phase 2, the 1 Nephi release:** N1–N11 as dioramas on N3's pattern, the Tree of Life portal, the Lehi household tree, the first stretch of "Follow the Plates", and about 15 cutouts.
2. **Phases 3–7, book by book:** key verses and teaching summaries, the "diorama first" moments from the storyboard's priority list, and the people with their relations.
3. **Phase 8, polish:** search, deep links, accessibility, touch.

Each later session starts from `docs/status.md` and ends by updating it.
