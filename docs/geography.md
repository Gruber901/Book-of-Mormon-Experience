# Geography of the New World

_The imagined New World is one artistic interpretation. It is drawn to satisfy the Book of Mormon's own internal geography, and it makes no claim about where these events happened on the real earth. The coda (X1) visibly turns it into the real coastline, so the interpretation is never presented as fact._

This is the reference every later session follows when it places anything. Change the map by editing the sources below and running `npm run build:world`; never hand-edit the outputs.

![The New World, labelled](geography-map.svg)

## Sources and outputs

| File | What it is |
|---|---|
| `content/world/newworld.geojson` | The coastline, the waters of Ripliancum, the river Sidon, the named regions, and the relief control shapes (ridges, plateau, basins, peaks). Coordinates are `[lon, lat]`. |
| `content/world/old-world-relief.json` | Hand-made relief and biome masks for the real world (ridges, plateaus, deserts, green lands). |
| `content/world/source/ne_*.geojson` | Natural Earth land, lakes and rivers (public domain), cached so the build runs offline. |
| `content/locations/*.yaml` | Every named place. New World places carry `interpreted: true`. |
| `tools/build-world-map.ts` | Builds `public/world/` (globe and detail data maps, coast and river lines) and `docs/geography-map.svg`. |

**Scale.** The New World sits in the Americas' longitude band, from about 0.6°N to 21°N and 93.5°W to 86°W: about 2,300 km from south to north and 700 km across, the size of Central America. One degree is about 111 km.

**Drawn 1.6× larger.** Everything here is authored at true size, and the travel-time checks use true distances. The app draws the New World 1.6 times larger (`src/globe/enlarge.ts`, applied by the world and content builds), so the land reads bigger on the globe. Author coordinates as written in this file; never pre-scale them. `docs/geography-map.svg` shows the land as drawn.

**Coastline detail.** The GeoJSON coast is a simple polygon you can edit by hand. The build roughens it with deterministic midpoint displacement (`roughen` in the GeoJSON), so the same file always gives the same coast and the authored vertices never move.

## The constraints

Each constraint below is met by the map. The refs are the evidence; quotations are from the text.

### The shape of the land
1. **A land southward and a land northward, joined by a small neck of land.** "There being a small neck of land between the land northward and the land southward" (Alma 22:32). The land southward is "nearly surrounded by water" (Alma 22:32). _Map:_ two bodies of land joined by a neck at about 12.3°–12.8°N.
2. **The neck is about a day and a half's journey across, from the east sea to the west sea**, "on the line Bountiful and the land Desolation" (Alma 22:32). A fortified line "from the west sea, even unto the east" was "a day's journey for a Nephite" (Hel 4:7). _Map:_ the neck is about 55–60 km across; the fortified line through Bountiful just south of it is a little wider.
3. **A narrow pass leads through the neck into the land northward, by the sea** (Alma 50:34; 52:9; Morm 2:29). _Map:_ the location `narrow-neck` marks the pass; Teancum heads off Morianton there (A18), and the treaty line of AD 350 runs through it (M3).
4. **Seas on every side**: "from the sea south to the sea north, from the sea west to the sea east" (Hel 3:8). _Map:_ the whole New World is an island continent.
5. **The Jaredites built a great city "by the narrow neck of land, by the place where the sea divides the land"** (Ether 10:20), and kept the land southward as a wilderness for game (Ether 10:21). _Map:_ `libs-city`, just north of the neck.

### The narrow strip of wilderness
6. **A narrow strip of wilderness runs "from the sea east even to the sea west"** and divides the land of Nephi from the land of Zarahemla, "through the borders of Manti, by the head of the river Sidon" (Alma 22:27). _Map:_ a forested ridge across the whole land southward at about 6.0°–6.7°N; Manti and the head of the Sidon sit on its northern edge.

