# Storyboard v0.2 (decisions recorded)

This document decides how the Book of Mormon is cut into explorable pieces: what a "scene" is, how many there are, what goes in each, and how the timeline moves through them. Nothing here is built yet. Mark it up freely.

Years: negative = BC, positive = AD. `~` = approximate. Judges-era years are derived from "the Nth year of the reign of the judges" (year 1 = 91 BC).

---

## 1. The building blocks

I recommend splitting what the plan called a "scene" into two things. This saves a lot of art and keeps the timeline coherent.

| Block | What it is | Example | Art cost |
|---|---|---|---|
| **Stage** | A place on the map with its diorama base: terrain, buildings, walls, river. It persists across time and changes **state** (tents → city → fortified → burned → rebuilt). | Zarahemla, the city of Nephi, the Valley of Lemuel | Built once, reused for decades or centuries |
| **Moment** | A time-bounded story beat on one stage: which characters stand where, plus props, captions, clickable hotspots and scripture refs. | Benjamin's speech (Zarahemla, ~124 BC) | Cutouts plus a few props |
| **Journey** | A route over time between stages, drawn on the globe or region map, with a moving token (ship, barge, family on foot). | Lehi's ship, Limhi's escape, Mormon's retreat | A line and one token |
| **Chronicle card** | A summary period with no diorama: a text card plus globe-level changes (cities appear, borders shift). | Jarom; Omni's generations; the Jaredite kings in Ether 7–11; 4 Nephi's 200 years | Text only |
| **Teaching** | A sermon, letter or prophecy attached to a moment. It shows as a visible banner above the speaker and a card in the side panel (see section 4). | Benjamin's address, Alma 32, the Sermon at the Temple | Text only |
| **Vision portal** | A glowing storybook frame in the diorama. Clicking it carries you into a separate symbolic world for a vision, dream or allegory (see section 6). | Tree of Life, the olive tree, Mount Shelem | A small standalone world each |

Zarahemla, for example, is **one stage** with about 10 moments across 400 years, so it is built once instead of 10 times.

### Rules for cutting the text into moments
1. **Place first, then time.** A new moment starts when the action moves to a different stage, or the same stage after a real time gap, or after a decisive change (a city burned, an army arrives).
2. **Merge chapters that share place, time and cast.** Alma 17–19 (Ammon in the land of Ishmael) is one moment with several vignette clusters, not three.
3. **Sermons don't get their own diorama, but they are never hidden.** Long teachings (2 Nephi 6–30, Mosiah 2–5, Alma 32–34, 3 Nephi 12–14) become a speaker, a crowd and a **Teaching** that is always on screen at that moment (see section 4).
4. **Static dioramas can show several beats at once**, like a medieval panel or a board game. For example, Abinadi's moment shows the trial in Noah's court on one side and the young Alma fleeing on the other.
5. **Summary text becomes chronicle cards**, so every chapter is covered even if nothing visual happens.
6. **Coverage rule:** every chapter of the book must be referenced by at least one moment or chronicle card. The content build can warn about uncovered chapters.

---

## 2. The map (one artistic interpretation)

```
                     LAND NORTHWARD
      (Jaredite kingdoms; later Nephite refuge; Moron, Ramah/Cumorah,
       hill Shim, Teancum, Boaz, Jordan, waters of Ripliancum)
   WEST SEA                                              EAST SEA
              Desolation ── NARROW NECK ── (narrow pass)
              Bountiful (land)            city Bountiful + temple
              ─────────────────────────────────────────────
                     LAND OF ZARAHEMLA
     Ammonihah · Melek · Noah        Zarahemla ← River Sidon flows north
     (west)                          Gideon · Minon · Manti (south, upriver)
                                     Jershon · Antionum (east)
     Antiparah · Judea · Cumeni      east-coast forts: Moroni, Lehi,
     (south-west frontier)           Morianton, Gid, Mulek, Nephihah, Omner
   ═══════════ NARROW STRIP OF WILDERNESS (east sea → west sea) ═══════════
                     LAND OF NEPHI (highlands)
     Land of First Inheritance (west coast, where Lehi lands)
     City of Nephi / Lehi-Nephi · Shilom · Shemlon · Ishmael · Middoni
     Waters of Mormon · Helam · Amulon · Lamanite Jerusalem
```

The Old World stays real: Jerusalem, the Red Sea gulf, the Arabian incense trail to Nahom, and the southern Arabian coast for the Old World Bountiful. Mesopotamia holds the Tower.

**Regions** are the zoom tier between the globe and a stage: Old World (Arabia), Mesopotamia, Land of Nephi, Land of Zarahemla, Bountiful and the Narrow Neck, and the Land Northward.

---

## 3. Timeline design (decided)

There are two orderings, and each has one job.

