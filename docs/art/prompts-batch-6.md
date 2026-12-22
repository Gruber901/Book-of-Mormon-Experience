# Art prompts, batch 6: N4, Ishmael's family joins

_Written 2026-12-21 for milestone 5 ([../phase-2-session.md](../phase-2-session.md)). These are for ChatGPT image generation. There are 6 images: one pose sheet for Nephi, one each for Ishmael and his wife, and three for their household. Until they arrive, the scene can be built with the existing cutouts and code-painted figures._

What the scene needs, from the verses (1 Ne 7):
- "we did gain favor in the sight of Ishmael, insomuch that we did speak unto him the words of the Lord" (7:4), and "the Lord did soften the heart of Ishmael, and also his household" (7:5).
- The household divides (7:6). Rebelling: Laman and Lemuel, "two of the daughters of Ishmael, and the two sons of Ishmael and their families". With Nephi: Sam, "Ishmael, and his wife, and his three other daughters".
- "they did bind me with cords" (7:16). Nephi prays, "O Lord, according to my faith which is in thee" (7:17), and "the bands were loosed from off my hands and feet, and I stood before my brethren" (7:18).
- "one of the daughters of Ishmael, yea, and also her mother, and one of the sons of Ishmael, did plead with my brethren" (7:19).
- "I did frankly forgive them all that they had done" (7:21).
- "they did give thanks unto the Lord their God" (7:22).

The binding itself is never drawn: we see Nephi praying while bound, then standing as the cords fall.

## The beats these are for

| Beat | What it shows | Refs | Likely key verses | New art |
|---|---|---|---|---|
| 1 | At the house of Ishmael, Nephi speaks the words of the Lord; Ishmael and his household listen | 1 Ne 7:1–5 | 7:4, 7:5 | 2, 3, 4, 5 |
| 2 | In the wilderness the company stands divided, and Nephi speaks to his brethren | 1 Ne 7:6–15 | 7:6, 7:12 | 2, 3, 4, 6 |
| 3 | Nephi, bound with cords, prays; his brethren stand apart | 1 Ne 7:16–17 | 7:17 | 1, 2, 6 |
| 4 | The cords fall and Nephi stands; a daughter, her mother and a son plead for him | 1 Ne 7:18–19 | 7:18, 7:19 | 1, 3, 4, 5 |
| 5 | Laman and Lemuel bow down, and Nephi forgives them | 1 Ne 7:20–21 | 7:21 | 1, 2, 3 |
| 6 | At the tent of Lehi, all give thanks and offer sacrifice | 1 Ne 7:22 | 7:22 | 2, 3, 4, 5 |

## How to make and deliver them
The same as batch 1 ([prompts-batch-1.md](prompts-batch-1.md)):
- Make them in order: sheet 6 uses the results of 4 and 5 as references.
- Attach the reference images listed above each prompt, so the style, faces and clothes stay the same.
- Paste the shared style block, then the prompt.
- Save each result as a PNG with the filename shown, in `art-src/incoming/`.
- Keep the order of the poses (left to right, top row first).
- On sheet 1, check that every piece of cord touches Nephi or his white border. A cord floating by itself is counted as an extra figure and stops the cutting.

---

## Shared style block (paste before each prompt)

