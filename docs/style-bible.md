# Style bible

Every scene must look like it belongs to the same hand-made board game: warm, sunlit, painterly, simple forms, soft ink outlines. This document is the reference; the code reads its colors from `src/style/palette.ts`, so a color change happens there and here together.

The look comes from the user's chosen style boards in `docs/art/` (`style_board.jpeg`, `Terrain_and_biomes.jpeg`, `characters.jpeg`, `buildings.jpeg`), made from `docs/art/style-board-prompts.md`.

## Purpose first
The art serves the testimony of Jesus Christ. Light, warmth and beauty belong to the Lord's work; darkness belongs to its absence. When a choice is unclear, choose what helps the viewer notice Christ in the record.

## Depicting Christ and heavenly beings
- **Christ** is a clearly human figure in white, with **no facial detail**, radiating light. He is always the brightest thing in the scene. Use the `divine` people tint (`#fff6dc`) for His glow and the glory lighting preset. Never a realistic face, never a copy of any painting.
- **Angels** are clearly human figures in white with a **simple, kind face** like every other figure, a softer glow, bare feet and no wings (the text never gives them wings; at 3 Ne 17:24 they descend "as it were in the midst of fire"). Other heavenly messengers, such as the man in white (1 Ne 8:5), are drawn the same way. The no-face rule is for Christ alone (user decision, 2026-12-17, after seeing the painted angel for 1 Ne 3:29).
- **The Father's voice** (3 Ne 11:3–7) is shown only as light from above and the caption of the words. No figure.
- **The Spirit** is never personified.
- No Church art, logos or modern Church-edition text, and no imitation of particular artists (Friberg, Rane and others).

