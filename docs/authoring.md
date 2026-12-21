# Authoring guide

How to add and change content. Everything lives in `content/` as YAML; `npm run build:content` checks it. Run `npm run dev` while you work: it rebuilds the content on start, and a reload picks up a rebuild.

**Two rules come before everything else** (from [CLAUDE.md](../CLAUDE.md) and the storyboard):
- **Read the verses first. Never author from memory.** Every summary, quotation and placement must come from the text. Use `public/data/scripture/<book>.json` after a build, or `content/scripture/verses.json`.
- **Point to Christ where the text does.** Where a moment prophesies of Him, teaches His atonement or shows His visit, the summary says so plainly. Never invent doctrine or events.

Conventions:
- **Years** are signed and stored as written: 600 BC is `-600`, AD 34 is `34`, and there is no year 0. Judges year N is `N - 92` (the first year of the judges is 91 BC). Mark uncertain years `approx: true`.
- **Refs** look like `1ne.3.7`, `1ne.3.7-15`, `alma.43-44` (whole chapters) or `1ne.3.29-4.3`. Book ids: `1ne 2ne jacob enos jarom omni wom mosiah alma hel 3ne 4ne morm ether moro`.
- **Ids** are lowercase-kebab-case, unique across locations, characters and objects. Steps are `<step-number>-<slug>`, e.g. `n3-plates-of-brass`.
- **Quotations** in any text field must match the verse text word for word; use `…` to skip words. The build checks them.
- **Licensing**: the text is Gutenberg #17. No Church art, logos or modern Church-edition text. Assets must be CC0 or made by us.

## Add a moment

A moment is one beat on a stage at a point in time. Put it in `content/moments/<era>/<step-id>.yaml`:

```yaml
id: n4-ishmaels-family
step: N4                       # storyboard number
title: Ishmael's family joins
era: lehi-nephi
year: -599
approx: true
order: 1                       # tie-breaker within the year
stage: judean-wilderness       # or `focus: { lat, lon }` for a moment with no place (a sea crossing)
journey: ishmaels-family-joins # optional: the journey this moment tells
cast: [nephi, ishmael, laman, lemuel]
summary: The brothers return to Jerusalem again, and Ishmael and his household come with them into the wilderness. When Laman and Lemuel bind Nephi, he prays for strength and the cords are loosed; they repent, and the family gives thanks at Lehi's tent.
refs: [1ne.7]                  # the first ref fixes the reading order
```

- `tier` defaults to `card` (a marker and a panel card). `lighting` defaults to `day`; others are `dusk`, `night`, `storm`, `darkness`, `glory` and `night-light`.
- Reading order, flashback banners and the scrubber position are derived. Don't author them, except `flashback:` to override a banner's wording.
- Check: `npm run build:content` warns about any chapter no step references.

## Upgrade a card to a diorama

Follow N3 (`content/moments/lehi-nephi/n3-plates-of-brass.yaml` and `content/stages/jerusalem.yaml`).

1. **Make sure the stage exists** (`content/stages/<id>.yaml`) with `states` for the years it appears and a `camera`. Put persistent things (walls, houses, temple) in the **stage's** `elements`, with `states: [city]` so they vanish when the city is ruins.
2. **Set `tier: diorama`** on the moment and add the beat's own `elements`: people, objects and the buildings that matter to this beat.
3. **Place things** with placement mode (below), or by hand: offsets are `[east, north]` metres from the stage anchor, and the tile's radius is the stage `radius` (default 600 m). Kit pieces draw at 4× life size and standees bigger still, so leave 40–60 m between houses; use a `houses` piece for a whole block (about 26 × 24 m before scaling, so about 100 m across). The whole stage is then drawn 10× larger on the globe (`STAGE_SCALE`); you never need to account for that.
4. **Make the story clickable**: give the key places and objects a `hotspot` with a title, a sentence and refs.
5. Run `npm run dev`, open `/?step=<moment-id>`, and look. Add a screenshot to `tools/screenshots.ts` if it is a reference scene.