> Match the art style of the attached reference images exactly: painted paper-cutout board-game standee figures, warm gouache texture, soft hand-drawn ink outlines, 3–4 tone shading, simple kind faces with small dot eyes and a hint of a nose, pleasant simplified proportions about 5 heads tall, earthy wool and linen clothing, ancient Israel and Arabia around 600 BC.
>
> Layout rules:
> - Every figure or piece has a thin, clean white paper border around its whole silhouette, like a die-cut sticker.
> - NO wooden base, NO ground, NO cast shadow: they float on the background.
> - The background is one flat, solid, pure green (#00FF00) with no texture, gradient, vignette or shading.
> - Arranged in the rows asked for, evenly spaced, not touching or overlapping, all at the same scale.
> - No text, labels, numbers, captions or watermarks anywhere.
> - Landscape image, 16:9, high resolution.
> - Reverent and gentle in tone; no blood, no wounds, no weapons in use.

---

## 1. Nephi, bound and loosed: `nephi-4.png`

Target: character `nephi`, poses `bound-pray`, `loosed`, `forgive`. Attach `docs/art/characters.jpeg` and `art-src/originals/nephi.png`.

> A pose sheet of ONE character, the SAME Nephi as in the attached sheet (young, large in stature and strong, beardless, short dark-brown hair, cream linen robe under a terracotta-red open tunic, brown leather sash, sandals, satchel). Three NEW poses, in ONE row of 3. He is alone in every pose, calm and unhurt:
> 1. Kneeling upright in prayer, his wrists bound together in front of him with a few turns of plain rope, and rope around his ankles, his face lifted to heaven, peaceful and full of faith. No strain and no struggle.
> 2. Standing tall and calm, arms opening a little from his sides, palms forward, his face full of quiet wonder and thanks. The ropes have come loose by themselves: one slack loop is slipping off a wrist, and the rest lies in loose coils around his feet. Every piece of rope touches him or the coils at his feet; no rope floats separately. He is not pulling or breaking the ropes.
> 3. Standing, leaning forward a little with a warm, forgiving face, both hands held out low and open, as if to raise up someone kneeling in front of him. No ropes.

## 2. Ishmael: `ishmael.png`

Target: character `ishmael`, poses `listen`, `walk`, `mourn`, `rejoice`. Attach `docs/art/characters.jpeg`.

> A pose sheet of ONE character, Ishmael: the father of a large household, an older man, broad and sturdy, with a full, rounded iron-grey beard and a kind, weathered face. He must look clearly different from the white-bearded "Father" in the reference. He wears a cream robe under a sleeveless olive-green wool coat, a sand-coloured head cloth held by a plain brown cord, a wide ochre sash and sandals. Four poses, same clothes in every pose, in 2 rows of 2:
> 1. Standing and listening closely, one hand on his heart, his face softening.
> 2. Walking on a journey, leaning on a plain wooden staff, a bundle on his back.
> 3. Standing in sorrow, head bowed, one hand to his brow, the other at his side.
> 4. Standing and giving thanks, both arms raised, his face lifted to heaven with joy.

## 3. The wife of Ishmael: `ishmaels-wife.png`

Target: a new character `ishmaels-wife` (she has no name in the text), poses `listen`, `plead`, `rejoice`. Attach `docs/art/characters.jpeg` and `art-src/originals/ishmael.png`, or your new Ishmael image if it has not been cut yet.

> A pose sheet of ONE character, the wife of Ishmael: an older woman with a gentle, strong face and grey hair showing at the edge of her head veil. She must look clearly different from the "Mother" in blue in the reference. She wears a long cream robe with an olive-green hem, a russet-brown head veil and shawl, an ochre sash and sandals. Three poses, same clothes in every pose, in ONE row of 3:
> 1. Standing and listening, hands clasped in front of her, calm and attentive.
> 2. Pleading for someone: one step forward, both hands held out, palms up, her face earnest and tender.
> 3. Giving thanks, hands lifted to shoulder height, her face raised to heaven with quiet joy.

## 4. The daughters of Ishmael: `ishmaels-daughters.png`

Target: household figures `ishmael-daughter-1` to `ishmael-daughter-5`, then daughter 1 again as character `daughter-of-ishmael`, pose `plead`. Attach `docs/art/characters.jpeg` and your new `ishmaels-wife.png`.

> A sheet of SIX figures in 2 rows of 3: FIVE DIFFERENT sisters, all grown young women, and then the first sister a second time. They share a family likeness with the woman in the attached sheet. All wear long, modest wool and linen robes with sleeves, simple head veils, woven sashes and sandals. The figures are full body and the same height:
> 1. The first sister, in a soft rose robe and cream veil, standing and listening, hands clasped, her face gently lifted.
> 2. The second sister, in a deep ochre robe and brown veil, standing with one hand on her heart, listening.
> 3. The third sister, in a pale sage-green robe and sand veil, standing with hands folded, looking up a little.
> 4. The fourth sister, in a plum-brown robe and tan veil, standing with hands clasped, listening quietly.
> 5. The fifth sister, in a dusty-teal robe and cream veil with a long dark braid showing, standing with a small bundle held in both arms.
> 6. The FIRST sister again, the same face, rose robe and cream veil, now pleading for someone: one step forward, both hands held out, palms up, brave and earnest.

## 5. The sons of Ishmael and their wives: `ishmaels-sons.png`

Target: household figures `ishmael-son-1`, `ishmael-son-2`, `ishmael-son-wife-1`, `ishmael-son-wife-2`, then son 1 again as character `son-of-ishmael`, pose `plead`. Attach `docs/art/characters.jpeg` and your new `ishmael.png`.

> A sheet of FIVE figures, 3 in the top row and 2 in the bottom row: two grown brothers, their two wives, and then the first brother a second time. The brothers share a family likeness with the man in the attached sheet. Full body, simple wool and linen, sandals:
> 1. The first brother, about 30, tall, with a short brown beard, in a cream robe under a moss-green tunic with a tan sash, standing and listening, hands clasped in front of him.
> 2. The second brother, about 25, shorter and broad, with a thin dark moustache and beard, in a sand robe under a grey-brown tunic with a rust sash, standing with one hand on his heart.
> 3. The first brother's wife, in a long wheat-coloured robe with a dark green veil, standing with hands folded, calm.
> 4. The second brother's wife, in a long brick-brown robe with a grey veil, standing with a woven basket held in both arms, calm.
> 5. The FIRST brother again, the same face and moss-green tunic, now pleading for someone: one step forward, one hand held out, palm up, the other on his heart, his face earnest.

## 6. Those who turn back: `ishmaels-household-rebel.png`

Target: household figures `ishmael-rebel-1` to `ishmael-rebel-6`. Attach `docs/art/characters.jpeg`, your new `ishmaels-daughters.png` and your new `ishmaels-sons.png`.

> A sheet of SIX figures in 2 rows of 3, the SAME people as in the two attached sheets, with the same faces and clothes. They are on a desert journey, tired and unwilling, and want to go home. They are discontented, not cruel: no fists, no weapons, no ropes, nobody touching anybody else. Full body:
> 1. The first brother (moss-green tunic), arms crossed, frowning, turned partly away.
> 2. The second brother (grey-brown tunic), pointing back the way they came with one outstretched arm, frowning.
> 3. The first brother's wife (wheat robe, dark green veil), looking back over her shoulder with longing, a bundle in her arms.
> 4. The second brother's wife (brick-brown robe, grey veil), one hand on her hip, weary and unhappy.
> 5. The fourth sister (plum-brown robe, tan veil), arms folded, looking away.
> 6. The fifth sister (dusty-teal robe, cream veil, long dark braid), one hand held out in complaint, frowning.

---

## Already painted, so not asked for
- **Nephi:** `speak`, `stand`, `pray`.
- **Laman:** `arms-crossed`, `complain`, `turn-away`, `walk`, and `humble` for bowing down (7:20).
- **Lemuel:** `hands-hips`, `murmur`, `turn-away`, `walk`, and `humble`.
- **Sam:** `listen`, `clasped`, `walk`, `rejoice`.
- **Lehi and Sariah at the tents:** Lehi's `offer` and `rejoice`, Sariah's `rejoice` and `pray`.
- **Places:** `tent-lehi`, `tent-family`, `tent-small`, `altar-of-stones` and `camp-ground`. The house of Ishmael uses the kit's `house-large`.

## When they arrive
Claude adds the six sheets to `art-src/sheets.yaml`, adds the new poses (`bound-pray`, `loosed`, `forgive`, `plead`) to `src/data/poses.ts`, and cuts them (`npx tsx tools/cut-art.ts`). `bound-pray` can serve again in N10, where Nephi is bound on the ship (1 Ne 18:11–16; there his brethren loose him, so `loosed` does not fit), and Ishmael's family in N8.
