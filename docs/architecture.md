# Architecture

How the explorer is put together, for an engineer who missed the first build session. Read [status.md](status.md) first, then this, then [authoring.md](authoring.md) when you add content.

## The big picture

```
content/**/*.yaml ──► tools/build-content.ts ──► public/data/index.json          (everything at globe tier)
  (authored)            validate + cross-check      public/data/stages/<id>.json   (one bundle per diorama)
                        + tools/check-quotes.ts     public/data/scripture/<book>.json
content/world/*  ────► tools/build-world-map.ts ──► public/world/*.png, lines.json  (data maps for the globe; minimap-old/new.png for the mini map)
                                                     docs/geography-map.svg
                                   │
                                   ▼
             src/data/content.ts (loaders, typed) ──► src/state/store.ts (zustand)
                                   │                          │
                                   ▼                          ▼
         Canvas (React Three Fiber)                 DOM UI (plain React)
           globe/  camera/  world/  stage/  render/    ui/  dev/
```

- **Content is data, and the build is strict.** YAML is validated by zod schemas (`src/data/schema.ts`). Every ref is checked against real verse counts, every quotation is checked word for word against the text, and every id a file points at must exist. A mistake fails the build rather than rendering nothing.
- **Both generated folders are gitignored** (`public/data`, `public/world`). `npm run dev` and `npm run build` regenerate them; `npm test` rebuilds the content first.
- **The app never parses YAML.** It fetches the JSON bundles: `index.json` at startup, a stage bundle when the camera comes down to a stage, a book's verses when the panel shows them.

## Module map

| Folder | What lives there |
|---|---|
| `src/data/` | Schemas, refs, years, books, step ordering (`steps.ts`), family relations, the kit piece list, loaders for the built bundles (`content.ts`). Pure functions with Vitest tests. |
| `src/state/` | The store (`store.ts`), pure timeline logic (`timeline.ts`: scrubber layout, tour neighbours, journeys at a time, stage appearance by year), the era look (`look.ts`), journey travel (`travel.ts`: which stretch of which journey links two places) and user actions (`actions.ts`: `goToStep`, `tourStep`, `cameraFor`, `cameraBetween`). |
| `src/globe/` | Coordinates and stage frames (`geo.ts`), loading and sampling the data maps (`worldData.ts`), the height and biome field with noise and stage pads (`surface.ts`, `noise.ts`), the New World enlargement applied by both builds (`enlarge.ts`), the terrain quadtree (`tiles.ts` bakes a tile, `tileWorker.ts` bakes them off the main thread, `TerrainTiles.tsx` chooses, streams and draws them), the globe shaders (`materials.ts`: land, sea and coast in one), and the `Globe`, `Coastlines` (rivers) and `Labels` components. Labels and stage tags are canvas-drawn sprites in the browser's serif font: no font file is shipped (a user decision, see decisions.md). |
| `src/camera/` | The view model and flights (`view.ts`, tested) and the input rig (`CameraRig.tsx`), which exports `liveView`. |
| `src/world/` | Things on the globe that change with time: stage markers and journeys. |
| `src/stage/` | Dioramas: the loader, the tile and elements (`Diorama.tsx`, which also picks the moment and beat a stage shows), kit pieces (`builder.ts` makes painted geometry, `pieces.ts` builds each piece, `kitMaterial.ts` paints them, `kit.tsx` merges a stage's pieces into one mesh), standees and tags (`Cutout.tsx`), painted pop-up art (`art.ts`: the manifest and an LRU of textures) and the code-painted fallback standees (`figures.ts`, from a character's `look`). |
| `src/util/` | Small shared helpers (`lru.ts`). |
| `src/render/` | Post-processing (`StorybookEffect.ts`: ink edges, era grade, grain, darkness) and the look controller (`PostFX.tsx`). |
| `src/ui/` | The DOM interface: info panel, verses, scrubber, tour controls, flashback banner. |
| `src/dev/` | Placement mode and the test hooks (`window.__app`). |
| `src/style/palette.ts` | Every color, from [style-bible.md](style-bible.md). |
| `tools/` | The content and world builds, the quote checker, the scripture parser, the screenshot tool and the art cutter (`cut-art.ts`). |
| `art-src/` | The user's generated art: `incoming/` (drop new images here), `originals/` (kept after cutting), and `sheets.yaml` (what each image holds). |
| `public/art/` | The cut painted pop-ups (WebP) and `manifest.json`, committed. |
| `tests/` | Playwright smoke tests (installed Chrome; never `playwright install`). |

