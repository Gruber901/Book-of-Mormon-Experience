# Art prompts, batch 1: N3, the plates of brass

_Written 2026-12-17 for Phase 2 ([../phase-2-session.md](../phase-2-session.md)). These are for Nano Banana. There are 12 images: 9 character pose sheets, 2 object sheets and 1 set-piece. Claude builds N3 with code-painted figures until they arrive, so there's no rush._

## How to make and deliver them

1. **Attach `docs/art/characters.jpeg` as a reference image** with every prompt below. Each prompt asks Nano Banana to match its style. For the object and cave prompts, attach `docs/art/buildings.jpeg` as well.
2. Paste the **shared style block** first, then the prompt for one image.
3. If a result is close but off (a face too detailed, a pose missing, the background not flat), ask Nano Banana to fix just that in the same chat. That keeps the character consistent.
4. Save each result as a **PNG** with the filename shown (for example `nephi.png`), and drop it in **`art-src/incoming/`** in the repo. Claude does the rest: cutting out, splitting the poses, sizing.
5. **Keep the pose order** given in each prompt (left to right, top row then bottom row). Claude cuts the sheet by that order. If one pose comes out wrong but the rest are good, just tell Claude which one.

### Why the backgrounds are green and there are no wooden bases
- **Flat green background:** Claude removes it to cut the figures out. The white sticker border around each figure keeps the green from bleeding into the art.
- **No wooden base:** the game adds the base and the shadow itself, so every figure stands on the same base.
- **No glow on the angel:** the game adds the light, so it can shine on the ground around the figure.

---

## Shared style block (paste before every prompt)

