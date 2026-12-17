# Book of Mormon 3D Explorer: Plan (approved 2026-12-16)

> Where this plan and [storyboard.md](storyboard.md) disagree, the storyboard wins. It replaced the single "Scene" type with Stages and Moments, made the scrubber step-based instead of weighted by era, and added teachings, vision portals and the genealogy layers. Status and next steps are in [status.md](status.md).

## Context
You want a web app that tells the whole Book of Mormon on a 3D globe you can explore. When you zoom in, you see static, stylized story dioramas. Clicking anything opens its scripture verses. A timeline scrubber controls what exists on the map at each moment. The project folder is empty, so this is a new build.

Your decisions so far:
- The imagined New World takes the place of the Americas.
- The team is you plus Claude Code, so Claude writes most of the code.
- The first version targets desktop browsers.
- You asked me to recommend the art approach.

Main design rule: **the code is an engine and the stories are data.** You add books and scenes by adding content files, not by changing code. Code changes are only needed for new kinds of things.

---

## 1. Tech stack

**Recommendation: Vite + React + TypeScript + React Three Fiber (Three.js) + drei, with a custom globe.**

| Option | Pros | Cons for this project |
|---|---|---|
| **R3F / Three.js (chosen)** | Full control over the look (toon shading, outlines, paper textures). An invented landmass is just our own geometry and textures. Huge ecosystem (drei, postprocessing). Claude knows it very well. | We build our own globe camera and LOD. Both are manageable at this scale. |
| CesiumJS | Real-world terrain streaming and accurate geodesy for free. | Built for photoreal real Earth. An invented continent would need a custom quantized-mesh terrain and imagery pipeline. A stylized look means fighting the engine. The bundle is heavy. |
| MapLibre / Mapbox globe | Easy styled vector maps and labels. | 2.5D only. 3D dioramas through custom layers are awkward. Mapbox is commercial. |
| three-globe / globe.gl | Fast to get a demo running. | Too limited for terrain, dioramas and custom LOD. |
| Babylon.js | Capable engine. | Weaker React integration than R3F. No real advantage here. |

Supporting libraries:
- `zustand`: app state (time, selection, camera target).
- `camera-controls` through drei `<CameraControls>`: smooth fly-to transitions.
- `postprocessing`: outline and color-grading passes.
- `zod`: content schemas.
- `yaml`: content files.
- `vitest`: unit tests.
- `playwright`: smoke tests.

Hosting: purely static, so GitHub Pages, Netlify or Vercel. No backend.

### The globe and the custom New World landmass
- **One "story-world" coordinate system in lat/lon.** The Old World uses real coordinates; Jerusalem sits at about 31.78°N, 35.22°E. The New World uses invented coordinates in the Americas' longitude band.
- **World-map build tool** (`tools/build-world-map.ts`, run offline). It writes globe textures and coastline vectors from these inputs:
  - Natural Earth land polygons (public domain), with the Americas removed.
  - Your hand-drawn New World coastline as GeoJSON. Draw it in geojson.io or QGIS, or draw an SVG in Inkscape and convert it.
  - Old World elevation: downsampled public-domain DEM data (ETOPO).
  - New World elevation: a painted heightmap PNG for the mountains, the narrow strip of wilderness, hills and the Sidon valley.

  The tool outputs:
  - An equirectangular **biome/color map**.
  - A **heightmap**.
  - A **coastline line mesh** for the stylized outline.
- **Rendering:** a cube-sphere with vertices displaced by the heightmap. It uses flat-shaded, low-poly facets colored by biome, which gives the stylized look at no extra art cost. Water is a separate sphere with a toon ocean shader: flat color bands and animated foam lines near the coasts.
- **The finale:** a scripted transition in 1827 morphs or cross-fades the imagined landmass into real modern coastlines, then flies to the Hill Cumorah in New York. Because it is just a texture/geometry swap, the "artistic interpretation" framing stays clear.
- **New World geography is versioned data.** It lives in `content/world/newworld.geojson` plus a heightmap, so you can redraw it later without touching code.

