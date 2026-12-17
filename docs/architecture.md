# Architecture

How the explorer is put together, for an engineer who missed the first build session. Read [status.md](status.md) first, then this, then [authoring.md](authoring.md) when you add content.

## The big picture

```
content/**/*.yaml ──► tools/build-content.ts ──► public/data/index.json          (everything at globe tier)
  (authored)            validate + cross-check      public/data/stages/<id>.json   (one bundle per diorama)
                        + tools/check-quotes.ts     public/data/scripture/<book>.json
content/world/*  ────► tools/build-world-map.ts ──► public/world/*.png, lines.json  (data maps for the globe)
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
| `src/state/` | The store (`store.ts`), pure timeline logic (`timeline.ts`: scrubber layout, tour neighbours, journeys at a time, stage appearance by year), the era look (`look.ts`) and user actions (`actions.ts`: `goToStep`, `tourStep`, `cameraFor`). |
| `src/globe/` | Coordinates and stage frames (`geo.ts`), loading and sampling the data maps (`worldData.ts`), baking terrain (`terrain.ts`), the globe shaders (`materials.ts`), and the `Globe`, `Coastlines` and `Labels` components. Labels and stage tags are canvas-drawn sprites in the browser's serif font: no font file is shipped (a user decision, see decisions.md). |
| `src/camera/` | The view model and flights (`view.ts`, tested) and the input rig (`CameraRig.tsx`), which exports `liveView`. |
| `src/world/` | Things on the globe that change with time: stage markers and journeys. |
| `src/stage/` | Dioramas: the loader, the tile and elements (`Diorama.tsx`), kit pieces (`kit.tsx`), standees and tags (`Cutout.tsx`). |
| `src/render/` | Post-processing (`StorybookEffect.ts`: ink edges, era grade, grain, darkness) and the look controller (`PostFX.tsx`). |
| `src/ui/` | The DOM interface: info panel, verses, scrubber, tour controls, flashback banner. |
| `src/dev/` | Placement mode and the test hooks (`window.__app`). |
| `src/style/palette.ts` | Every color, from [style-bible.md](style-bible.md). |
| `tools/` | The content and world builds, the quote checker, the scripture parser and the screenshot tool. |
| `tests/` | Playwright smoke tests (installed Chrome; never `playwright install`). |

## Coordinates
- **One unit is one kilometre.** The sea-level sphere has radius 6371. `+y` is north; longitude 0 is on `+x`; east turns toward `-z`, so the Americas face `+z` (`src/globe/geo.ts`).
- **Stages use a local frame in metres**: `stageMatrix(anchor, heightKm)` gives x east, y up, z south. Element offsets in content are `[east, north]` metres, so an element sits at `(e, 0, -n)` inside the stage group. Kit pieces and standees are ordinary y-up models.
- **Precision**: Three.js multiplies model and view matrices in double precision on the CPU, so metre-scale dioramas 6371 km from the origin stay steady. There is no logarithmic depth buffer; the camera rig sets near and far from the altitude every frame.

## Data flow at runtime
1. `App` loads `index.json` and the world maps through `use()` (Suspense).
2. **The store holds what the user chose**: the step, the year, the order, the mode, the selection, the camera target, the morph and the quality. Derived values (era, look, visible journeys, stage appearance) are computed from these, never stored twice.
3. **`goToStep(index, id)`** sets the step, the year and the moment's lighting, and asks the camera for `cameraFor(step)`. The scrubber, the tour, the markers and the URL all go through it.
4. **Per-frame state stays out of React**: `liveView` (the camera), `openTile` (the open stage), `currentLook` (the eased era grade) and `WORLD_UNIFORMS` (shader uniforms) are plain objects read in `useFrame`.

## Level of detail and loading (plan §5)
| Tier | Camera distance | What draws |
|---|---|---|
| Globe | > 3000 km | Cube-sphere terrain (128 × 128 cells per face), ocean, coastlines, region labels, markers, journeys |
| Region | 3000 – 150 km | The same, plus place labels by rank; the New World uses its detail patch (about 9 km cells) |
| Stage | < 150 km | The nearest active stage within 25 km of the focus loads its bundle (`StageLoader`); its pieces pop up when the camera is within 12 km |

- **Terrain is baked once per quality level** on the CPU from the data PNGs. Each vertex carries the imagined and the real positions and colors; the coda's morph is one uniform (`uMorph`).
- **One stage is open at a time.** Bundles are cached by `loadStage`; there is no unloading yet (add an LRU when there are many dioramas).
- **Budgets**: under 150 draw calls and 500k triangles. At region zoom the globe uses about 28 calls and 445k triangles. Check with `?perf` (r3f-perf, dev builds only) or `window.__renderer.info` in dev.

## The look
- `src/style/palette.ts` is the only source of colors; the shaders read it.
- **Terrain**: flat biome color per facet, a three-step toon ramp on each facet's tilt relative to flat ground, a gentle sphere term and a slight lift with height (`materials.ts`).
- **Ocean**: hard bands by distance from the shore (the G channel of the data maps), wobbled by noise, with drifting foam rings.
- **Post-processing** (high quality): one pass for ink edges from depth, the era grade, the darkness, paper grain and a vignette. Low quality skips it and shows the grade as DOM overlays.
- **Era look**: `lookFor(year, eraMood, lighting)` in `src/state/look.ts`. Golden for the visit of Christ and the Era of Peace (with a gold atmosphere rim), cool from AD 201, darkness for a moment lit `darkness`.

## Extension points

### A new element type
1. Add it to the `Element` union in `src/data/schema.ts` (with `...ElementBase`).
2. Add any checks to `tools/build-content.ts` (see how `kit` pieces are checked).
3. Render it in `ElementView` in `src/stage/Diorama.tsx`. It gets range, appearance filtering, hotspots, pop-up and placement for free.

### A new kit piece
Add the name to `KIT_PIECES` (`src/data/kit-pieces.ts`); TypeScript then requires an entry in `PIECES` (`src/stage/kit.tsx`). To use a model instead of primitives, load a CC0 or home-made glTF in that entry and recolor it with `toon(color)`.

### A new appearance state
Add it to `Appearance` in the schema, give it an icon in `src/world/icons.ts`, and use it in stage `states` and element `states` filters.

### A new portal world
Portals are data (`content/portals/`) with a frame moment. The portal element (`type: portal`) draws a frame today; a portal world is a new mode (`mode: 'portal'` in the store) that swaps the scene for the vision's own stage. Build it as a separate component tree under `src/portal/` and switch on the mode in `App`.

### A new lighting preset or era mood
Add the preset to the moment `lighting` enum and a case in `lookFor`. Add a mood to `MOODS` in the palette and the `Era` schema.

## Testing
- `npm test`: Vitest unit tests (data, refs, steps, relations, geography constraints, geo frames, the camera, timeline, look). It rebuilds the content first.
- `npm run test:e2e`: the Playwright smoke test in the installed Chrome (`PW_CHANNEL=msedge` for Edge). It reuses a running dev server on port 5173. Tests reach the 3D scene through `window.__app` (`src/dev/TestHooks.tsx`), never through pixel guessing.
- `npm run screenshots`: reference images in `docs/screenshots/`, from URL views (`src/urlState.ts`).