> Match the art style of the attached reference image exactly: painted paper-cutout board-game standee figures, warm gouache texture, soft hand-drawn ink outlines, 3–4 tone shading, simple kind faces with small dot eyes and a hint of a nose, pleasant simplified proportions about 5 heads tall, earthy wool and linen clothing, ancient Israel around 600 BC.
>
> Layout rules:
> - Every figure has a thin, clean white paper border around its whole silhouette, like a die-cut sticker.
> - NO wooden base, NO ground, NO cast shadow under the figures: they float on the background.
> - The background is one flat, solid, pure green (#00FF00) with no texture, gradient, vignette or shading.
> - Figures are full body, arranged in 2 rows of 3, evenly spaced, not touching or overlapping, all drawn at the same scale (the standing figures the same height).
> - No text, labels, numbers, captions or watermarks anywhere.
> - Landscape image, 16:9, high resolution.
> - Reverent and gentle in tone; no blood, no wounds, no weapons in use.

---

## 1. Nephi: `nephi.png`

> A pose sheet of ONE character, Nephi: a young man about 18, large in stature and strong, beardless, short dark-brown hair, gentle earnest face. He wears a cream linen robe under a terracotta-red open tunic, a brown leather sash, sandals, and a small leather satchel on a strap across his body (as in the "Son (earnest / gentle)" figure of the reference). Six poses, same clothes in every pose:
> 1. Standing calmly, hands relaxed at his sides, three-quarter view.
> 2. Speaking with conviction, one hand raised and pointing forward, the other on his heart.
> 3. Walking cautiously at night, slightly crouched, a dark brown cloak pulled around him, looking ahead.
> 4. Standing with head bowed and shoulders drawn in, hesitant and troubled, holding a long sword still in its sheath, pointed down at his side, with a gold hilt.
> 5. Kneeling in prayer, hands clasped, face lifted upward.
> 6. Walking forward carrying a heavy stack of rectangular brass plates in both arms against his chest. The plates are warm brass, bound with three rings along one edge, with fine engraved lines.

## 2. Nephi in Laban's garments: `nephi-garments.png`

> A pose sheet of ONE character: the same young man Nephi as in the reference (young, beardless, short dark-brown hair, gentle face), now wearing borrowed rich clothing: a long deep wine-red robe with a darker plum mantle, a gold-embroidered sash, and a simple bronze breastplate over his chest. A sheathed sword with a gold hilt hangs at his waist. Three poses only, in ONE row of 3:
> 1. Walking with confident strides, one hand gesturing forward as if giving a command.
> 2. Standing, beckoning another person to follow him with one hand.
> 3. Walking, carrying a heavy stack of rectangular brass plates in both arms. The plates are warm brass, bound with three rings along one edge, with fine engraved lines.

## 3. Laman: `laman.png`

> A pose sheet of ONE character, Laman: the eldest son, a man about 25, stocky and strong, short dark beard, dark-brown hair, sullen expression. He wears a cream robe under a dark brown short tunic, a dark leather sash, sandals (as in the "Son (eldest / sullen)" figure of the reference). Six poses:
> 1. Standing with arms crossed, sullen.
> 2. Standing at a doorway asking, one hand held out, palm up, slightly hopeful.
> 3. Running away in fear, looking back over his shoulder.
> 4. Crouching low, hiding, looking out warily.
> 5. Stepping back in astonishment, both hands raised, eyes wide, looking up at something bright above him.
> 6. Complaining, arms spread wide in frustration, frowning.

## 4. Lemuel: `lemuel.png`

> A pose sheet of ONE character, Lemuel: the second son, a lean man about 23, beardless, dark-brown hair, sullen expression. He wears a cream robe under an ochre-orange short tunic, a brown sash, sandals (as in the "Son (second / sullen)" figure of the reference). Six poses:
> 1. Standing with hands on hips, sullen.
> 2. Walking, a bundle tied over his shoulder.
> 3. Running away in fear, looking back over his shoulder.
> 4. Crouching low, hiding, looking out warily.
> 5. Stepping back in astonishment, both hands raised, eyes wide, looking up at something bright above him.
> 6. Murmuring, arms folded, turned half away, scowling.

## 5. Sam: `sam.png`

> A pose sheet of ONE character, Sam: the third son, about 20, slim, beardless, dark-brown hair, quiet gentle face. He wears a cream robe under a muted-blue short tunic, a brown sash, sandals (as in the "Son (quiet / younger)" figure of the reference, but a young adult). Six poses:
> 1. Standing quietly, hands clasped in front.
> 2. Walking, a bundle tied over his shoulder.
> 3. Running away in fear, looking back over his shoulder.
> 4. Crouching low, hiding, looking out warily.
> 5. Kneeling, looking up in wonder at something bright above him.
> 6. Standing, listening attentively, one hand on his chin.

## 6. Laban: `laban.png`

> A pose sheet of ONE character, Laban: a rich, powerful man of Jerusalem, about 50, full dark beard, stern proud face. He wears a long wine-red robe with a dark plum mantle and a gold-embroidered sash, rich sandals, and a sheathed sword with a gold hilt at his waist. Four poses, in 2 rows of 2:
> 1. Seated on a carved wooden chair, leaning back, proud and stern.
> 2. Standing, angry, one arm thrust out pointing away ("Get out!").
> 3. Standing, greedy, gazing down at something in his hands (empty hands, palms up, as if holding treasure).
> 4. Lying asleep on the ground on his side, collapsed from too much wine, peaceful and still, an empty clay wine cup beside his hand. Drawn horizontally, the same scale as the others. Not injured.

## 7. Zoram: `zoram.png`

> A pose sheet of ONE character, Zoram: the servant of Laban, a man about 25, warm brown skin, short dark beard, a tan cloth headband, a plain cream linen tunic with a brown sash, sandals (similar to the "Servant" figure of the reference). A ring of large iron keys hangs from his sash in every pose. Six poses:
> 1. Standing, holding up the ring of keys in one hand.
> 2. Walking, following someone, slightly bowed and respectful.
> 3. Unlocking, leaning forward with a key held out.
> 4. Trembling, about to run, half turned away, frightened.
> 5. Standing with one hand raised, making a solemn oath, calm and resolved.
> 6. Walking, carrying a wrapped bundle on his shoulder.

## 8. Lehi: `lehi.png`

> A pose sheet of ONE character, Lehi: an elderly prophet, about 60, white hair and a long white beard, kind wise face. He wears a cream robe under a long brown wool mantle, a brown sash, sandals, and holds a wooden staff where the pose allows (as in the "Father" figure of the reference). Six poses:
> 1. Standing with his staff.
> 2. Seated on a low stool, reading a stack of brass plates open on his lap, absorbed and joyful. The plates are warm brass, bound with three rings along one edge, with fine engraved lines.
> 3. Arms open wide in welcome and joy, staff leaning against him.
> 4. Kneeling in prayer, hands raised, face lifted.
> 5. Speaking, one hand raised as he teaches, staff in the other.
> 6. Standing, looking far off into the distance, hand shading his eyes.

## 9. Sariah: `sariah.png`

> A pose sheet of ONE character, Sariah: Lehi's wife, about 55, gentle kind face, wearing a cream robe with a blue head veil and a blue sash and hem, sandals (as in the "Mother" figure of the reference). Six poses:
> 1. Standing, hands clasped in front.
> 2. Worried and mourning, one hand at her cheek, head tilted down.
> 3. Rejoicing, arms open wide, smiling.
> 4. Speaking with conviction, one hand on her heart.
> 5. Kneeling in prayer, hands clasped.
> 6. Walking, carrying a clay water jar on her hip.

## 10. The angel of the Lord: `angel.png`

> A pose sheet of ONE figure: an angel of the Lord, a clearly human figure in pure white robes, drawn with NO facial features at all (the face is a smooth soft white oval, no eyes, nose or mouth), simple short hair, bare feet, no wings, no halo. Pure white and very pale cream only, with soft ink outlines. Gentle and reverent. Do NOT draw any glow or light rays (they are added later). Three poses only, in ONE row of 3:
> 1. Standing, one hand raised, speaking with authority.
> 2. Standing, one arm stretched out, pointing toward a city.
> 3. Standing calmly, arms gently at his sides.

## 11. Objects: `objects-plates.png`

> A prop sheet in the style of the attached references, with the same white sticker border, flat pure green (#00FF00) background, no shadows, no text. Six props, in 2 rows of 3, each drawn large and clear:
> 1. The plates of brass, closed: a thick stack of about 20 rectangular metal leaves in warm brass (NOT gold, NOT round), bound with three rings along the left edge, the top leaf covered in fine engraved lines of ancient script, three-quarter view from above.
> 2. The same plates lying open on their rings, leaves fanned, engraved lines visible.
> 3. The same closed plates resting inside an open wooden chest with iron fittings.
> 4. A long sword in a dark leather sheath, with a hilt of pure gold, exceedingly fine workmanship. Sheathed only, lying diagonally.
> 5. A pile of treasure: gold and silver bowls, a small open chest of coins and jewels, a silver jug.
> 6. A large iron ring of heavy keys.

## 12. The cave: `cave.png`

> A single set-piece in the style of the attached references (painted gouache, soft ink outlines, warm light), on a flat pure green (#00FF00) background, with a thin white sticker border, no ground beyond the rock itself, no shadows, no text: a large rocky outcrop of tan and grey desert sandstone with an arched cave mouth in its front (the cavity of a rock), the opening dark and deep enough for four men to hide inside. A few dry desert shrubs at its foot. Front three-quarter view. Landscape image, 16:9.