---

## 2. Data model (content-driven)

Content is YAML in `content/`, one file per entity. A build step validates every file against Zod schemas, cross-checks the IDs, and compiles everything into JSON bundles. It produces one global index plus one bundle per scene. A bad reference fails the build with a clear message.

```ts
// Shared
type Year = number;                // stored as written: 600 BC = -600, AD 34 = 34, no year 0 (src/data/time.ts)
type TimeRange = { from: Year; to: Year; approx?: boolean; textDate?: string }
                                   // textDate: "in the 19th year of the reign of the judges"
type ScriptureRef = string;        // canonical: "1ne.3.7-15", "alma.53.18-22", "ether.6.4-12"
type LatLon = { lat: number; lon: number }

Era        { id, name, range: TimeRange, color, scrubberWeight }        // drives timeline segments

Location   { id, name, aliases[], kind: city|land|wilderness|river|hill|sea|valley|...,
             position: LatLon, region?: id,
             states: [{ range, appearance: "tents"|"village"|"city"|"fortified"|"ruins"|"sunk"|..., refs[] }],
             refs[], summary }

Character  { id, name, aliases[], lifespan?: TimeRange, group: nephite|lamanite|jaredite|mulekite|...,
             portrait: spriteId, refs[], summary, relations[{ type: father|son|..., id }] }

Object     { id, name, kind: plates|sword|liahona|ship|barge|stones|..., sprite|model, refs[], summary }

Event      { id, title, range: TimeRange, locationId, participants[charId], objects[objId],
             kind: journey|battle|sermon|vision|founding|destruction|..., refs[], summary,
             sceneId? }                                                // event may have a diorama

Journey    { id, name, travelers[charId|groupId], vehicle?: objId,
             waypoints: [{ at: LatLon | locationId, year: Year, ref? }],  // position interpolated over time
             path: "greatCircle"|"spline", refs[] }

Scene      { id, title, anchor: LatLon, radiusKm, range: TimeRange,
             camera: { distance, tilt, heading },
             elements: [{ id, ref: {type, id}, offset: [eastM, northM], rotation, scale,
                          pose?: spriteVariant, range?: TimeRange, appearance? }],
             terrainPatch?: assetId }
```

Key points:
- **Positions inside scenes are offsets in meters** from the scene's anchor. They are easy to author and are converted to the sphere through a local tangent frame.
- **The `states` and `range` fields on elements give time-varying content.** A city can be tents, then a city, then a fortified city, then ruins, all within the same scene.
- **One ref format everywhere.** A ref parser expands `"alma.53.18-22"` into verse keys and produces a display label ("Alma 53:18–22").
- **Dev "placement mode":** a hidden in-app toggle. Click on the terrain to get lat/lon or scene offsets, drag elements, then copy the YAML snippet. It makes authoring much faster than hand-typing coordinates.

---

## 3. Scripture source
- **Watch out:** the 1830 edition has **no verse numbers and different chapter breaks**. Modern references like "1 Nephi 3:7" come from Orson Pratt's 1879 versification. To get working references, the text needs modern chapter/verse structure. These are the options, in order of preference:
  1. A **1920 edition** text. It is public domain in the US and uses modern versification that nearly matches today's.
  2. Project Gutenberg's Book of Mormon (eBook #17), which has chapter/verse structure. Check which edition it is.
  3. 1830 wording mapped onto modern versification. This is possible but laborious, so avoid it for the MVP.
  - The `bcbooks/scriptures-json` dataset on GitHub is convenient, but it is the modern Church edition. **Its copyright status is not clean, so don't ship it.** It is fine for cross-checking references while developing.