**1. The scrubber is always true chronology.** It controls what exists on the map, so it has to mean time.
- Every moment and chronicle card is a *step* on the scrubber, ordered by `(year, order)`. Dragging moves through the steps, and the year label above the thumb updates.
- Width is allocated per step, not per year. The busy war years in Alma automatically get lots of room, and 4 Nephi's 200 quiet years shrink to a sliver. This replaces the hand-tuned `scrubberWeight` from Phase 0.
- **Era bands** are colored behind the steps: Jaredites, Lehi & Nephi, Jacob–Omni, Zeniff & the Mosiahs, Judges, Christ, Era of Peace, Mormon & Moroni, Coda.
- **The Jaredites sit at the start of the scrubber**, from the Tower (~2200 BC). Their final war is placed ~590 BC, just as Lehi lands. Both dates are marked approximate.

**2. Story tour mode follows reading order by default.** Next, Previous and Play step through moments **in the order the book tells them** and fly the camera to each one.
- When the next moment is earlier in time, the scrubber thumb visibly slides back, and a banner names the jump. For example: "Flashback: 80 years earlier, the record of Zeniff."
- A toggle switches the tour to **chronological order**: Next always moves forward in time, and the Jaredites come first.
- **The book's flashbacks**, which reading order keeps:

  | Read at | Actually happens | Jump |
  |---|---|---|
  | Omni 1:14–22 | Mulek leaves Jerusalem ~587 BC; Coriantumr survives | back ~400 years |
  | Words of Mormon | Mormon, ~AD 385 | forward ~500 years, then back |
  | Mosiah 9–22 (Zeniff's record) | ~200–121 BC | back ~80 years from Mosiah 7–8 |
  | Mosiah 23–24 (Alma in Helam) | ~147–120 BC | back again |
  | Alma 17–26 (the sons of Mosiah's mission) | 91–77 BC | back from Ammonihah's fall (81 BC) |
  | Alma 56–58 (Helaman's letter) | 66–62 BC | overlaps Alma 52–55 |
  | Ether | ~2200 – ~590 BC | back ~2,600 years from Mormon 9 |

- **No extra authoring.** Each moment has a year, and its reading position comes automatically from its first scripture ref, which gives book, chapter and verse. Both orders are two sorts of the same list.

**Explore mode:** free camera. The scrubber only changes time, and the tour is idle.

**What's visible at any point on the scrubber:**
1. **World state:** every stage shows the appearance active in the current year (cities exist, are fortified, are ruins).
2. **Journeys** active in that year: the route drawn so far, with a token at its current position.
3. **The current moment** at full brightness. Each other stage keeps its own most recent active moment, dimmed.

**Clicking a moment** anywhere (scrubber tick, globe marker, search) sets the time and flies there in one move. The tour then continues from that moment.

---

## 4. Teachings: visible, but never in the way

The goal: you can't miss them, they're one click deep, and the story never waits for them.

**In the diorama.** The speaker always has a **title banner** above them, never hidden behind hover. For example: "King Benjamin's Address · Mosiah 2–5". A small scroll icon pulses gently the first time you see it. Clicking the banner or the speaker opens the teaching.

**In the side panel.** The teaching card shows automatically whenever its moment is current, in both the tour and explore modes. It has three levels, so it's never a wall of text:
1. **At a glance** (always shown): the title, speaker, audience, and a one- or two-sentence summary.
2. **Key verses** (one click): 3–5 hand-picked verses. For Benjamin: Mosiah 2:17, 3:19, 4:9 and 5:2. You can read this level in under a minute.
3. **Full text** (one more click): the complete chapters in a reader, with the key verses highlighted.

**On the scrubber.** Moments with teachings get a small scroll-shaped tick, so you can see where the book's sermons are across the whole timeline.

**In the story tour.**
- The tour stops on the moment with the card open and level 1 showing. **Next is never blocked.**
- Play mode pauses a little longer on moments with a teaching, about 3 seconds more.
- Teachings you've opened get a check mark, saved in the browser. A "Teachings" library tab lists every teaching by book and speaker, with your progress. Skipped ones are easy to come back to without slowing the first run.

**Data.** A new `Teaching` content type:
```
{ id, title, speaker(s), audience, momentId, summary, keyVerses[], refs[], themes[] }
```
A moment can hold several teachings. For example, Christ's visit holds the Sermon at the Temple, the other sheep, the sacrament, and more.

**Roughly 40 teachings.** Examples: Lehi's blessings (2 Ne 1–4), Jacob's sermons, Nephi's last words (2 Ne 31–33), Benjamin, Abinadi, Alma 5, Alma 7, Alma & Amulek, Alma 32–34, Alma's counsel to his sons (Alma 36–42, which replaces chronicle card A12), Samuel the Lamanite, Christ's teachings in 3 Nephi, Mormon's letters, and Moroni's sermons.

---

## 5. Genealogy: three layers

The Book of Mormon's family lines matter because **families become nations** and **records pass hand to hand**. The design shows both, on the map and off it.

**Layer 1: "Follow the Plates", a golden thread on the map.** The most important lineage in the book is the chain of record keepers, so it gets a globe overlay you can toggle. A glowing gold line runs through every place the records were kept, each section labelled with its keeper's portrait. It's synced to the scrubber: the thread draws itself as time advances, and a plates token sits with the current keeper.
- **Small plates:** Nephi → Jacob → Enos → Jarom → Omni → Amaron → Chemish → Abinadom → Amaleki → King Benjamin.
- **Large plates and the rest:** Benjamin → Mosiah → Alma the Younger → Helaman → Shiblon → Helaman → Nephi → Nephi → Nephi → Amos → Amos → Ammaron (who hides them in the hill Shim) → Mormon → Moroni.
- **Side threads:**
  - The plates of brass: Laban → Nephi → handed down with the records.
  - The 24 Jaredite plates: Ether → found by Limhi's explorers → translated by Mosiah → abridged by Moroni.

This makes the whole book one visible chain, ending in the coda's handoff to Joseph Smith.

**Layer 2: the family tree panel.** Each character's info panel has a **Family** tab: an interactive tree centered on that person, built automatically from `relations` in the content files.
- Ancestors are shown above and descendants below; click a name to re-center. People alive in the current scrubber year are highlighted.
- **Highlighted lines:**
  - Lehi & Sariah's family, plus Ishmael's family and Zoram.
  - The Nephite kings: Mosiah I → Benjamin → Mosiah II.
  - Alma's line: Alma → Alma → Helaman → Helaman → Nephi → Nephi → Nephi → Amos → Amos.
  - The Lamanite royal house: Lamoni's father → Anti-Nephi-Lehi; later Amalickiah and Ammoron.
  - Mulek's line through Zarahemla to Ammon and the Lamanite general Coriantumr.
- **The Jaredite ladder:** Ether 1:6–32 traces Ether back 30 generations to Jared. It's shown as one tall vertical ladder you scroll, with each king's own moment linked where one exists.

**Layer 3: peoples on the map.**
- Territories on the map are tinted by people: Nephites, Lamanites, Mulekites, Jaredites, Zoramites, Anti-Nephi-Lehies, Gadiantons.
- **The tints start as a family.** At S2 (2 Ne 5; Jacob 1:13–14), the colors visibly split from one household: Lehi's sons become the -ites. In 4 Nephi 1:17 the colors merge into one ("nor any manner of -ites"). At 4 Nephi 1:36–39 they split again.
- **Lineage trail** (optional): select a character and toggle it to see dots on the map where their ancestors and descendants lived, joined by thin family-colored lines.

---

## 6. Vision portals: object lessons as their own worlds

Visions, dreams and allegories aren't physical events, so they don't belong on the terrain. Each one is a **portal**: a glowing storybook frame standing in the diorama where the vision happened.
- **Getting in:** clicking the frame moves the camera *through* it into a small standalone world with its own look: a dreamlike palette, a parchment void, floating islands.
- **Inside:** you can orbit freely. Each symbol is clickable and shows its **meaning, quoted from the text's own interpretation**, with refs.
- **Getting out:** an Exit button returns you to the exact spot and time you left.

The same engine and art kit are used throughout. A portal is just a different `world` the scene loader can load.

| Portal | Where the frame stands | Inside | Interpretation refs |
|---|---|---|---|
| **The Tree of Life** (flagship) | Valley of Lemuel (N5) | The path, rod of iron, mist of darkness, river of filthy water, great and spacious building, the tree and its fruit. Lehi's family placed as he saw them. | 1 Ne 8; 11:8–25; 12:16–18; 15:21–36 |
| **Nephi's vision of the future** | Valley of Lemuel (N5, second frame) | A panorama of scenes in sequence: Mary, Christ's ministry, the Nephite future, the Gentiles crossing the sea, the book coming forth | 1 Ne 11–14 |
| **The allegory of the olive tree** | City of Nephi temple (S5) | A vineyard island with the tame tree, wild branches, grafts into the "nethermost parts". A mini step-through of the Lord of the vineyard's visits, ending with the final pruning. | Jacob 5–6 |
| **The brother of Jared on Mount Shelem** | Mount Shelem (J4) | The 16 stones; the veil; the finger of the Lord; then the Lord's premortal spirit body (depicted as light) | Ether 3 |
| **Lehi's throne vision** | Jerusalem (N1) | God on his throne with concourses of angels; the book given to Lehi | 1 Ne 1:8–15 |
| **Alma's seed** | Antionum (A11) | A seed that swells, sprouts and grows into a tree as you step through Alma 32's stages | Alma 32:28–43 |
| **The Liahona as a type** | With Alma's counsel to Helaman (A12) | The compass and the "far better land" | Alma 37:38–47 |

**Phasing:** the Tree of Life portal is part of the 1 Nephi MVP. It's the strongest single demo of the idea. The rest arrive with their books.

---

## 7. The visit of Christ: the climax of the experience

3 Nephi 11 is the center of the book, so it gets more space, a sequence of its own, and changes to the whole world.

**The approach (C4 to C5):**
1. **The destruction** (3 Ne 8): the globe-wide state change, with cities burned, sunk or buried.
2. **Three days of darkness** (3 Ne 8:20–23): the entire globe goes dark. Nothing is lit except a faint scrubber.
3. **The voice in the darkness** (3 Ne 9–10): the text appears as white type over black, with no diorama.
4. **Light returns over Bountiful**, and the camera slowly descends to the temple.

**The visit, expanded from 3 moments to 8:**

| # | Moment | Refs | Emphasis |
|---|---|---|---|
| C5a | The Father's voice; Christ descends | 3 Ne 11:1–12 | The camera looks up from the crowd; "Behold my Beloved Son" over the scene; the figure descends in white |
| C5b | The multitude feel the prints in his hands and feet, one by one | 3 Ne 11:13–17 | A long line of cutouts approaching; "Hosanna!" |
| C5c | Authority to baptize; the doctrine | 3 Ne 11:18–41 | Teaching card |
| C5d | The Sermon at the Temple | 3 Ne 12–14 | Teaching card with the Beatitudes as key verses |
| C5e | The law fulfilled; other sheep | 3 Ne 15–16 | Teaching card |
| C6 | The sick healed; the children blessed and encircled with fire | 3 Ne 17 | The emotional peak: angels and fire as light around the children |
| C7a | The sacrament; the twelve given power | 3 Ne 18 | Bread and wine; the twelve |
| C7b | The second day: the disciples baptized, Christ prays, their faces shine | 3 Ne 19 | Glowing faces (lighting) |
| C7c | Further teachings; the records checked; the Three Nephites | 3 Ne 20–28 | Teaching cards; Samuel's prophecy added to the record (3 Ne 23) |

**How it's marked as special:**
- **On the scrubber:** AD 34 gets a distinct marker, a small star of light. Its era band is the brightest color on the bar.
- **In the story tour:** it slows here. Each moment holds longer, the camera moves gently between them, and a "Visit of Christ" chapter title appears.
- **Afterwards, the world changes:** the visual tone stays warmer and golden through the Era of Peace (4 Nephi), then visibly cools as division returns (AD 201 onward).
- **A home-screen shortcut:** "Jump to the visit of Christ" sits alongside "Start at the beginning", so it's easy to reach directly.
- **Depiction (decided):** a clearly human figure in white robes, with recognisable posture and gestures (arms outstretched, hands showing the prints, kneeling to bless the children), but **no facial detail**. The figure radiates light: a soft glow and bloom that lights the crowd and the ground around it.

---

## 8. The storyboard

About **107 steps** across **~40 stages**. `[V]` = vision portal, `[C]` = chronicle card, `→` = journey. IDs are proposals.

### Era 0: Jaredites (~2200 – ~590 BC, approx)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| J1 | The tower and the confusion of tongues | Tower (Mesopotamia) | ~2200 BC | Ether 1:1–43 | Half-built tower, scattering crowds, Jared and his brother praying |
| J2 | Gathering in the valley of Nimrod | Valley of Nimrod | ~2200 | Ether 2:1–5 | Flocks, seeds, deseret (bees), the cloud |
| J3 | Camp at Moriancumer; barges built | Moriancumer (seashore) | ~2200 | Ether 2:13–25 | Tents, eight barges under construction |
| J4 | The sixteen stones on Mount Shelem `[V]` | Mount Shelem | ~2200 | Ether 3–4; 6:1–3 | Brother of Jared on the summit; vision bubble with the Lord's finger touching the stones |
| J5 | → The barges cross the sea (344 days) | Ocean journey | ~2200 | Ether 6:4–12 | Eight barges, glowing stones, waves |
| J6 | Landing; the people ask for a king | Moron (land of first inheritance) | ~2200 | Ether 6:12–30 | First settlement, Orihah anointed |
| J7 | `[C]` The kings: captivity, rebellion and restoration | Land Northward (globe) | ~2100–1000 | Ether 7–8; 9:1–13 | Cities appear and disappear; secret combinations |
| J8 | Omer flees past the hill Shim to Ablom | → Journey | ~ | Ether 9:3 | Route passing the future Cumorah |
| J9 | `[C]` Famine, serpents, Lib's great city by the narrow neck | Narrow Neck | ~ | Ether 9:28–35; 10 | Lib's city; the land southward as a hunting preserve |
| J10 | `[C]` Later kings and prophets | Land Northward | ~ | Ether 11 | — |
| J11 | Ether prophesies, then hides in a cavity of a rock | Moron | ~600 | Ether 12–13 | Ether in the rock cleft watching the cities |
| J12 | The last war: Coriantumr and Shiz at Ramah | Hill Ramah, waters of Ripliancum | ~590 | Ether 14–15 | Massed camps, fallen banners, Ether writing the end of the record |

### Era 1: Lehi & Nephi (600 – ~545 BC)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| N1 | Lehi's vision and warning `[V]` | Jerusalem: Lehi's house | 600 | 1 Ne 1 | Pillar of fire on a rock; Lehi on his bed with the vision bubble; mocking crowd |
| N2 | → Into the wilderness | Jerusalem → Valley of Lemuel | 600 | 1 Ne 2:1–15 | Family with tents and provisions leaving the city |
| N3 | The plates of brass | Jerusalem: Laban's house, streets, cave outside the walls | ~599 | 1 Ne 3–6 | Three vignettes: the first ask, the treasure rejected, Nephi alone at night with Zoram and the plates; Sariah’s joy and Lehi searching the plates back at the tents |
| N4 | Ishmael's family joins | Jerusalem → Lemuel | ~599 | 1 Ne 7 | Second trip; Nephi bound in the wilderness |
| N5 | The Tree of Life `[V]` | Valley of Lemuel | ~598 | 1 Ne 8–15 | Lehi telling his dream at the tents; two portal frames: the Tree of Life and Nephi's vision of the future (section 6) |
| N6 | The Liahona; departure to Shazer | Valley of Lemuel → Shazer | ~592 | 1 Ne 16:9–14 | Brass ball at the tent door |
| N7 | The broken bow | Mountain camp (wilderness) | ~592 | 1 Ne 16:17–32 | Broken steel bow, Nephi's new wooden bow, hunting on the mountain |
| N8 | Ishmael buried at Nahom | Nahom | ~592 | 1 Ne 16:33–39 | Burial, mourning, rebellion |
| N9 | Bountiful: the ship is built | Old World Bountiful | ~590 | 1 Ne 17; 18:1–4 | Ship on the shore, ore and tools, the brothers shocked |
| N10 | → Crossing: storm and rebellion | Ocean journey | ~590 | 1 Ne 18:5–22 | Ship in the storm, Nephi bound, the Liahona stopped |
| N11 | Landing in the promised land | Land of First Inheritance | ~589 | 1 Ne 18:23–25; 19–22 `[teachings]` | Tents on the shore, animals, ores; Nephi starts his plates |

### Era 2: Jacob to Omni (~588 – ~200 BC)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| S1 | Lehi's final blessings | Land of First Inheritance | ~588 | 2 Ne 1–4 | Lehi with the family; Nephi's psalm hotspot (2 Ne 4) |
| S2 | → Nephi separates; the city of Nephi and its temple | City of Nephi | ~588–570 | 2 Ne 5 | Journey from the coast; temple "after the manner of Solomon's"; swords made after Laban's |
| S3 | Teachings at the temple | City of Nephi | ~559–545 | 2 Ne 6–33 `[teachings]` | Jacob preaching; Isaiah/Nephi hotspots |
| S4 | Jacob's temple sermon | City of Nephi | ~544 | Jacob 1–4 | Crowd at the temple |
| S5 | The allegory of the olive tree `[V]` | City of Nephi | ~544 | Jacob 5–6 | Jacob at the temple; the portal frame into the vineyard (section 6) |
| S6 | Sherem confronts Jacob | City of Nephi | ~ | Jacob 7 | Sherem falling at the temple |
| S7 | Enos prays in the forest | Forest near Nephi | ~ | Enos 1 | Enos kneeling, beasts in the woods |
| S8 | `[C]` Jarom and Omni's generations | Land of Nephi (globe) | ~399–200 | Jarom; Omni 1:1–11 | Fortifications grow; wars on the globe |
| S9 | → Mulek's people cross the sea | Jerusalem → Desolation coast → Zarahemla | ~587 (journey) | Omni 1:15–16; Hel 6:10; 8:21 | Ship; landing in the land northward |
| S10 | → Mosiah I leads the righteous to Zarahemla | Nephi → Zarahemla | ~200 | Omni 1:12–19 | Two peoples meet; tents beside the stone city |
| S11 | Coriantumr found (the Jaredite lane ends) | Zarahemla | ~200 | Omni 1:20–22 | Old Jaredite king among the people of Zarahemla; a large engraved stone |
| S12 | `[C]` Words of Mormon | — | — | W of M | Mormon's editorial note |

### Era 3: Zeniff & the Mosiahs (~200 – 92 BC)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| Z1 | → Zeniff returns to the land of Nephi | Lehi-Nephi | ~200 | Omni 1:27–30; Mosiah 9–10 | Colony rebuilding the walls; Lamanite wars |
| Z2 | King Noah's court; Abinadi | Lehi-Nephi: palace and tower | ~150 | Mosiah 11–17 | Tower, palace, the trial; Alma fleeing |
| Z3 | Waters of Mormon | Waters of Mormon | ~147 | Mosiah 18 | Thicket, fountain, baptisms |
| Z4 | Noah overthrown; Lamanite daughters taken | Lehi-Nephi, Shemlon | ~145 | Mosiah 19–20 | Gideon at the tower; dancing daughters |
| Z5 | Limhi's 43 explorers find the Jaredite ruins | Land Northward (Desolation ruins) | ~122 | Mosiah 8:7–11; 21:25–27 | Bones and ruins of the J12 battlefield; the 24 gold plates |
| Z6 | Benjamin's speech from the tower | Zarahemla | ~124 | Mosiah 1–6 | Tower, families in tents facing the temple |
| Z7 | Ammon finds Limhi | Shilom / Lehi-Nephi | ~121 | Mosiah 7–8 | Ammon's 16 men, Limhi's guards |
| Z8 | → Limhi's escape | Lehi-Nephi → Zarahemla | ~121 | Mosiah 22 | Drunken guards; the people slipping through the back pass |
| Z9 | → Alma's people: Helam, bondage, escape | Helam → Zarahemla | ~121–120 | Mosiah 23–24 | Burdens on backs; Lamanites asleep |
| Z10 | Alma the Younger and the angel | Zarahemla region | ~100 | Mosiah 25–27 | The angel and the shaking ground |
| Z11 | Reign of the judges begins | Zarahemla | 92 | Mosiah 28–29 | Mosiah translating the Jaredite plates; sons departing |

### Era 4: Reign of the Judges (91 – 1 BC)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| A1 | Nehor and Gideon | Zarahemla; hill Manti | 91 | Alma 1 | Old Gideon slain; Nehor's execution (implied) |
| A2 | The Amlicite war | Hill Amnihu; River Sidon | 87 | Alma 2–3 | Armies at the river crossing; marked foreheads |
| A3 | Alma's ministry | Zarahemla, Gideon, Melek | 83 | Alma 4–8:5 `[teachings]` | Alma preaching in each city |
| A4 | Alma and Amulek at Ammonihah | Ammonihah | 82 | Alma 8–14 | Zeezrom; the fire (shown symbolically); the prison walls falling |
| A5 | Desolation of Nehors | Ammonihah (ruins) | 81 | Alma 15–16 | Ruined city state |
| A6 | Ammon at the waters of Sebus; Lamoni | Land of Ishmael | ~90 | Alma 17–19 | Flocks; Ammon defending them; Lamoni's court |
| A7 | Aaron, Middoni, and the king's conversion | Middoni; city of Nephi | ~90–88 | Alma 20–22 | Prison; the king's palace |
| A8 | The Anti-Nephi-Lehies bury their swords | Land of Nephi | ~84 | Alma 23–26 | Buried weapons; people kneeling |
| A9 | → Migration to Jershon | Land of Nephi → Jershon | ~78 | Alma 27–29 | Refugee column |
| A10 | Korihor | Zarahemla | 75 | Alma 30 | Korihor before Alma, struck dumb |
| A11 | The Zoramites and the Rameumptom | Antionum | 75 | Alma 31–35 `[teachings]` | Tower platform; the poor outside the synagogue |
| A12 | Alma's counsel to his sons | Zarahemla: Alma's house | 73 | Alma 36–42 | Alma with his three sons; teaching cards for Helaman, Shiblon and Corianton; the Liahona portal |
| A13 | Moroni vs Zerahemnah at the Sidon | Riplah / River Sidon | 74 | Alma 43–44 | Breastplates; the ambush at the river |
| A14 | The Title of Liberty | Zarahemla | 73 | Alma 45–46 | Torn coat on a pole; people running together |
| A15 | Amalickiah and Lehonti on Mount Antipas | Land of Nephi | 73 | Alma 47 | Mountain camp; poison (implied) |
| A16 | The forts hold: Ammonihah and Noah | Noah (city) | 72 | Alma 48–49 | Earthworks, banks, the Lamanites repelled |
| A17 | Moroni fortifies the land | East-coast line | 72–68 | Alma 50:1–24 | Ridges, pickets, towers; new cities Moroni, Nephihah, Lehi |
| A18 | → Morianton's flight; Teancum at the narrow neck | Narrow Neck | 68 | Alma 50:25–36 | Teancum heading off the flight |
| A19 | King-men; Teancum kills Amalickiah | City Bountiful (east sea) | 67 | Alma 51 | Teancum's javelin in the tent (implied) |
| A20 | Mulek retaken by decoy | Mulek | 64 | Alma 52–53 | Teancum's decoy, the trap |
| A21 | Gid: prisoners freed with wine | Gid | ~63 | Alma 54–55 | Drunk guards; weapons passed to prisoners |
| A22 | Helaman's 2,000 at Antiparah | Antiparah | 65–64 | Alma 53:10–23; 56 | Stripling warriors with their mothers' faith; the decoy march |
| A23 | Cumeni and the 2,060 | Cumeni | 63 | Alma 57 | None slain; all wounded |
| A24 | Manti taken by stratagem | Manti | 63 | Alma 58 | Hidden armies in the wilderness |
| A25 | Pahoran, Pachus, and Moroni's letter | Zarahemla; Gideon | 62 | Alma 59–61 | Pahoran's flight; the epistles as hotspots |
| A26 | Nephihah retaken; Teancum's death; peace | Nephihah; Moroni (city) | 61 | Alma 62 | Ropes and ladders; Teancum at Ammoron's tent |
| A27 | Hagoth's ships sail | West sea by the narrow neck | 55 | Alma 63 | Ships leaving; a globe journey that fades out (destination unknown) |
| H1 | Kishkumen; Pahoran murdered | Zarahemla | 52 | Hel 1:1–12 | Judgment seat (aftermath) |
| H2 | Coriantumr (Lamanite) takes Zarahemla | Zarahemla → Bountiful | 51 | Hel 1:14–34 | Lamanite army in the city; trapped between armies |
| H3 | → Migration north; houses of cement | Land Northward | 46 | Hel 3 | Cement houses; timber shipped north |
| H4 | `[C]` Gadianton's band; Nephite decline | Globe | 50–31 | Hel 2; 4 | Lost lands to the Lamanites |
| H5 | Nephi and Lehi encircled by fire | Land of Nephi prison | ~30 | Hel 5 | Pillar of fire around them; darkness; 300 converts |
| H6 | Nephi on his garden tower | Zarahemla | ~23 | Hel 6–10 | Tower beside the highway; the chief judge slain (implied) |
| H7 | Famine | Globe | 20–17 | Hel 11–12 | Dry land, then rain |
| H8 | Samuel the Lamanite on the wall | Zarahemla | 6 | Hel 13–16 | Samuel on the wall, arrows and stones missing |

### Era 5: Sign and visit of Christ (AD 1 – 34)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| C1 | The night without darkness | Zarahemla | 1 | 3 Ne 1 | New star; daylight sky at night (lighting change) |
| C2 | Lachoneus gathers the people; the Gadianton war | Zarahemla & Bountiful (fortified gathering) | 16–21 | 3 Ne 2–4 | Massed people and stores; Giddianhi's army |
| C3 | `[C]` Government collapses into tribes | Globe | 30 | 3 Ne 5–7 | Map fragments into tribes |
| C4 | The great destruction | Globe and many stages | 34 | 3 Ne 8–10 | Global state change: Zarahemla burned, Moroni sunk, Moronihah buried, Jerusalem flooded; 3 days of darkness |
| C5a–e | **Christ appears at the temple in Bountiful** (five moments, see section 7) | City Bountiful | 34 | 3 Ne 11–16 | The Father's voice; the descent; the prints in his hands and feet; the Sermon at the Temple |
| C6 | Christ heals the sick and blesses the children | City Bountiful | 34 | 3 Ne 17 | Children encircled with fire; angels (as light) |
| C7a–c | The sacrament; the second day; further teachings | City Bountiful | 34 | 3 Ne 18–28 | Bread and wine; disciples baptized with shining faces; the Three Nephites |
| C8 | `[C]` Mormon's words to the Gentiles | — | — | 3 Ne 29–30 | — |

### Era 6: Era of Peace (AD 35 – ~320)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| P1 | `[C]` All things common; Zarahemla rebuilt | Globe | 35–200 | 4 Ne 1:1–23 | Golden lighting; rebuilt cities |
| P2 | `[C]` Division into classes and -ites | Globe | 201–320 | 4 Ne 1:24–47 | Map divides again |
| P3 | Ammaron hides the records in hill Shim | Hill Shim | 320 | 4 Ne 1:48–49 | Records into the hill |

### Era 7: Mormon & Moroni (AD 321 – 421)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| M1 | Young Mormon carried to Zarahemla | Zarahemla | 322 | Morm 1 | City of crowds and wickedness |
| M2 | → Mormon leads the armies; the retreat north | Angola → David → Joshua → Jashon → Shem | 327–346 | Morm 2:1–27 | Retreat route on the region map |
| M3 | The treaty: the land divided at the narrow pass | Narrow Neck | 350 | Morm 2:28–29 | Border line on the map |
| M4 | Battles at Desolation, Teancum and Boaz | Desolation; Teancum | 360–380 | Morm 3–5 | Burning towers; Mormon retrieves the records from Shim |
| M5 | The last battle at Cumorah | Hill Cumorah | 385 | Morm 6 | Mormon and Moroni on the hill; armies below; the record hidden |
| M6 | Moroni alone | Land Northward | 400–421 | Morm 7–9; Moro 1–9 | Moroni wandering, writing; sermon and letter hotspots |
| M7 | Moroni seals the record | (hill) | 421 | Moro 10 | Final words; plates in a stone box |

### Coda: The record comes forth (1823 – 1827)
| # | Moment | Stage | Year | Refs | In the diorama |
|---|---|---|---|---|---|
| X1 | The world turns | Globe | — | — | The imagined New World cross-fades into the modern coastline; 1,400 years elide |
| X2 | Moroni appears to Joseph Smith | Joseph Smith home, Palmyra NY | 1823 | Prophecy refs: 2 Ne 27; Morm 8:14–16; Ether 5 | Light-filled room (see the open question about the source text) |
| X3 | Joseph receives the plates | Hill near Manchester, NY | 1827 | Testimony of the Three/Eight Witnesses (front matter) | Stone box opened; the plates; the camera pulls back to the globe |

**Totals:** 107 steps, ~40 stages, ~16 journeys, ~7 vision portals, ~40 teachings.

### Diorama priority (decided)

**All 107 steps go into the data.** Each one gets its place, year, refs, summary and teachings, so the scrubber, the story tour and the scripture panel are complete from the start. Full dioramas are built first for the **46 most iconic moments** listed below.

Every other moment uses the **card fallback** until its art exists: a marker at its place on the map plus its card, with summary, teachings and refs. Upgrading a moment to a diorama later only adds content files; no code changes.

| Era | Full dioramas first |
|---|---|
| Jaredites | J1 the tower · J3 the barges built · J4 Mount Shelem · J12 the last war |
| Lehi & Nephi (MVP) | All of N1–N11 |
| Jacob – Omni | S2 the city of Nephi and its temple · S5 the olive tree (frame at the temple) · S7 Enos in the forest · S10 Mosiah I reaches Zarahemla |
| Zeniff & the Mosiahs | Z2 Abinadi · Z3 Waters of Mormon · Z6 Benjamin's tower · Z8 Limhi's escape · Z9 Alma's people in Helam · Z10 Alma the Younger and the angel |
| Judges | A4 Ammonihah · A6 Ammon at Sebus · A8 swords buried · A11 the Rameumptom · A13 Zerahemnah at the Sidon · A14 the Title of Liberty · A17 Moroni's fortifications · A22 the 2,000 at Antiparah · A23 Cumeni · H5 Nephi and Lehi encircled by fire · H8 Samuel on the wall |
| Christ | C1 the night without darkness · C4 the destruction and darkness · C5a the descent · C5b the prints · C5d the Sermon at the Temple · C6 the children · C7b the second day |
| Mormon & Moroni | M5 Cumorah · M7 Moroni seals the record |
| Coda | X3 Joseph receives the plates |

---

## 9. Defaults I chose (push back on any of these)

1. **Christ, God and angels** (decided): readable human figures radiating light. Christ and God have no facial detail; Christ is in white robes, and his posture carries the meaning. Angels have a light, simple face and less glow.
2. **Violence is implied, not shown.** Aftermath, fallen banners, a drawn sword, a burning city at a distance; no bodies or killing poses (Laban, Nehor, Amalickiah, Moroni 9).
3. **Cumorah framing.** The Book of Mormon's Cumorah (M5) sits in the imagined land northward. The coda's hill in New York is described as "where Moroni deposited the plates" (X3). The story transitions between them without equating them.
4. **Jaredite dates** are approximate. On the scrubber they come first; the final battle is put at ~590 BC so it overlaps Lehi's landing.
5. **The Mulekite journey** is shown as a single route: Jerusalem (~587) → land northward → Zarahemla.
6. **Hagoth's ships** sail off and fade, with no destination.

## 10. Open questions for you

1. ~~Is ~100 steps the right granularity?~~ **Decided:** all 107 steps go in the data. The 46 most iconic get full dioramas first, and the rest use the card fallback until they get art (see "Diorama priority" in section 8).
2. ~~The coda's source text~~ **Decided:** use a public-domain history of Joseph Smith, such as the 1842 *Times and Seasons* "History of Joseph Smith". You'll find the file; I'll ask for it when the coda work starts, in Phase 7.
3. ~~Interleaved or separate Jaredites?~~ **Decided:** the scrubber is always chronological; story tour mode defaults to reading order, with a chronological toggle (see section 3).
4. ~~Anything you want added or merged?~~ **Decided:**
   - Teachings are visible and one click deep (section 4).
   - Genealogy gets three layers (section 5).
   - Object lessons become vision portals (section 6).
   - The visit of Christ is the emphasized climax (section 7).
   - Alma 36–42 is now a full moment (A12).
5. ~~How should the MVP end?~~ **Decided:** the first release ends at the landing in the promised land (N11). S1–S2 come in Phase 3.
6. ~~How should Christ be depicted?~~ **Decided:** a recognisably human figure, no facial detail, radiating light (sections 7 and 9).
7. ~~Genealogy scope for the MVP?~~ **Decided, a reasonable amount:**
   - **First release (1 Nephi):**
     - A family tree panel for Lehi's household: Lehi & Sariah; Laman, Lemuel, Sam and Nephi; Jacob and Joseph, born in the wilderness; Ishmael's family; Zoram.
     - A note that the plates of brass hold Lehi's genealogy back to Joseph of Egypt (1 Ne 5:14–16).
     - The first stretch of the "Follow the Plates" thread: the plates of brass from Laban to Nephi, then Nephi starting his own plates at the landing.
   - **Phase 3:** the -ite territory tints, when the family splits into peoples.
   - **Later:** the rest of the record-keeper thread and the other family lines, book by book. The Jaredite ladder and the lineage trail on the map come last.