### The land of Nephi
7. **The land of Nephi lies higher than Zarahemla.** People go "up" to Nephi and "down" to Zarahemla (Omni 1:13; Mosiah 7:1–4; Alma 17:8). _Map:_ the Highlands of Nephi plateau (relief 0.42) south of the strip, against the low Sidon basin (0.1).
8. **Lehi lands on the west coast**, the land of the fathers' first inheritance, "on the west in the land of Nephi … bordering along by the seashore" (Alma 22:28; 1 Ne 18:23). _Map:_ `land-of-first-inheritance` on the west shore at 3.2°N.
9. **Shilom is beside Lehi-Nephi** (Mosiah 9:8; 7:5). **The waters of Mormon are in the borders of the land** (Mosiah 18:4). **Helam is eight days' journey from Mormon** (Mosiah 23:3) and **twelve days from Zarahemla** (Mosiah 24:25). _Map:_ Mormon is about 60 km from the city of Nephi; Helam is about 150 km beyond Mormon and about 295 km from Zarahemla (about 20–25 km a day for families with flocks).
10. **Ammon's party wanders forty days** looking for Lehi-Nephi (Mosiah 7:4). They were lost, so this is not a distance; the map only needs the city to be well beyond the strip.

### The land of Zarahemla and the river Sidon
11. **The Sidon rises in the south**, "in the south wilderness, away up beyond the borders of the land of Manti" (Alma 16:6; 43:22), **and flows north past Zarahemla** (Alma 2:15; Alma 22:29 "at the head of the river Sidon" on the south). _Map:_ the Sidon rises in the strip near Manti and flows north to a bay of the north shore at about 12°N.
12. **Zarahemla is on the west of the Sidon**; **the hill Amnihu and the valley of Gideon are on the east** (Alma 2:15; 6:7). _Map:_ Zarahemla sits 10 km west of the river; Amnihu and Gideon lie east of it.
13. **Melek is west of the Sidon, by the borders of the wilderness**, and **Ammonihah is three days' journey north of Melek** (Alma 8:3, 6). _Map:_ Melek is about 150 km west of the river; Ammonihah is about 100 km north of it. Noah is near Ammonihah (Alma 49:12).
14. **Riplah is a hill east of the Sidon** where Moroni hid part of his army (Alma 43:31). **Minon is above (south of) Zarahemla** (Alma 2:24).
15. **Jershon is on the east by the sea, joining the land Bountiful on its south** (Alma 27:22). **Antionum is east of Zarahemla, by the seashore, south of Jershon, bordering the wilderness south** (Alma 31:3). _Map:_ Jershon at 9.5°N on the east coast, Antionum below it at 7.6°N.
16. **The east-sea cities**: Moroni is "by the east sea; and it was on the south by the line of the possessions of the Lamanites" (Alma 50:13); Nephihah joins Moroni and Aaron (Alma 50:14); Lehi is "in the north by the borders of the seashore" (Alma 50:15); Morianton borders Lehi (Alma 50:25); Omner, Gid and Mulek lie up the coast toward Bountiful (Alma 51:26; 52:2). _Map:_ the forts line the east coast from 6.75°N (Moroni) to 10.7°N (Mulek), each 35–90 km from the sea.
17. **The south-west frontier**: Antiparah, Judea and Cumeni, with Antiparah near the seashore (Alma 56:9, 14, 31; 57:7). _Map:_ the three cities sit just north of the strip on the west side, Antiparah 45 km from the sea.
18. **Joshua is "in the borders west by the seashore"** (Morm 2:6), on Mormon's retreat with Angola and David (Morm 2:4–6).

### Bountiful and the land northward
19. **The land Bountiful runs "from the east unto the west sea"** just south of Desolation (Alma 22:29–33); **the city Bountiful is near the east sea** (Alma 52:9, 17–18; 3 Ne 11:1). _Map:_ the land Bountiful spans the north end of the land southward; the city and its temple stand 40 km from the east sea.
20. **Hagoth launches his ships "into the west sea, by the narrow neck"** from "the borders of the land Bountiful, by the land Desolation" (Alma 63:5). _Map:_ `west-sea-shipyard`, on the west shore at the foot of the neck.
21. **Desolation is the land just north of the neck**, the place where the people of Zarahemla first landed and found the Jaredites' bones (Alma 22:30–31; Omni 1:16). It is desolate "save it were for timber" (Hel 3:5–6). _Map:_ the steppe-and-hills biome north of the neck has few trees; `mulek-landing` is on its west coast.
22. **Moron, the Jaredite king's land, is near Desolation** (Ether 7:6). **Teancum is by the seashore near Desolation** (Morm 4:3). _Map:_ Moron about 185 km north-west of the neck; Teancum on the east coast.
23. **Hill Shim is in the land Antum** (Morm 1:3) and **Omer passed it on his way "eastward" to Ablom, "by the seashore"**, passing "the place where the Nephites were destroyed" (Ether 9:3). _Map:_ Shim at 15.2°N; Ablom on the east coast at 16.5°N; Ramah/Cumorah between them, so Omer's route passes both.
24. **Ramah and Cumorah are one hill** (Ether 15:11), **"by the waters of Ripliancum"**, waters whose name means "large, or to exceed all" (Ether 15:8, 11; Morm 6:2). _Map:_ the hill stands on the south-west shore of a large lake, the largest water in the land northward.

