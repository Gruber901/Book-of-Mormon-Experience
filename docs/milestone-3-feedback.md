# Handoff: milestone 3 feedback session

_Written 2026-12-19. Built in `d5a84dd`; the user hasn't reviewed it yet. Read [status.md](status.md) first._

## What to show the user (open with `/?step=<id>&beat=<n>`, 1-based)
- `n1-lehis-vision` 1–3: the pillar of fire, Lehi on his bed with the throne-vision frame, the painted townspeople mocking.
- `n2-into-the-wilderness` 1–4 and `n5-tree-of-life` 1–4: the camp with the painted tents, mat and altar.
- `n9-the-ship` 1–4 (Bountiful) and `n11-the-promised-land` 1–4 (the landing): new this session.
- Reference shots of each are in `docs/screenshots/diorama-*.png`.

## Judgement calls the user may want to revisit
- The land of first inheritance moved from lon −93.05 to −93.42, onto the drawn west shore (decisions.md).
- In the camp, the code river now joins the mat's own painted stream. The altar is 6 m wide (waist high).
- In N9 beat 1 Nephi rejoices with his `stretch-hand` painting (the same one as beat 3). Nephi's `walk` and `listen` borrow `carry-tools` and `ponder`.
- N11 beat 4 is the Christ beat: Nephi reads to his family at dusk, with the caption from 1 Ne 19:10. Nothing of the Passion is shown.
- Ship and frame are at scale 2.2–2.5, about four figures long.

## How to change things fast
- Placement is in `content/stages/*.yaml` (lasting things) and `content/moments/lehi-nephi/n*.yaml` (beats). Run `npm run build:content` after every yaml edit, or the app shows stale data.
- Figures are 7 m before scaling; a `scenery` element's `width` is in the same units (tent 34, altar 6, beast 5–11).
- `rotation` is degrees clockwise from north. A `sea` piece's water lies to its south at 0, so outward-facing pieces take rotation = −90 − θ, where θ is the outward angle from east. A `stream` runs north–south at 0.
- Camera `heading` is the direction looked: 180 looks south, 270 west. Set `at` 30–60 m to the screen's left of the subject, which the info panel covers.
- Painted figures point the way they're drawn (Nephi's `speak` points to screen-right and his `stretch-hand` to screen-left; the brothers' `mock` points right). To aim a gesture, move the person instead.

## Gotchas
- The Browser pane draws a blank canvas (no WebGL), so check scenes with `tools/screenshots.ts` (see status.md) and review several at once with `tools/contact-sheet.ts`.
- New World lat/lon in a URL must go through `enlargeNewWorld` (`src/globe/enlarge.ts`), or the camera lands kilometres off.
- A wide view of Bountiful shows a thin sandy band between the `sea` pieces and the globe's sea; it hasn't been fixed.
