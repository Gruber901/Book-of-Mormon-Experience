# Art prompts, batch 2: Lehi's camp in the Valley of Lemuel

_Written 2026-12-17 after feedback on N3's last scene: the code-built tents and the plain ground didn't sit well with the painted family. There are 2 images: a sheet of set-pieces (tents and the altar) and one painted ground mat. Until they arrive the camp keeps its code-built tents._

They're used in N3's last scene (1 Ne 5) and again for every later scene at the camp: N4 (Ishmael's family joins), N5 (the Tree of Life is told at the tents) and N6 (the Liahona at the tent door). The verses behind them:
- Lehi "pitched his tent in a valley by the side of a river of water" (1 Ne 2:6).
- Lehi "built an altar of stones, and made an offering unto the Lord" (1 Ne 2:7).
- When the sons return, "they did offer sacrifice and burnt offerings" (1 Ne 5:9).

## How to make and deliver them
Same as batch 1 ([prompts-batch-1.md](prompts-batch-1.md)):
- Attach `docs/art/buildings.jpeg` as the reference.
- Paste the shared style block below, then the prompt.
- Save each result as a PNG with the filename shown, in `art-src/incoming/`.
- Keep the order of the pieces.

---

## Shared style block (paste before each prompt)

> Match the art style of the attached reference image exactly: painted paper-cutout board-game pieces, warm gouache texture, soft hand-drawn ink outlines, 3–4 tone shading, warm earthy desert colours, the Arabian desert around 600 BC.
>
> Layout rules:
> - Every piece has a thin, clean white paper border around its whole silhouette, like a die-cut sticker.
> - NO wooden base, and no ground or cast shadow outside the piece itself.
> - The background is one flat, solid, pure green (#00FF00) with no texture, gradient, vignette or shading.
> - Pieces are evenly spaced and do not touch or overlap.
> - No people, no animals, no text, labels, numbers or watermarks anywhere.
> - Landscape image, 16:9, high resolution.

---

## 1. The camp's set-pieces: `tents.png`

> A sheet of FOUR separate set-pieces for a nomad family's camp, in 2 rows of 2, all at the same scale, each seen from the front at a slight three-quarter angle from a little above, like the buildings in the reference:
> 1. (top left) Lehi's tent, the largest: a wide, low Bedouin-style tent of dark goat-hair cloth in brown and black stripes, held up by wooden poles and taut guy ropes with pegs, the front flap rolled up and open so the shaded inside shows, with a woven reed mat and a few clay jars by the door.
> 2. (top right) A family tent, a little smaller: the same kind of tent in undyed cream and tan wool with one terracotta stripe, front flap half open, a rolled blanket and a water skin beside it.
> 3. (bottom left) A small plain tent of light tan cloth, flap closed, with a basket and a clay jar beside it.
> 4. (bottom right) An altar of unhewn field stones, waist high, roughly square, stacked without mortar, with a small thin wisp of pale smoke rising from embers on top. Simple and reverent, no animal shown.

Its cells, for Claude: `tent-lehi`, `tent-family`, `tent-small`, `altar-of-stones`.

## 2. The camp's ground: `camp-ground.png`

> ONE painted ground mat seen from DIRECTLY ABOVE (a top-down view, like a board-game map tile), shaped like a wide rounded oval with a soft, natural, irregular edge, with the white sticker border around it. It shows the floor of a desert valley where a family is camped: packed sandy earth in warm ochre and tan, worn foot paths crossing it, scattered pebbles, a few low dry shrubs and tufts of grass near the edge, a ring of stones around a small cooking fire with ashes in the middle, and a narrow, clear blue-green stream running along the top edge, with a few reeds and a small date palm seen from above beside it. Leave the middle open and plain (packed earth) so tents and people can stand on it. No tents, no people, no animals.

---

## When they arrive
Claude cuts them (`npx tsx tools/cut-art.ts`):
- The tents and the altar stand in the scene as set-pieces.
- The ground mat lies under the camp.

If the ground mat looks wrong lying flat (for example drawn at an angle, not from above), say so. Claude will ask for a redraw rather than stretch it.