## Coordinates
- **One unit is one kilometre.** The sea-level sphere has radius 6371. `+y` is north; longitude 0 is on `+x`; east turns toward `-z`, so the Americas face `+z` (`src/globe/geo.ts`).
- **Stages use a local frame in metres**: `stageMatrix(anchor, heightKm)` gives x east, y up, z south. Element offsets in content are `[east, north]` metres, so an element sits at `(e, 0, -n)` inside the stage group. Kit pieces and standees are ordinary y-up models.
- **Precision**: Three.js multiplies model and view matrices in double precision on the CPU, so metre-scale dioramas 6371 km from the origin stay steady. There is no logarithmic depth buffer; the camera rig sets near and far from the altitude every frame.

## Data flow at runtime
1. `App` loads `index.json` and the world maps through `use()` (Suspense).
2. **The store holds what the user chose**: the step, the year, the order, the mode, the selection, the camera target, the morph and the quality. Derived values (era, look, visible journeys, stage appearance) are computed from these, never stored twice.
3. **`goToStep(index, id, { beat })`** sets the step, the beat, the year and the lighting, and asks the camera for `cameraBetween(from, step, beat)`: `cameraFor(step, beat)`, plus a route when a journey links the two places, so the camera travels the trail while `store.travel` runs the journeys' time along with it. The scrubber, the tour, the markers and the URL all go through it. **`goToBeat(index, beat)`** changes beats within a step; the camera moves only when the beat sets a camera or plays on another stage.
4. **Per-frame state stays out of React**: `liveView` (the camera), `openTile` (the open stage), `currentLook` (the eased era grade) and `WORLD_UNIFORMS` (shader uniforms) are plain objects read in `useFrame`.
5. **Beats.** A moment's `beats` are small scenes. The index carries their summaries (title, text, refs, caption, stage, lighting, camera); their elements live in the stage bundles. A stage bundle lists every diorama moment that plays there, even for one beat: `{ elements, beats: (Element[] | null)[] }`, where null means that beat plays on another stage. `activeScene` in `Diorama.tsx` picks what a stage shows: the current step and beat if they play here, else the most recent moment that played here at its last beat here. The tour (`tourNeighbour` in `timeline.ts`) steps through beats before steps, and going back lands on the previous step's last beat. Elements are keyed by id, so a figure in consecutive beats stays and walks to its new place; the stage's and moment's kit is one merged mesh, and a beat's own kit a second small one, so changing beats never rebuilds the city.

## Level of detail and loading (plan §5)
| Tier | Camera distance | What draws |
|---|---|---|
| Globe | > 3000 km | Coarse terrain tiles (levels 0–3), region labels, markers, journeys |
| Region | 3000 – 150 km | Finer tiles, place labels by rank; the New World uses its detail patch (about 9 km cells) for biomes and relief |
| Stage | < 150 km | The nearest active stage within 30 km of the focus loads its bundle (`StageLoader`); its pieces pop up when the camera is within 4 stage radii |

- **Terrain is a quadtree of tiles** on the six cube faces (64 × 64 cells each, levels 0–13). Every frame `TerrainTiles` walks the tree, culls by horizon and frustum, and splits a tile when its cells would be larger than `TARGET_PX` on screen. Missing tiles are baked by 1–3 workers, nearest first; until all four children are ready the parent draws. Tiles are cached (LRU of 500). Each vertex carries the imagined and the real positions and colors; the coda's morph is one uniform (`uMorph`).
- **Detail is limited to the story lands**: outside the Old World story box, the New World detail box and 250 km around stages, tiles stop at level 5 (`storyMaxLevel` in `TerrainTiles.tsx`).
- **Heights** come from `Surface.height` (`surface.ts`): the data maps' relief, plus fBm noise from 40 km down to the tile's cell size, plus coastal wiggle; stage pads are flattened. Everything that sits on the ground (markers, labels, journeys, the stage camera) asks `surface.groundKm`.
- **Journey trails are painted by the terrain shader** from a data texture of great-circle segments (`src/globe/trails.ts`, fed by `src/world/Journeys.tsx`), so they lie exactly on the ground. Up to 256 segments at once.
- **One stage is open at a time.** Bundles are cached by `loadStage` in an LRU of 8. A diorama frees its merged geometry, tag textures and hotspot pieces when it closes or rebuilds. Painted art textures (`art.ts`) and code-painted standees (`figures.ts`) are LRUs of 64 that dispose what they drop; three uploads a dropped texture again if something still draws it.
- **Terrain tiles under drawn tiles are never evicted**, and culling refreshes the camera matrix first; otherwise the ground flickered as a stage loaded (`tests/terrain.spec.ts`).
- **Budgets**: under 150 draw calls and 500k triangles. At region zoom the terrain is about 80–110 tiles. A diorama's kit is one draw call plus one per hotspot piece and per standee. Check with `?perf` (r3f-perf, dev builds only) or `window.__renderer.info` in dev.