- **Your file:** `C:\Users\alexg\Downloads\book_of_mormon_text.pdf` (9.1 MB). I couldn't inspect it during planning because no PDF reader is installed yet. The first task in Phase 0 is to:
  1. Install a PDF text extractor as a dev dependency (`pdfjs-dist` in Node, or `pypdf`).
  2. Copy the PDF to `content/scripture/source/`.
  3. Extract the text and **identify the edition**: does it have verse numbers, and do its chapter breaks match the modern ones?

  If it is the 1830 edition without verses, we fall back to option 1 or 2 above for references and keep the 1830 wording as an optional "original text" view. PDF extraction also needs cleanup: running headers, page numbers, hyphenation and footnotes.
- **Pipeline:** `tools/parse-scripture.ts` turns it into `content/scripture/verses.json`, a map from `"1ne.3.7"` to the verse text, plus `books.json` (book order, chapter counts, verse counts). A validation step checks that every `ref` in the content resolves to real verses.
- **Text search** (a later phase) uses a client-side index (FlexSearch) built at compile time.

---

## 4. Art style (my recommendation)
**"Pop-up storybook diorama": low-poly 3D terrain and architecture, with 2D illustrated paper-cutout characters.** It looks distinctive, stays cohesive, and is realistic for one person working with AI help.

- **Terrain and globe:** flat-shaded low-poly facets with a limited palette (sand, olive, jungle green, slate, clay). This comes procedurally from the biome map, so it needs no per-asset art.
- **Architecture and props:** a **small modular low-poly kit** of about 20–30 pieces. Examples: mud-brick house, stone wall segment, tower, gate, tent, temple, timber palisade, earthwork ridge, ship, barge, altar.
  - Sources: build them in Blender with simple shapes, or start from CC0 kits (Kenney, Quaternius) and recolor them to the palette.
  - Every city is assembled from the kit, so each new location adds no new modeling.
  - Toon shading uses a 3-step ramp, and a post-process pass adds outlines.
- **Characters, crowds and key objects:** **2D illustrated cutouts** on billboards. Each has a white paper border and a slight thickness, and stands on a small round base like a board-game piece.
  - New poses are just new images, and hundreds of characters stay affordable.
  - Armies are **instanced** generic soldier cutouts in 3–4 variants: Nephite, Lamanite, Jaredite and stripling warriors.
- **Making the 2D art:** keep a written **style bible** (palette hex codes, line weight, proportions, costume rules per people). The source can be either:
  - **AI-generated**, made consistent with a fixed style prompt, reference sheets and a cleanup pass. Fastest.
  - **Hand-drawn or commissioned.** Most consistent and no licensing ambiguity.

  Start with AI-generated placeholders, then replace key figures later if you want.
- **Unifying post-process:** an outline pass, a subtle paper-grain overlay, warm color grading, and light depth-of-field at scene zoom for the "tabletop diorama" feel.
- **Avoid** the Church's or other artists' copyrighted paintings as references for direct imitation, such as Friberg's or Walter Rane's.

---

## 5. Level of detail and performance
There are three zoom tiers, chosen by camera altitude.

| Tier | Altitude | Shows | Loaded |
|---|---|---|---|
| **Globe** | > ~3000 km | Low-poly planet, ocean, coastline outline, region labels, journey routes and moving boats/barges, era overlay | Always (index bundle about 1–2 MB) |
| **Region** | ~3000–150 km | Higher-detail terrain chunks, city icons (look set by time state), wilderness/river labels, land-journey trails | Region chunks, loaded lazily |
| **Scene** | < ~150 km and inside a scene's radius and time range | Full diorama: kit buildings, cutout characters, armies, object hotspots | Scene bundle (JSON + glTF + KTX2 atlas), loaded lazily |

- **Loading:** a scene starts loading when it is in view, its time range is active, and the camera is getting close. It loads through dynamic `fetch` of the scene JSON and `useGLTF`/texture preloads. The scene fades in, popping up like a pop-up book. Neighbouring scenes are prefetched. An LRU cache unloads distant scenes.
- **Terrain:** the global cube-sphere is about 64×64 per face. Each scene gets a high-resolution **local terrain patch**, so the MVP does not need full quadtree streaming. Quadtree chunked LOD comes later, and only if it is needed.
- **Budgets** (target: a mid-range laptop with integrated GPU at 60 fps):
  - Fewer than 150 draw calls.
  - Fewer than 500k triangles in view.
  - Fewer than 300 MB of GPU texture memory.