### Old World placements
The Old World is real. Jerusalem is at its real position. The other 1 Nephi places follow the text's directions on the real map:
- **The valley of Lemuel** is three days beyond the Red Sea's shore, by a river that empties into the Red Sea (1 Ne 2:5–9). _Map:_ near the Gulf of Aqaba's east coast.
- **Shazer, the mountain camp and Nahom** follow "nearly a south-southeast direction" down the Red Sea coast (1 Ne 16:13–14, 33–34). _Map:_ down the Hejaz to the Yemen highlands.
- **Bountiful** lies "nearly eastward" from Nahom, a land "of much fruit and also wild honey" by the sea (1 Ne 17:1, 5–6). _Map:_ the green Dhofar coast, which the relief data marks as lush.
- **The great tower** stands in Mesopotamia; **the valley of Nimrod** is "northward" of it (Ether 2:1); **Moriancumer** is by "that great sea which divideth the lands" (Ether 2:13). _Map:_ Moriancumer and Mount Shelem on the Makran coast of the Arabian Sea, as an interpretation.

**The great waters** (N10's storm, 1 Ne 18:8-22) is artistic: open Pacific at 6°S 172°E, on the drawn route of Lehi's ship and out of sight of land. The text names no place for it.

## Relief (heights)
All heights are 0..1 of the relief range; the globe exaggerates them for the storybook look.
- Highlands of Nephi: a plateau at 0.42, with a southern cordillera (0.58) and Mount Antipas (0.72).
- The narrow strip of wilderness: a ridge at 0.62, about 95 km wide.
- The Sidon basin (0.1) and valley (0.03) run the length of the land of Zarahemla, with low hills to the west (0.34) and the east wilderness (0.26).
- The land northward: rolling hills (0.36) with the hills Shim and Ramah standing out, and northern heights (0.55).

## Biomes
- Land of Nephi: highland jungle on the heights, olive hills and fields on the plateau, jungle on the coasts.
- Narrow strip of wilderness: highland jungle.
- Land of Zarahemla: fertile river valley along the Sidon, fields and olive hills to the west, jungle on the east coast.
- Bountiful: lush jungle ("filled with all manner of wild animals," Alma 22:31).
- Desolation: steppe and bare hills, "without timber" (Hel 3:5–6).
- Land northward: olive hills, drier steppe in the far north, fields around the waters of Ripliancum.

## Travel times, checked
| Journey | Text | Map distance | Per day |
|---|---|---|---|
| Across the neck | a day and a half (Alma 22:32) | about 58 km | about 39 km |
| Melek → Ammonihah | three days (Alma 8:6) | about 100 km | about 33 km |
| Mormon → Helam | eight days, with families and flocks (Mosiah 23:3) | about 150 km | about 18 km |
| Helam → Zarahemla | twelve days, with families and flocks (Mosiah 24:25) | about 295 km | about 25 km |

## Placing something new
1. Read the constraints above that mention the place or its neighbours.
2. Add or edit `content/locations/<id>.yaml` with `interpreted: true` and a comment citing the refs that fix it.
3. If the place changes the land itself, edit `newworld.geojson` and run `npm run build:world`.
4. Use placement mode in the app (press `P`) to read coordinates off the globe.
5. Add a line to this document if the place adds a new constraint.
