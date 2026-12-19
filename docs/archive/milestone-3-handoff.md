# Handoff: milestone 3 (N1, N2, N5, N9, N11)

_Carried out on 2026-12-19 (see status.md); kept for its notes and gotchas._

_Written 2026-12-19 at the end of a session, for the next one. Read with [phase-2-session.md](../phase-2-session.md) (milestone 3) and [status.md](../status.md)._

## Where it stands
Committed in `75679f8`:
- **Engine:**
  - Batch 3 poses (`src/data/poses.ts`), each with `alt` fallbacks to batch 1 paintings; a lying pose with no painting falls to the code-painted figure (`src/stage/art.ts`).
  - Crowds of 16 or fewer with a `pose` or `art` stand as people (`StandeeCrowd` in `src/stage/Diorama.tsx`); `art: townsperson` uses scenery `townsperson-1..6` in turn.
  - Kit elements take a `variant`. A scenery fallback passes the rest of its name as the variant: `beast-ox` stands in as a `beast` ox, and `ore-copper` as copper ore.
  - New kit pieces: `house-open` (Lehi's house, cut away, with a bed), `stream`, `sea`, `forge`, `ore`, `timber`, `field`, `beast`, `ship-frame`, `tree-fruit` and `bed`. The `ship` was restyled: its stem and stern curl, because it is "not after the manner of men" (1 Ne 18:2).
  - A water pattern (`PAT.water`) was added to the kit shader. The pillar of fire now carries its own rock.
- **N1** (3 beats): the pillar of fire on a rock outside the walls (1:6), Lehi on his bed with the throne-vision frame (1:9), and the crowd mocking (1:19).
- **N2** (4 beats): leaving by the south gate (beat 1 plays on the `jerusalem` stage), the altar of stones (2:7), Lehi and his sons by the river (2:9), and Nephi praying with Sam (2:16).
- **N5** (4 beats): the dream told (8:10), "a tender parent" (8:37), "a Savior of the world" (10:4), and Nephi pondering (11:1). The two portal frames stand for every beat.
- **The camp is now on the stage:** `content/stages/valley-of-lemuel.yaml` holds the ground mat, the tents, the altar and the river (a smooth curve of `stream` pieces down the east side). N3's last beat no longer lists them.
- All quotations pass the build. N1 and N2 were checked in screenshots and look right. N5 was screenshotted but not yet looked at.

## Step 1: cut the new art (it is in `art-src/incoming/`)
All of batch 2 and batch 3 arrived under ChatGPT's own file names. **Open each image and check what it holds and the order of its cells** against [art/prompts-batch-2.md](../art/prompts-batch-2.md), [art/prompts-batch-3.md](../art/prompts-batch-3.md) and `art-src/sheets.yaml`. Then rename it and run `npx tsx tools/cut-art.ts`. The likely mapping, judged from the names only:

| Incoming file | Rename to |
|---|---|
| Four Ancient Desert Camps and Altar.png | `tents.png` |
| Desert Valley Campsite Mat.png | `camp-ground.png` |
| Elderly Lehi_ Six Reverent Poses.png | `lehi-2.png` |
| Nephi's six ancient craft poses.png | `nephi-2.png` |
| Laman’s Six Ancient Journey Poses.png | `laman-2.png` |
| Lemuel’s six-pose standee sheet.png | `lemuel-2.png` |
| Sam’s Three Journey Poses.png | `sam-2.png` |
| Sariah’s Three Gentle Journey Poses.png | `sariah-2.png` |
| Six Ancient Jerusalem Figures in Scornful Poses.png | `townspeople.png` |
| Ancient Animal Sticker Sheet.png | `beasts.png` |
| Ancient village resource set pieces.png | `workshop.png` |
| Ancient gold tablets with stylus and hammer.png | `objects-nephi.png` |

After cutting:
- Check the sizes of the new set-pieces against the figures, and adjust `width` and `scale` where needed.
- The painted ground mat has its own stream along its top edge. Make it agree with the code river on the stage's east side, by moving or rotating the mat or the river.
- Retake N1–N5. The content build lists every pose that still lacks a painting.

## Step 2: build N9 and N11 (planned, not yet written)
Read the verses first (1 Ne 17; 18:1–4, 23–25; 19:1–10). The beats below are only a plan; check every caption against the text.

**N9, `old-world-bountiful`** (the stage has no elements yet):
- **Stage elements:**
  - The sea runs along the south edge. The real coast lies south of the anchor, but the level pad does not reach the water. Use `sea` pieces at about `scale: 3`, with their shoreline near north = −480, so the water runs out to the pad's edge.
  - Add tents (`scenery` with `tent-*`), `tree-fruit` and palms.
  - Check placement in the browser first (`P`).
- **Beats:**
  1. Arriving at the seashore, with the family rejoicing (17:5–6). A possible caption: "we were exceedingly rejoiced when we came to the seashore".
  2. Ore, the forge and timber. Nephi is at the bellows; the brothers mock: "Our brother is a fool" (17:9–18). No ship frame yet, because they see he is "about to build a ship".
  3. The Lord shakes them. Nephi stretches forth his hand over the `ship-frame` (17:53–55): "I am thy brother, yea, even thy younger brother; wherefore, worship the Lord thy God".
  4. The finished `ship` at the water's edge, with the brothers humbled (18:1–4): "the workmanship thereof was exceedingly fine".
- Scale the ship and the frame to about 2.5. The teaching banner (`nephi-rebukes-his-brothers`) shows in beat 1 only.

**N11, `land-of-first-inheritance`:**
- **Stage elements:** the sea lies to the west ("the west seashore"). Confirm that in the browser, and rotate the `sea` pieces to match. Add tents, trees and a `field`.
- **Beats:**
  1. Landing: the ship at the shore and the tents pitched (18:23).
  2. Seeds planted with the `plant` pose; `beast-*` scenery in the forest edge; `ore-gold` and `ore-copper` (18:24–25).
  3. Nephi makes plates of ore and engraves on them (19:1): the `engrave` pose, with the `plates-of-nephi` object and a hotspot.
  4. Nephi testifies that the Lord comes in six hundred years (19:8), and that He "yieldeth himself... as a man, into the hands of wicked men, to be lifted up" (19:10). This is the Christ beat; keep it plain and reverent.

## Step 3: finish the milestone
- Add each new scene to `SHOTS` in `tools/screenshots.ts` and retake the screenshots.
- Extend `tests/` to cover N1 and N5's frames, and run the checks: `npm test`, `npm run build:content`, `npx tsc -b`, `npx vite build` and `npx playwright test` (never `playwright install`).
- Update `status.md`, `architecture.md` (standee crowds, kit variants, the water pattern) and `authoring.md` (crowd `pose`/`art`, kit `variant`, the new pieces). Record the decisions in `decisions.md`: the camp moved to the stage, the curled ship, crowds as standees, and the lying-pose fallback.
- Commit, push, then **ask the user to test on their second laptop.** Milestone 3 isn't done until they have.

## Gotchas
- A beat's camera `at` puts the subject in the middle of the screen, and the info panel covers the left third. Set `at` 30–60 m west of the subject so it shows to the right of the panel.
- Ad-hoc screenshots: `SHOT_DIR=<dir> SHOT_QUERY='step=<id>&beat=<n>' npx tsx tools/screenshots.ts http://localhost:5173 <name>` (`beat` is 1-based). The dev server must be running; it was found stopped overnight once.
- Each element id must be unique across the stage's elements and the moment's. The camp's ids (`camp-ground`, `tent-of-lehi`, `altar-of-stones`, `river-*`) now belong to the stage.