## The look
- `src/style/palette.ts` is the only source of colors; the shaders read it.
- **Terrain**: flat biome color per facet, a three-step toon ramp on each facet's tilt relative to flat ground, a gentle sphere term and a slight lift with height (`materials.ts`).
- **Ocean**: drawn by the terrain shader where the ground is below sea level: hard bands by distance from the shore (the G channel of the data maps), wobbled by noise, drifting foam rings, and an ink coastline from the height's screen derivative.
- **Kit pieces**: one shader (`kitMaterial.ts`) with a warm/cool toon ramp, procedural patterns per face, ink on face edges, contact shadow, lamplit windows at night (`uNight`) and the pop-up (`uPop`).
- **Post-processing** (high quality): one pass for ink edges from depth, the era grade, the darkness, paper grain and a vignette. Low quality skips it and shows the grade as DOM overlays.
- **Era look**: `lookFor(year, eraMood, lighting)` in `src/state/look.ts`. Golden for the visit of Christ and the Era of Peace (with a gold atmosphere rim), cool from AD 201, darkness for a moment lit `darkness`.

## Extension points

### A new element type
1. Add it to the `Element` union in `src/data/schema.ts` (with `...ElementBase`).
2. Add any checks to `tools/build-content.ts` (see how `kit` pieces are checked).
3. Render it in `ElementView` in `src/stage/Diorama.tsx`. It gets range, appearance filtering, hotspots, pop-up and placement for free.

### Painted art
Pose names live in `src/data/poses.ts`, each with the nearest code-painted stance for characters without a painting. To add art: write a prompt batch (`docs/art/prompts-batch-<n>.md`), list each image's cells in `art-src/sheets.yaml`, and when the images arrive run `npx tsx tools/cut-art.ts` (it reads `art-src/incoming/`). `Cutout` draws a character's painting for the beat's pose, then the first of the pose's `alt` poses that has a painting, then their standing painting, then the code-painted standee (a lying pose with no painting goes straight to the code-painted figure, since a standing painting can't lie down). A `crowd` of 16 or fewer with a `pose` or `art` stands as standees (`StandeeCrowd` in `Diorama.tsx`); `art: townsperson` uses the scenery paintings `townsperson-1..6` in turn. Objects take `variant` paintings; `scenery` elements are painted set-pieces (the cave) that fall back to the kit piece of the same name.

### A new kit piece
Add the name to `KIT_PIECES` (`src/data/kit-pieces.ts`); TypeScript then requires a builder in `PIECE_BUILDERS` (`src/stage/pieces.ts`). A builder draws in metres before the 4× piece scale, with `b.box`, `b.cylinder`, `b.blob` and `b.poly`, giving each part a palette color and a pattern (`PAT.stone`, `PAT.plaster`, `PAT.wood`, `PAT.window`...). Use `opts.seed` for variations, so each element looks the same on every visit. A kit element's `variant` reaches the builder as `opts.variant` (`beast` takes `ox`, `goat`, `horse`...; `ore` takes `gold` or `copper`); a `scenery` element without its painting passes the rest of its art name as the variant, so `beast-ox` falls back to a `beast` ox. Water uses `PAT.water` (`stream`, `sea`), a moving ripple in the kit shader.

### A new appearance state
Add it to `Appearance` in the schema, give it an icon in `src/world/icons.ts`, and use it in stage `states` and element `states` filters.

### A new portal world
Portals are data (`content/portals/`) with a frame moment. The portal element (`type: portal`) draws a cloud (`VisionCloud`). A portal with `beats` and a `stage` opens as a world: `src/state/portal.ts` (`enterPortal`, `leavePortal`, `portalTourStep`, which `tourStep` asks first) sets `portal` in the store, and while it is set `beat` is the portal's beat. Every swap runs under a white veil (`veil`, drawn by `Veil` in `App`). `App`'s `World` then renders `src/portal/DreamWorld.tsx` instead of the globe: the same `Diorama`, fed a stand-in bundle (`portalBundle`, anchored in the open ocean at `DREAM_AT`) and a forced scene, with the world's own shapes as children. Symbols register in `elementObjects` as `symbol-<id>`. A new vision world is another component like `DreamWorld`, chosen by portal id.

### A new lighting preset or era mood
Add the preset to the moment `lighting` enum and a case in `lookFor`. Add a mood to `MOODS` in the palette and the `Era` schema.

## Testing
- `npm test`: Vitest unit tests (data, refs, steps, relations, geography constraints, geo frames, the camera, timeline, look). It rebuilds the content first.
- `npm run test:e2e`: the Playwright smoke test in the installed Chrome (`PW_CHANNEL=msedge` for Edge). It reuses a running dev server on port 5173. Tests reach the 3D scene through `window.__app` (`src/dev/TestHooks.tsx`), never through pixel guessing.
- `npm run screenshots`: reference images in `docs/screenshots/`, from URL views (`src/urlState.ts`).
