# Art prompts, batch 5: back views for the dream, the Liahona and the broken bow

_Written 2026-12-20 from the milestone-4 feedback. These are for ChatGPT image generation. There are 5 images: three sheets of figures seen from behind for the Tree of Life dream, and one prop sheet each for N6 and N7. Until they arrive, the dream keeps its current front-facing figures, and the N6/N7 pop-up cards show a plain titled frame._

Why the back views: in the dream the camera looks up the path toward the tree, so people walking to the tree should show their backs, not face the viewer.
- "they did press forward through the mist of darkness, clinging to the rod of iron" (1 Ne 8:24).
- "they who had commenced in the path did lose their way, that they wandered off and were lost" (1 Ne 8:23).
- Sariah, Sam and Nephi "did come unto me and partake of the fruit also" (1 Ne 8:16).

And the two pop-up cards:
- "a round ball of curious workmanship; and it was of fine brass. And within the ball were two spindles" (1 Ne 16:10).
- "I did break my bow, which was made of fine steel" (1 Ne 16:18).

## How to make and deliver them
The same as batch 1 ([prompts-batch-1.md](prompts-batch-1.md)):
- For sheet 3, attach `docs/art/characters.jpeg` **and** `art-src/originals/sariah.png`, `sam.png` and `nephi.png`, so the clothes stay the same. For 1 and 2, attach `docs/art/characters.jpeg` and `art-src/originals/pilgrims.png`. For 4 and 5, attach `art-src/originals/objects-plates.png`.
- Paste the shared style block from [prompts-batch-4.md](prompts-batch-4.md), then the prompt.
- Save each result as a PNG with the filename shown, in `art-src/incoming/`.
- Keep the order of the poses (left to right, top row first).

---

## 1. Pilgrims on the rod, from behind: `pilgrims-back.png`

> A sheet of SIX DIFFERENT ordinary people (men and women, old and young, in simple wool and linen of many earthy colours, the same people as in the attached pilgrims sheet), ALL SEEN FROM BEHIND, walking away from the viewer, full body, the same height, in 2 rows of 3. We see the backs of their heads, hair or head veils, and the backs of their robes and mantles; no faces.
> 1. Walking away with determination, the right hand gripping a waist-high rail at their right side (draw the hand gripping, but NOT the rail).
> 2. The same pose, a different person (a woman with a head veil).
> 3. Walking away, head bowed, both hands gripping the unseen rail at their right side.
> 4. An old man walking away slowly, leaning forward, one hand gripping the unseen rail.
> 5. A young woman walking away, one hand on the unseen rail, the other holding a child's hand (the child also seen from behind).
> 6. A man walking away, both hands on the unseen rail, shoulders hunched as if pushing through wind.

## 2. Lost in the mist, from behind: `pilgrims-lost-back.png`

> A sheet of FOUR DIFFERENT ordinary people (simple wool and linen, earthy colours), ALL SEEN FROM BEHIND or from a three-quarter back view, full body, the same height, in ONE row of 4. No faces visible.
> 1. Groping forward blindly, both arms outstretched, lost.
> 2. Wandering off to one side, one hand raised to the head, confused.
> 3. Stumbling, one arm reaching out for something that is not there.
> 4. Walking away with head down, shoulders slumped.

## 3. Sariah, Sam and Nephi, from behind: `family-back.png`

> A sheet of THREE characters, the SAME Sariah, Sam and Nephi as in the attached sheets, ALL SEEN FROM BEHIND, walking away from the viewer, full body, the same scale as their sheets, in ONE row of 3. We see the backs of their heads and clothes; no faces.
> 1. Sariah (cream robe, blue head veil, blue sash and hem), walking away, one hand holding firmly to a waist-high rail at her right side (draw the hand gripping, but NOT the rail).
> 2. Sam (slim, cream robe under a muted-blue short tunic, brown sash), walking away, one hand on the unseen rail.
> 3. Nephi (large in stature, short dark-brown hair, cream linen robe under a terracotta-red open tunic, brown leather sash, satchel), walking away, one hand on the unseen rail.

## 4. The Liahona: `liahona.png`

> A prop sheet in the same style (white sticker border, flat pure green background, no shadows, no text). ONE prop, drawn large and clear in the middle of the image: a round ball of curious workmanship, of fine polished brass, about the size of a melon, resting on the ground, three-quarter view from a little above. Its surface is finely engraved with simple curling patterns. The upper half is open, like a bowl, and within it are two slender brass spindles, one pointing ahead. A very faint warm glow comes from within. No writing on it.

## 5. The broken bow: `bow-broken.png`

> A prop sheet in the same style (white sticker border, flat pure green background, no shadows, no text). ONE prop, drawn large and clear in the middle of the image: a hunting bow of fine dark steel, snapped in two near the grip, the two halves lying crossed on the ground, the loose bowstring trailing between them, three-quarter view from a little above. No arrows, no hands, no blood.

---

## When they arrive
Claude cuts them (`npx tsx tools/cut-art.ts`): the back views replace the front-facing pilgrims on the rod and in the mist, and the family's figures while they walk the path (beats 3–4 of the dream). `liahona.png` becomes `public/art/objects/liahona-default.webp` and `bow-broken.png` becomes `public/art/objects/bow-broken.webp`, the art the N6 and N7 pop-up cards already ask for.
