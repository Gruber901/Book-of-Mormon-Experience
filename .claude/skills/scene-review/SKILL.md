---
name: scene-review
description: Review a built scene against docs/vision.md before the user sees it, fixing what fails and shooting again until it is clean. Use after building or changing a scene, a beat or a dream world, before handing it to the user.
---

Done means a scene passes every line of the checklist in `docs/vision.md`. The user should only see work that passes.

1. **Checks that run themselves.** With `npm run dev` running:
   - `npm run build:content 2>&1 | tail -5`: names come from the text and every `faces` target exists (rules 1–2).
   - `npx playwright test tests/layout.spec.ts --reporter=line 2>&1 | grep -E '^\s+\+|passed|failed'`: on every beat, figures are in frame, big enough, facing their target, and not covered by panels, names, portals or each other; set pieces don't hide each other and the pop-up card fits on screen (rules 2–4, 6).
   Fix every failure before going on.
2. **Shoot the build-up.** For each changed beat (`step=<id>&beat=<n>` or `portal=<id>&beat=<n>`):
   `SHOT_DIR=<scratch>/review SHOT_TIMES=700,1500,3000,6000 SHOT_QUERY='<query>' npx tsx tools/screenshots.ts http://localhost:5173 <step>-<beat>`
   Then make one sheet: `npx tsx tools/contact-sheet.ts <scratch>/review/sheet.png <scratch>/review`.
3. **Look at the sheet against the checklist**, one rule at a time, and the frames in between as well as the last one:
   - Seams, holes, blocks, flicker, shadows before their figures, gaps where painted art meets code-drawn ground (rule 5).
   - Flat ground, flat horizons, see-through rectangles of mist, sketchy pieces next to painted ones, set pieces seen edge-on (rule 7).
   - Who does what in the verse: does each figure's pose and facing show it (rule 2)? Does what matters read at a glance, at sizes that make sense next to a person, with water filling its channel bank to bank near the rim (rule 3)?
   - Is the camera close and low enough to see faces, does each beat land with all its parts in view, and does it keep the moving figure (rule 6)?
   Zoom into a full-size frame only where the sheet leaves a doubt.
4. **Fix, then go back to 1**, until a pass finds nothing. Change sizes and positions in small steps measured against a figure.
5. **Hand over** the final sheet with one line per beat on what was checked, and name anything you could not fix.