```yaml
tier: diorama
lighting: night
elements:
  - id: laban-house
    type: kit
    piece: house-large          # see src/data/kit-pieces.ts
    offset: [70, 90]
    rotation: -10               # degrees clockwise from north
    hotspot:
      title: The house of Laban
      text: By night Nephi comes near the house again, led by the Spirit.
      refs: [1ne.3-4]
  - id: nephi
    type: cutout
    character: nephi            # a teaching by Nephi on this moment adds its banner automatically
    offset: [-5, 35]
  - id: plates-of-brass
    type: object
    object: plates-of-brass
    offset: [160, 12]
  - id: led-by-the-spirit
    type: caption
    text: "\"I was led by the Spirit, not knowing beforehand the things which I should do.\" (1 Ne 4:6)"
    offset: [20, 150]
```

Other element types: `crowd` (`people`, `count`, `spread`, `label`) for armies and multitudes (16 or fewer with a `pose`, or `art: townsperson` for the painted one-off people, stand as standees, as in N1's mocking crowd), `portal` (`portal: <id>`) for a vision frame, and `scenery` (`art: cave`, `width` in metres) for a painted set-piece that faces its `rotation`; add `lie: true` for a painted ground mat. Without its painting, a scenery element shows the kit piece named by its art's first part (`tent-lehi` shows a `tent`), so a scene can be laid out before its art arrives. A figure's name shows when hovered or clicked, so standees can stand close without their tags colliding. Kit elements take a `variant` the piece understands (`beast`: `cow`, `ox`, `ass`, `horse`, `goat`, `wild-goat`; `ore`: `gold`, `copper`). Pieces added for 1 Nephi: `house-open` (a house cut away to show a bed), `bed`, `stream` and `sea` (give either a `path` of offsets for one smooth river, `width` m of water (default 30), or one smooth shoreline with the water to the right going along, its open water reaching `width` m from the stage's centre (default 400; set it past the stage's flat pad, about 2.4 × `radius`, and run the path's ends out that far too, so it meets the globe's sea); without a path they are single 40 m and 30 m segments), `forge`, `ore`, `timber`, `field`, `beast`, `ship-frame`, `ship` and `tree-fruit`; most have paintings too (`art-src/sheets.yaml`, batch 3). Any element can take `range: { from, to }` (only shown in those years), `states: [...]` (only in those stage appearances) and `scale`. A figure or crowd that acts toward someone takes `faces: <element id>` and turns toward it from any camera angle (this needs the painting's `looks: left|right` in `public/art/manifest.json`, set by hand; a re-cut drops it). Otherwise painted figures and flats take `flip: true` to face the other way. Crowd `label`s must be words from the text (the build checks).

**Depiction rules** (style bible): Christ is a clearly human figure in white with no facial detail, radiating light. Angels are figures in white with a simple, kind face, a soft glow and no wings. **Violence is implied, not shown**: banners, armies facing each other, smoke, ruins and aftermath; never blood, wounds or killing blows.

## Tell a moment in beats
Most dioramas play as 2–4 **beats**: small scenes that Next and Play step through before the next step. N3 is the example (five beats, the last at the tents in the Valley of Lemuel).

- The moment's own `elements` stay for every beat on its stage: the buildings and places that matter (Laban's house, the treasury, the cave).
- Each beat lists its people and props. **Use the same element id in consecutive beats for the same figure**: it stays and walks to its new `offset`, with a new `pose`. A figure missing from a beat leaves.
- Give each beat a short `title`, its `refs`, 1–3 `keyVerses` and a `caption`. **The panel speaks in the record's own words** (user feedback, 2026-12-19): it prints the key verses in full under the beat's title, and the step shows the chapters it covers ("1 Nephi 8–15"). Key verses must lie within the beat's `refs`, and the beat's `refs` within the step's. A moment whose beats all give `keyVerses` leaves out `summary`, and its beats leave out `text` (paraphrase, kept only for beats without key verses). The `caption` is a quotation from the beat's own verses (the build checks both the words and the verses), shown as a storybook strip over the scene.
- Optional per beat: `lighting` (night falls in N3's third beat), `camera` (`at` is an `[east, north]` offset; `distance`, `tilt`, `heading`), and `stage` to play on another stage: the camera flies there and the step doesn't change.
- A teaching's banner shows over its speaker in the first beat only.
- **Turn the camera to face the subject.** `heading: 180` looks south (N9 looks out to the sea), `270` looks west. The info panel covers the screen's left third, so set `at` 30–60 m to the screen's left of the subject: west of it at heading 0, east at 180, south at 270.
- **Painted figures face one way.** A pointing or gesturing painting points to the screen's right or left as drawn, so place the person it points at on that side (N9's brothers mock from Nephi's left).

```yaml
beats:
  - id: by-night
    title: By night, led by the Spirit
    refs: [ 1ne.4.5-18 ]
    keyVerses: [ 1ne.4.6, 1ne.4.10 ]
    caption: "\"I shrunk and would that I might not slay him\" (1 Ne 4:10)"
    lighting: night
    camera: { at: [30, 55], distance: 260 }
    elements:
      - { id: nephi, type: cutout, character: nephi, pose: bowed-sword, offset: [26, 62] }
      - { id: laban, type: cutout, character: laban, pose: lying, offset: [44, 54] }
```

**Poses** come from `src/data/poses.ts` and match the painted pose sheets (`art-src/sheets.yaml` lists each character's). The content build warns when a character has paintings but not the pose you asked for. Open a beat directly with `/?step=<moment-id>&beat=<n>` (1-based).

## Open a vision as a world
A portal (`content/portals/<id>.yaml`) becomes a world of its own when it has `beats` and a `stage`; without them its cloud shows a "later release" card. See `tree-of-life.yaml`.
- `enterAfter: <beat id>`: the frame moment's beat whose Next goes in. Leaving returns to the beat after it (Previous from the first scene returns to it).
- `stage: { radius, camera: { distance, tilt, heading } }`: the world's size and opening view. Beats are written like a moment's (`title`, `refs`, `keyVerses`, `caption` quoted word for word, `lighting`, `camera.at`, `elements`), but never take a `stage`.
- `symbols`: `{ id, label, meaning, from: <beat id>, refs }`. A symbol with an `id` the world draws (in `src/portal/DreamWorld.tsx`) appears from its `from` beat, glows on hover and opens a card; every symbol is listed as a link on the scene card. Quote the interpretation from the verses in `refs` (for the tree, 1 Ne 11:21–23).
- Link straight in with `?portal=<id>&beat=<n>`.

## Ask for painted art
People, key objects and set-pieces are painted by the user (ChatGPT; Nano Banana before 2026-12-17) from prompt files Claude writes:
1. Write `docs/art/prompts-batch-<n>.md` for the next scenes only, following batch 1: the shared style block (flat #00FF00 background, white sticker border, no base, no text), one pose sheet per character, the poses in a fixed order.
2. Add each image to `art-src/sheets.yaml` with its cells in that order.
3. When the images are in `art-src/incoming/`, look at every one before using it, rename them to the sheet names, and run `npx tsx tools/cut-art.ts`. It writes `public/art/` and the manifest, and moves the originals to `art-src/originals/`.

## Give a character a standee look
Standees are painted from an optional `look` on the character (`src/stage/figures.ts`). Read the verses for anything the text says (Zoram has the keys of the treasury, 1 Ne 4:20); the rest follows the style board's character sheet. Anything left out is filled in from the character's group and roles.

```yaml
look: { build: man, robe: "#e4d3b0", tunic: "#6e5240", sash: "#4a3628", hair: "#3a2618", beard: short, pose: arms-crossed, mood: sullen }
```

`build`: man, woman, youth, child, elder. `head`: bare, scarf, band, turban, helmet, crown. `pose`: stand, arms-crossed, hands-hips, open-arms, clasped, raised. `holds`: none, staff, plates, jar, sword, spear-shield, scroll, keys, bow, satchel. `mood`: gentle, neutral, stern, sullen, joyful. Colors are `#rrggbb`; take them from `src/style/palette.ts` or the style board. Divine beings ignore `look`: they are painted white with a glow. The code-painted standee is the fallback for characters without painted art.

## Add a teaching

`content/teachings/<id>.yaml`. It shows on the moment's panel and as a banner over the speaker in the diorama, and gives the moment a scroll tick on the scrubber.

```yaml
id: i-will-go-and-do
title: '"I will go and do"'
speakers: [nephi]
audience: Lehi, and then his brothers
moment: n3-plates-of-brass
summary: Nephi answers his father that the Lord gives no commandment without preparing a way to accomplish it, and reminds his brothers that the Lord who delivered Moses is mightier than Laban.
keyVerses: [1ne.3.7, 1ne.3.15, 1ne.4.1, 1ne.4.6]   # 3–5 verses, readable in under a minute
refs: [1ne.3.7, 1ne.3.15-21, 1ne.4.1-3]            # the full text level
themes: [faith, obedience]
testifiesOfChrist: false
```

Set `testifiesOfChrist: true` when the teaching itself testifies of Him (Benjamin, Abinadi, Alma 32–34, the Sermon at the Temple). The panel then says so.

## Add a journey

`content/journeys/<id>.yaml`. Journeys draw up to the current time, with a token where the travellers are, and linger faded for 15 years after they end.

```yaml
id: return-for-the-plates
name: The brothers return for the plates
moment: n3-plates-of-brass
travelers: [nephi, laman, lemuel, sam]
vehicle: foot                   # foot, ship, barges or army
refs: [1ne.3.9, 1ne.4.38, 1ne.5.1]
waypoints:
  - { at: valley-of-lemuel, year: -599, ref: 1ne.3.9 }
  - { at: judean-wilderness, year: -599, t: 0.1 }
  - { at: jerusalem, year: -599, t: 0.2, ref: 1ne.3.9 }
  - { at: { lat: 30.9, lon: 35.6 }, year: -599, t: 0.35 }   # a bare point works too
  - { at: valley-of-lemuel, year: -599, t: 0.45, ref: 1ne.5.1 }
```

- `t` is the fraction of the year (0..1); waypoints must not go back in time.
- `path: greatCircle` suits sea crossings; `fadesOut: true` removes the trail within a year of its end.

## Place things with placement mode

1. `npm run dev`, then open the place, e.g. `/?lat=31.778&lon=35.235&d=0.8&tilt=50&year=-599`.
2. **Press `P`.** Click the ground, the sea or a stage tile.
3. The panel shows the lat/lon or, on an open stage, the offset in metres east and north of the anchor, with YAML ready to copy (`position: { lat, lon }` or `offset: [e, n]`).
4. New World places must satisfy [geography.md](geography.md). Run `npm test`: `src/data/geography.test.ts` fails if a move breaks a constraint from the text.

Useful URL parameters (`src/urlState.ts`): `lat`, `lon`, `d` (camera distance in km), `tilt`, `heading`, `year`, `step`, `morph` (0..1), `quality=low`, `light=darkness`, `perf`.

## Write a summary in the right voice

Dioramas with beats show key verses instead of a summary (see "Tell a moment in beats"). For cards and other steps, summaries are one or two sentences: **reverent, plain and accurate to the verses**. Use the text's own words where you can, and check quotations (the build will). Name Christ where the text does.

**Good**:
> The brother of Jared carries sixteen clear stones up Mount Shelem and asks the Lord to touch them so they will shine. Because of his faith the veil is taken away, and he sees the finger of the Lord and then the Lord Himself, who declares, "I am Jesus Christ." (J4)

> Nephi and his brothers return to Jerusalem for the plates of brass. After Laban refuses them and takes their property, Nephi goes alone by night, "not knowing beforehand the things which I should do," is led by the Spirit, obtains the plates, and brings Zoram back with him. (N3)

> The brothers return to Jerusalem again, and Ishmael and his household come with them into the wilderness. When Laman and Lemuel bind Nephi, he prays for strength and the cords are loosed; they repent, and the family gives thanks at Lehi's tent. (N4)

**Bad**:
> In an epic showdown, brave Nephi slays the evil Laban and steals the ancient scriptures, proving that sometimes the ends justify the means.

It sensationalizes ("epic showdown"), shows the violence instead of implying it, says "steals" where the text says the Lord delivered Laban and Nephi obeyed the Spirit, and adds a moral the text never states. It also points nowhere near Christ.

## Check your work
```
npm run build:content   # schemas, refs, quotations, cross-references, coverage
npm test                # unit tests, including the geography constraints
npm run dev             # look at it: /?step=<id>
npm run test:e2e        # the smoke test, if you touched the app
```