- **Techniques:**
  - Instancing for crowds, trees and wall segments.
  - Texture atlases for the cutouts.
  - KTX2/Basis textures and Draco/meshopt glTF.
  - Frustum culling, plus drei `<Detailed>` for props.
  - Labels as SDF text through troika, never DOM per label.
  - `r3f-perf` in dev builds.
- **The UI** (panels, timeline) is plain React DOM laid over the canvas.

---

## 6. Timeline system
- **Global state:** `currentYear` lives in a zustand store. Every renderable entity runs the same `isActive(range, year)` check, and the `opacity` function fades items in and out over about 1–2 "visual years" around range edges.
- **Era-segmented scrubber.** A linear axis would be unusable because Jaredite history spans about 1,500+ vague years, while the war chapters in Alma are year-by-year. The scrubber is divided into era segments, each sized by `scrubberWeight`:
  - Jaredites (compressed)
  - Lehi–Nephi
  - Small plates
  - Mosiah
  - Reign of judges (expanded)
  - Christ's visit
  - 4 Nephi (compressed)
  - Mormon / Moroni
  - A visual gap to **1823–1827**: Moroni, then Joseph Smith receiving the plates

  Event ticks show on the bar. The Jaredite band overlaps the early Nephite band, since Coriantumr is found by the people of Zarahemla, so it can be drawn as a **parallel lane**.
- **Dates:** each entity stores a numeric year (marked `approx` where we infer it) and the text's own date phrase. The derived anchor points are:
  - Lehi leaves Jerusalem: 600 BC.
  - The reign of judges begins: 91 BC.
  - The sign of Christ's birth: AD 1.
  - Moroni's last entries: about AD 421.
- **On the globe:**
  - Journey routes are drawn up to the current year; the remaining route is hidden or shown faintly dotted.
  - Boats and travellers are interpolated between waypoints.
  - City icons switch `appearance` by their state.
- **Inside scenes:** elements with `range` appear and disappear, so armies arrive and fortifications go up. `appearance` variants swap kit pieces, for example a city before and after 3 Nephi 8.
- **Event focus:** clicking an event in a list or on the timeline flies the camera to its scene and sets the year in one transition. Optional **Play** steps through events in order.
- **Reading-order mode** (later): Ether is read last but happens first. A toggle orders events by book order instead of by chronology.

---

## 7. Proposed project structure
```
content/            world/ (newworld.geojson, heightmaps), eras.yaml, locations/, characters/,
                    objects/, events/, journeys/, scenes/<id>.yaml, scripture/verses.json
tools/              parse-scripture.ts, build-world-map.ts, build-content.ts (validate + bundle)
src/
  data/             zod schemas, loaders, ref parser, time utils
  globe/            Globe, Ocean, Coastline, Labels, Journeys, CameraRig
  scene/            SceneLoader, Diorama, KitPiece, Cutout, Army(instanced)
  timeline/         Scrubber, EraBands, EventTicks
  ui/               InfoPanel (verses), Search, DevPlacementMode
  state/            store.ts
public/assets/      kit/ (glb), sprites/ (atlases), textures/
```

---

## 8. Phased roadmap
1. **Phase 0: Foundations**
   - Repo scaffold, schemas, content build plus validation.
   - Scripture parser, run on your file.
   - Ref parser with tests.
2. **Phase 1: Globe and timeline skeleton**
   - Stylized globe with real Old World geography and the v1 New World coastline and heightmap.
   - Camera rig with fly-to.
   - Labels, the era scrubber, the info panel.
   - Dev placement mode.
