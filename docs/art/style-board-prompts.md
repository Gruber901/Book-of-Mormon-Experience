# Style board prompts (image generation)

_Written 2026-12-17. Use these prompts with an image-generation tool to make the style board. Save the chosen results in `docs/art/` so later sessions can turn them into `docs/style-bible.md`._

**Inspiration:** the art of family strategy board games. It is warm and painterly, with characters detailed enough to look nice but simple enough to reproduce consistently.

The prompts describe the qualities of the look rather than naming any game or artist, so the results are our own style and not a copy. They also follow the depiction rules in [../storyboard.md](../storyboard.md):
- Christ is shown in white with no facial detail, radiating light.
- Violence is implied, not shown.

---

## Main prompt: full style board

> A professional art-direction style board for a tabletop-inspired 3D storybook game. The board is laid out as a clean presentation sheet on warm parchment, with labeled sections, swatches and small callouts.
>
> **Overall look:** a handcrafted board-game world, as if painted for a beloved family strategy game. It has warm, sunlit, painterly illustration with soft gouache texture, gentle hand-drawn ink outlines, slightly chunky and simplified forms, and a cozy, inviting, timeless mood. Ancient Near East and an imagined ancient New World, around 600 BC.
>
> **Sections on the board:**
> 1. **Terrain tiles:** a row of low-poly, faceted landscape tiles with soft painted texture. They include golden desert with dunes, olive-green hills with olive trees, lush jungle highlands, a grey-slate mountain, a winding blue river valley, a sandy seashore, and fields of grain. The edges are clean and slightly beveled like wooden game tiles.
> 2. **Ocean:** stylized water in flat bands of teal and deep blue, with simple curling white foam lines along the coasts.
> 3. **Architecture kit:** simple modular buildings in the same style: a mud-brick house with a flat roof, a stone city wall with a gate, a watchtower, a nomad tent, a stone temple on a raised platform, a timber palisade, an earthwork ridge, and a wooden sailing ship. Each is chunky and readable, with few details and a strong silhouette.
> 4. **Characters:** five painted paper-cutout standee figures, each standing on a small round wooden base, with a thin white paper border around the figure:
>    - an elderly bearded prophet in a dark wool robe and head covering, holding a staff;
>    - a young man in a simple tunic and cloak, holding a bundle of golden metal plates;
>    - a mother in a flowing robe and veil;
>    - a soldier in a padded tunic with a wooden shield and a spear held upright, not fighting;
>    - a child.
>
>    Characters have pleasant, simplified proportions (about 5 heads tall), clear silhouettes and limited shading (3–4 tones per color). Faces are simple: small dot eyes and a hint of a nose, gentle and kind expressions. Clothing has a few well-chosen folds and patterns, detailed enough to be charming but simple enough to reproduce consistently.
> 5. **A sacred figure:** one standee of a glowing figure in pure white robes with arms gently outstretched and no facial features. Soft golden light radiates from the figure onto the ground around it. Reverent and peaceful.
> 6. **Props:** golden engraved metal plates, a round brass compass-like ball with two spindles, a bow, clay jars, a scroll, a woven basket.
> 7. **A small diorama vignette:** a miniature corner of an ancient walled city at dusk. Tents and houses sit on a faceted terrain tile, with two standee figures, warm lamplight, and a gentle depth-of-field blur at the edges like a photographed tabletop model.
> 8. **Palette strip:** about 12 labeled color swatches: sand, ochre, terracotta clay, olive green, jungle green, slate grey, river teal, deep sea blue, parchment cream, wool brown, warm gold, soft white.
>
> **Rendering:** soft warm key light from the upper left, gentle ambient occlusion, a subtle paper grain over everything, and no harsh shadows. Clean and cohesive, with every element clearly in one art style.

### Negative prompt (if the tool supports one)

> photorealistic, gritty, dark fantasy, blood, gore, weapons in use, battle violence, anime, chibi, overly detailed faces, hyper-detailed armor, neon colors, modern clothing, text gibberish, logos, watermarks, cluttered composition, plastic toy look

---

## Narrower prompts (one sheet each)

### A. Character sheet

> Character turnaround sheet for a family board-game art style. Six painted paper-cutout standee characters, each on a small round wooden base with a thin white paper border, shown front and three-quarter view, on a parchment background. They are ancient Israelite family members around 600 BC: an elderly bearded father with a staff, a mother in a veil, four sons of varied ages and builds (one gentle and earnest, two older and sullen, one quiet), plus one servant. They have simplified, pleasant proportions about 5 heads tall, gouache texture, soft ink outlines, 3–4 tone shading, simple faces with dot eyes and kind expressions, earthy wool and linen clothing in browns, creams, ochre and muted blues, and distinct silhouettes. The detail is consistent enough to reproduce for 100+ characters.

### B. Terrain and world sheet

> A presentation sheet of stylized low-poly terrain for a storybook globe game: faceted landscape tiles with painterly gouache texture in a warm board-game illustration style. It covers desert, olive hills, jungle highlands, mountains, a winding river valley, coastline and sea with flat-banded water and curling foam. Above them is a small view of a stylized globe with faceted continents and soft ink coastlines. Warm sunlight, parchment background, labeled color swatches.

### C. Architecture and props kit

> A modular building-kit sheet in a warm painted board-game style: a mud-brick house, stone wall segments with a gate, a watchtower, tents, a stone temple on a platform, a wooden palisade, earthworks, a sailing ship, a covered barge, and an altar. Also props: golden engraved plates, a brass compass ball, bows, clay jars and scrolls. Chunky simplified shapes, strong silhouettes, gouache texture, soft ink outlines, all shown at the same scale on parchment with small labels.

---

## Tips

- Generate several versions of the main board and pick the one whose characters you like best. Use that image as a style reference when you generate the narrower sheets, so they match.
- The characters are where the art has to stay buildable. If the results come out too busy, add "flat colors, fewer folds, iconic" to the character text.
- Save the chosen images here (for example `docs/art/style-board-v1.png`). The style bible (`docs/style-bible.md`) should take its hex codes and character rules from them.
