# Status and next steps

_Last updated 2026-12-21. Read this first when starting a session, and update it when you finish. Keep it to the current state and next steps; finished work goes to [history.md](history.md)._

## Where things stand
Phase 2, the 1 Nephi release. The full brief is [phase-2-session.md](phase-2-session.md); its decisions are in [decisions.md](decisions.md) under "Phase 2 planning".

- Milestones 1 (engine) and 2 (N3 rebuild, approved) are done.
- Milestone 3 (N1, N2, N5, N9, N11) is built and approved, and both rounds of feedback are fixed ([milestone-3-feedback.md](milestone-3-feedback.md)).
- **What done looks like:** [vision.md](vision.md) holds the rules, a per-scene checklist and a feedback ledger. `/scene-review` checks a scene before the user sees it, and `/vision-update` (also run by `/handoff`) folds in new feedback.
- **Engineering skills:** set up on 2026-12-21 (issues in GitHub Issues; config in `docs/agents/`).
- **Public site:** https://book-of-mormon-explorer.alexgruber496.workers.dev (Cloudflare Workers). It rebuilds on every push to main and is listed: search engines may index it (since 2026-12-22).

## Next
**Milestone 5's scenes are built: next is milestone 6 (Nephi's vision), once the user says to start.** N3 (scripture-first), N4 and N10 have their final art; N11 was built in milestone 3. N8 (Nahom) is skipped for now (user, 2026-12-21: not that important). N4's cameras stay at tilt 60–62 by the user's choice. New art prompts go in `docs/art/prompts-batch-8.md` onward; build with existing cutouts and swap in the art once the user uploads it.

Waiting on the user's look:
- The painted land (trails, slopes, colour).
- The second round of milestone 3 fixes.
- Milestone 4, the Tree of Life dream, after two rounds of feedback: `docs/screenshots/m4-dream-sheet.png`. `?portal=tree-of-life&beat=n` opens a scene directly. The batch 5 art (Liahona and broken bow cards, back-view pilgrims, `hold-rod` poses) has not been looked at in the running dream.
- Milestone 4b, the mini map: `docs/screenshots/m4b-minimap-sheet.png`.
- N4, Ishmael's family joins (1 Ne 7): `docs/screenshots/m5-n4-sheet.png`.
- N9's eye-level cameras: `docs/screenshots/n9-eye-level-sheet.png`.
- N10, the crossing: `docs/screenshots/m5-n10-sheet.png`. All batch 7 art is in. Nephi's wife is painted as Ishmael's third daughter, and the two small children are kept; the user has not commented on either choice.

Later: milestone 7 (lighting, motion and tags), 8 (Lehi's family tree and "Follow the Plates").

**Art:** the user generates the main cast and key objects with ChatGPT from prompt files (`docs/art/prompts-batch-<n>.md`) and drops them in `art-src/incoming/`.

**Before building the coda:** ask the user for a public-domain Joseph Smith history.

## Known gaps and rough edges
- **The dream** paints the tree, building, spring and pilgrims (batch 4); the river, rod, path and mist stay code shapes. Play inside it dwells N5's 5 s a scene.
- **Night** dioramas light their windows, but there is no darker sky or moonlight yet (milestone 7). Stage tag declutter is in milestone 7 too.
- **Looks:** characters without an authored look get one from group and roles. Author looks as each diorama is built.
- **Poses:** Nephi has no own `walk` or `listen` painting (they borrow `carry-tools` and `ponder`).
- **Key verses** exist for 16 of the 49 teachings; the rest skip level 2 of their cards.
- **Paraphrase left:** every hotspot's `text`, teaching summaries and the card steps still paraphrase. Fix each scene's when it is next touched.
- **Layout check:** until 2026-12-21 it could measure a stage before its pieces appeared, and so pass an empty scene. It now waits, so one at a time it takes about 25 minutes; `npm run test:layout` runs four at a time in about 2.5. Last full run (2026-12-21): only N5 beat 4 fails (`tent-3` and `altar-of-stones` hide each other). Pieces the camera cannot see no longer count as hiding each other.
- **Loading:** while a stage loads, the ground flashes plain green or tan for a few seconds; not looked into.
- **Jerusalem:** Laban's and Ishmael's `house-large` doors now look small beside the bigger houses; left that way by the user's choice.
- **Captions:** a long one (N3 beat 3, all of N4) overlaps the side panel's collapse button. In N10 the caption also overlaps the panel itself in windows narrower than about 1440 px (by up to 72 px at 1280); from 1536 px it clears both.
- **Terrain:** the New World silhouette is a little "two-blob", the east-jungle edge is nearly straight and the Nephi highlands read dark. The sea's shallow band has a rectangular edge near the Gulf of Aqaba, the three trails from Jerusalem to the valley run side by side, and Bountiful shows a thin sandy band by the sea in wide views.
- **Mini map in N10:** the open Pacific is on neither of its maps, so it shows the New World with the dot where the voyage ends (Land of First Inheritance), not on the ship.
- **Performance** was measured only in the desktop preview pane (30 fps cap, about 28 draw calls and 445k triangles at region zoom).
- **The coda (X1–X3)** is placeholder cards. The morph works (`?morph=1`, or `M` in dev) but the coda's steps don't drive it.

## Working notes
- Ad-hoc screenshots (dev server running; `beat` is 1-based): `SHOT_DIR=<dir> SHOT_QUERY='step=<id>&beat=<n>' npx tsx tools/screenshots.ts http://localhost:5173 <name>`; add `SHOT_TIMES=700,1500,3000,6000` for a build-up.
- Element ids must be unique across a stage's elements and its moments'.

## Documents
- [../CLAUDE.md](../CLAUDE.md): purpose, commands and conventions.
- [architecture.md](architecture.md): module map, data flow, how to extend the engine.
- [authoring.md](authoring.md): how to add content.
- [decisions.md](decisions.md): notable decisions and their reasons.
- [storyboard.md](storyboard.md): story layout and timeline rules; wins over the plan.
- [geography.md](geography.md): the New World's constraints, map and coordinates.
- [style-bible.md](style-bible.md): the visual rules and depiction.
- [plan.md](plan.md): the approved technical plan.
- [history.md](history.md): what has been built.
- [archive/](archive/): finished briefs and old handoffs.
- [screenshots/](screenshots/): reference images (`npm run screenshots`).