3. **Phase 2: MVP, 1 Nephi fully built**
   - Scenes:
     - Jerusalem (Lehi's house, Laban's house, the plates of brass)
     - Valley of Lemuel (the Tree of Life vision as an illustrated vignette)
     - Shazer
     - Nahom (Ishmael's burial)
     - Bountiful in the Old World (the ship being built)
   - Journey trail through the Arabian wilderness, the Liahona, Lehi's ship crossing the ocean, landfall in the promised land.
   - Starter art kit and about 15 character cutouts.
   - **This proves the whole pipeline.**
4. **Phase 3: 2 Nephi – Omni**
   - The Nephi/Laman split and the city of Nephi with its temple.
   - Mulekite arrival and Zarahemla.
   - Mosiah I's migration.
   - Coriantumr discovered.
5. **Phase 4: Mosiah** (Zeniff/Noah, Abinadi, Waters of Mormon, Limhi's escape, Alma's people in Helam).
6. **Phase 5: Alma**
   - Amlici, missionary journeys.
   - **War chapters**: Moroni's fortifications, Title of Liberty, Helaman's 2,000, Antiparah/Cumeni/Manti, instanced armies.
7. **Phase 6: Helaman – 3 Nephi**
   - Gadianton robbers.
   - The great destruction, shown as ruin/sunk states.
   - Christ's visit at Bountiful. **Needs a depiction decision.**
8. **Phase 7: 4 Nephi – Moroni and Ether**
   - The final wars at Cumorah, Moroni wandering.
   - **The full Jaredite history**: tower, barges crossing, Jaredite kingdoms, final battle at Ramah.
   - **Finale**: the landmass morphs, Hill Cumorah in New York, 1827.
9. **Phase 8: Polish** (search, reading-order mode, accessibility and keyboard navigation, mobile/touch, shareable deep links like `?year=-74&scene=cumeni`).

Content authoring will dominate the effort, not code. For each book, Claude can extract candidate people, places, events and refs into draft YAML from the text, and you review it.

---

## 9. Risks and open questions to decide
1. **Text edition.** Which public-domain text has modern verse numbers (see §3)? The file you provide decides this.
2. **Internal geography.** Which reading of distances and layout to adopt: a "day and a half's journey" across the narrow neck, Sidon flowing north, the narrow strip of wilderness, and the place of Cumorah/Ramah. You can draw inspiration from internal-only textual models, but the map should be our own drawing.
3. **The Cumorah framing.** The finale puts Cumorah in New York while the Nephite map is imagined. Decide how to word this, for example "Moroni later deposited the plates in a hill in New York", so the app doesn't imply a geography claim either way.
4. **Depicting sacred figures and violence.** Christ in 3 Nephi, God and angels in visions, Laban's death, Moroni 9, battlefield carnage. Decide on literal figures, symbolic light, or text-only vignettes, and set a tone guideline.
5. **Undated events** (especially the Jaredites). We assign `approx` years. Decide whether to show uncertainty visually, for example with fuzzy edges.
6. **AI art.** Consistency across hundreds of images, tool licensing terms, and whether key figures get hand-drawn art later.
7. **Tone and audience.** Devotional, neutral/educational or literary. This affects wording in summaries and the disclaimer.
8. **Branding.** No Church logos or official art, and a clear "unofficial, artistic interpretation" note.
9. **Scope creep.** The whole book has roughly 300+ named places and people. Ship book by book and keep the engine stable.
10. **Performance on low-end GPUs.** Add a quality toggle (outlines, DOF, shadow quality).

---

## 10. Verification (for when we build)
- `npm run build:content`: schema validation, ID cross-references, and a check that every scripture ref resolves.
- `vitest`: ref parser, time-range filtering and era-scrubber mapping, lat/lon-to-tangent-frame math, journey interpolation.
- `playwright` smoke test: the app loads, the globe renders, scrubbing to 590 BC shows Lehi's trail, zooming into Jerusalem loads the scene, and clicking Laban's house opens verses (1 Ne 3–4).
- Manual check in the in-app browser plus `r3f-perf` against the frame-time and draw-call budgets.