## Violence implied, not shown
Battles are told by banners, armies facing each other, smoke, ruins and the aftermath. No blood, no wounds, no killing blows. Deaths are shown by an empty place where a figure stood, a fallen banner or a caption with the verse. The worst events (Ammonihah's fire, Cumorah) are shown at a distance and through the people who mourn.

## Palette

### Base colors (from the style board)
| Name | Hex | Use |
|---|---|---|
| sand | `#e8d2a6` | deserts, tents, paper |
| ochre | `#d9a441` | fields, trim, brass |
| terracotta | `#c8694a` | roofs, mud brick |
| olive | `#8fa05a` | hills, olive trees |
| jungle | `#4e7f45` | forest canopy |
| slate | `#8a8f96` | stone, mountains |
| riverTeal | `#3e9a9a` | rivers, shallows |
| deepSea | `#2f5e86` | open sea |
| parchment | `#f3e9d2` | UI panels, card backs |
| woolBrown | `#7a5b45` | clothing, wood |
| warmGold | `#d8b04a` | plates, temple, highlights |
| softWhite | `#faf7f0` | cutout border, foam |
| ink | `#3b2a1e` | outlines, text |

### Terrain biomes
| Biome | Hex | Biome | Hex |
|---|---|---|---|
| desert | `#e7c272` | jungle | `#4c9a4e` |
| steppe | `#cdb46e` | highland jungle | `#3f7f5a` |
| hills | `#9db35e` | mountain | `#a9b0b8` |
| fields | `#d8bb5e` | snow | `#eef2f4` |
| forest | `#62904a` | sand (beach) | `#ead3a0` |
| valley | `#8db85a` | tundra | `#a8ae8e` |

Each terrain facet has its biome color (blended with its neighbours where biomes meet), a small per-facet brightness jitter (±4%), and the shader's colour drift, so large plains read as painted, not plastic.

### Ocean bands (by distance from the shore)
| From | Hex | |
|---|---|---|
| 0 km | `#f3f8f2` | foam (animated line) |
| 6 km | `#8fd6cc` | shallows |
| 40 km | `#3fb0b0` | coastal teal |
| 160 km | `#2c82a8` | open sea |
| 450 km | `#2f5e86` | deep |
| 900 km | `#284f75` | abyss |

Band edges are hard (toon), with a slight noise wobble so they are not perfect offsets of the coast.

### Era colors (scrubber bands)
| Era | Hex | Mood |
|---|---|---|
| Jaredites | `#8a6d9e` | neutral |
| Lehi and Nephi | `#c98b3a` | neutral |
| Jacob to Omni | `#b5a04a` | neutral |
| Zeniff and the Mosiahs | `#7f9e52` | neutral |
| Reign of the Judges | `#4f8f8a` | neutral |
| Sign and Visit of Christ | `#f2d27a` | golden |
| Era of Peace | `#e8c46a` | golden |
| Mormon and Moroni | `#a04a3a` | cool |
| The Record Comes Forth | `#d8d2c4` | neutral |

### People tints
Used for territory overlays, banners and cutout accents, never for skin.
| People | Hex | People | Hex |
|---|---|---|---|
| Israelite | `#c9a46a` | Jaredite | `#7a5a9a` |
| Nephite | `#3f6fa8` | Zoramite | `#a88a3a` |
| Lamanite | `#b5543c` | Anti-Nephi-Lehi | `#5a9a7a` |
| Mulekite | `#8a6fb0` | Gadianton | `#4a4a52` |
| Ishmaelite | `#b08a5a` | Divine | `#fff6dc` |

Lamanite and Nephite are distinguished by banner color and clothing, not by skin tone.

## Lighting
- **Key light** from the upper left of the view (warm, `#fff1d6`), **fill** from the sky (`#cfe3f0`, low). No hard shadows.
- **Toon ramp:** 3 steps for terrain and kit pieces: shadow 0.62, mid 0.84, lit 1.0 (multiplied into the base color). Steps are hard edges on kit pieces and trees. The land uses smooth normals with a hint of the facet, and the steps have soft shoulders.
- **Warm light, cool shadow** on the land: lit faces lean gold, shadows lean violet-blue. Hollows are a little darker and ridges a little lighter, and the colour drifts in soft patches at several sizes (`src/globe/materials.ts`).
- **Era moods** (`MOODS` in the palette):
  - neutral: a faint warm grade (`#fff4e0`, 8%);
  - golden, for the visit of Christ and the Era of Peace: warmer and brighter (`#ffd27a`, 32%);
  - cool, from AD 201 as the peace breaks (4 Ne 1:24–26) and through Mormon and Moroni: `#a8b8d8`, 16%, slightly desaturated.
- **Three days of darkness** (AD 34, 3 Ne 8:20–23): the whole scene goes to near black with no light sources at all, "not any light seen". It lifts when the voice is heard and the darkness disperses (3 Ne 10:9).
- **Moment presets:** day, dusk, night, storm, darkness, glory (Christ's presence: warm white from above, everything else slightly dimmed), night-light (the stones of the brother of Jared, the pillar of fire).

## Outlines and grain
- **Outlines:** soft ink lines (`#3b2a1e`, 55–70% opacity), about 1.5 px at 1080p, drawn by a post-process edge pass on depth and normals. Coastlines get their own ink line on the globe. Lines thin out with distance; nothing gets a heavy black outline.
- **Paper grain:** a fixed (not animated) paper texture over the whole frame, about 4% strength, multiplied. A faint warm vignette at the edges.
- **Quality toggle:** "High" runs the outline, grain and grade passes; "Low" turns off post-processing and lowers terrain detail. Labels, UI and the content are the same in both.

## Cutouts (characters, crowds and key objects)
- **A painted figure on a billboard** with a **thin white paper border** (`#faf7f0`, about 4% of the figure height) and a hint of card thickness at the edges.
- **Each stands on a soft ground shadow**, sized to the figure, not on a wooden base (decided 2026-12-17: code-drawn bases beside the painted art looked mixed).
- **Names show on hover or click**, not all the time; a "Show names" button shows them all.
- **Proportions:** about 5 heads tall, simple faces with dot eyes and kind expressions, 3–4 tone shading, gouache texture, distinct silhouettes.
- **Clothing:** earthy wool and linen (browns, creams, ochre, muted blues). Peoples are told apart by cut, headwear and banner color (the people tint).
- **Placeholders** until the art exists: a code-painted figure in the people tint, on the same ground shadow. They follow the same size and shadow rules, so swapping in the art changes nothing else.
- **Crowds and armies** are instanced generic cutouts in 3–4 variants per people.

## Kit pieces (architecture and props)
Chunky, simplified, slightly beveled shapes with strong silhouettes, flat-colored from the palette and toon-lit. One scale for all: a house is about 6 m across. Pieces are listed in `src/data/kit-pieces.ts`. Placeholders are built from primitives in code; replacements must be CC0 or made by us, recolored to this palette.

## Type and UI
- Panels are parchment (`#f3e9d2`) with ink text (`#3b2a1e`) and a soft shadow, like cards on a table.
- Scripture text is set in a readable serif; UI in a clean sans.
- Globe labels are canvas-drawn sprites in the browser's own serif (no font file is shipped), in ink with a parchment halo, sized by rank (regions > cities > minor places) and faded by altitude. They hide near an open stage, where the stage's own tags take over.
