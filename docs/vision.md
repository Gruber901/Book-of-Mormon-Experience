# Vision: what done looks like

Drawn from every round of the user's feedback so far. A scene is done when it passes the checklist at the end; `/scene-review` runs it. Over all of it: the project is a testimony of Christ, and each scene should help people see Him in the record.

## The rules

1. **The record speaks, not us.** Everything on screen is a quotation, a reference or a plain name from the text. A step shows its chapter range ("1 Nephi 1–3") and key verses in full. *"I don't like the AI summarized paragraphs of verses."* A crowd is "The Jews", not "The people of Jerusalem". Checked by `build:content`: names must be in the text, and paraphrase is counted per scene.
2. **Figures act out the verse.** Each figure looks at and poses toward what it does: Lehi toward the pillar of fire, the mockers toward Lehi, Nephi toward his family. *"needs to be flipped so he is looking at…"* came up eight times (latest: *"n1 3/3 lehi is facing the wrong way"*, a speaker with no `faces`). Give a figure `faces: <id>` rather than `flip`; it then turns toward its target from any camera angle. A speaker others face must face back (the speaker toward the crowd); listeners who turn away or stand still need not. Checked by the build (the target exists, and a faced `speak` figure has `faces` too) and by `tests/layout.spec.ts` (it looks that way on screen).
3. **Size follows importance and sense.** What matters (the plates, Nephi, the city, the tree) reads clearly at the default view. Sizes make sense next to a person: tents people could enter, animals as big as animals, water that fills its channel bank to bank a few metres below the rim (*"so it doesn't appear as deep"*), never a thin stream at the bottom of a deep cut. Change sizes in small steps measured against a figure; the great and spacious building went up and down three times. The layout test sets minimum on-screen sizes.
4. **Nothing covers anything else.** Names don't overlap, panels and text don't cover faces, portals don't stand on figures, tents stay out of rivers, figures don't stand inside each other, set pieces don't hide each other (the gold ore behind a tent), and no one appears twice. Everything fits on the screen: a pop-up card never runs off the top. Checked by the layout test.
5. **No seams, holes or glitches, from the first frame to the last.** No ocean in blocks (*"now there are 3 choppy blocks"*, four times), river in pieces, gap where painted art meets code-drawn ground, hole in the ground or in a half-built ship, flicker, or shadows before their figures. The biggest group of feedback (~12). Checked by eye on the build-up frames in `/scene-review`.
6. **The camera serves the scene.** It sits close and low, at eye level, looking across at the people rather than down on them: *"the camera should look a little bit more eye level at the scene. Right now it's a little too high"* (N9, at tilt 48–64). On a land stage that is a `tilt` of about 68–70 (90 looks level); a higher tilt shows the dark above the horizon, since land stages have no sky. A low camera lines pieces up behind each other, so spread them sideways. Each beat lands framing all its parts (N11's seeds: tents, planters, beasts and ore in one view). A big stage is first seen whole while it builds, then the camera moves in. It never loses the moving figure, and journeys follow the path so they feel like travel.
7. **Painted and alive, never flat.** No two-tone ground, flat islands or flat horizons; mist is *"actually misty, like a cloud"*, never see-through rectangles. Painted set pieces turn partway to the camera and are never seen edge-on (*"spin to follow the camera view a little bit more"*). Painted art and code-drawn pieces blend, and match the user's inspiration art.
8. **Each part gets the time it deserves.** Pieces appear one at a time, but quickly. Small events get *"a little art pop-up"* card, not a full scene. Anything not in the current scene stays hidden. Teachings are easy to find but don't slow the story. Christ's coming is the high point. A slowdown meant for one scene stays in that scene: *"he should still move at the regular speed outside of that scene"* (Lehi in N1, after Tree of Life pacing leaked).
9. **Panels and maps hug their content.** A drag handle is only as tall as the box it resizes and dark enough to see, never floating at the bottom. The mini map shows the general area of the story, zoomed so the path detail reads, not the whole world; in the New World it shows only the New World. *"It just needs to show the general area."*

## Checklist for a scene

- [ ] `npm run build:content` passes, and no new paraphrase was added (rule 1).
- [ ] Every figure that acts toward someone has `faces`, including a speaker others face (rule 2).
- [ ] Panel handles fit their boxes, and the mini map is zoomed to the story's area (rule 9).
- [ ] `npx playwright test tests/layout.spec.ts` passes (rules 2, 3, 4, 6).
- [ ] A `/scene-review` sheet of the build-up shows no seams, holes, flicker or flat pieces at any frame (rules 5, 7).
- [ ] The camera starts wide on a big stage, then moves in close to the people, at eye level: `tilt` about 68–70 on land, no dark strip above the horizon (rule 6).
- [ ] The scene's length fits its weight: is it a scene or a card (rule 8)?

## Feedback ledger

`/vision-update` adds a row per run: the time of the newest message it read, what the feedback was about, and its rules (a new rule in bold).

| Up to (UTC) | Round | Rules |
|---|---|---|
| 2026-12-21T00:00Z | The vision drawn from all 26 earlier sessions | 1–8 |
| 2026-12-21T00:48:19.480Z | Tree of Life river: fill the gorge wall to wall, not so deep | 3 |
| 2026-12-21 | N9 cameras too high: *"move the camera a little bit lower, down to eye level"* | 6 |
| 2026-12-21T02:10:22.167Z | Resize handle size and shade, Lehi too slow in N1, mini map zoom, Lehi facing in N1 3/3; pop-up cards off screen, N11 framing and figure size, ore behind a tent, tents edge-on | 2, 3, 4, 6, 7, 8, **9** |
