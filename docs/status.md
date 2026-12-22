# Status and next steps

_Last updated 2026-12-21. Read this first when starting a session, and update it when you finish. Keep it to the current state and next steps; finished work goes to [history.md](history.md)._

## Where things stand
Phase 2, the 1 Nephi release. The full brief is [phase-2-session.md](phase-2-session.md); its decisions are in [decisions.md](decisions.md) under "Phase 2 planning".

- Milestones 1 (engine) and 2 (N3 rebuild, approved) are done.
- **Milestone 3 (N1, N2, N5, N9, N11) is built and reviewed; the user's fix list is in [milestone-3-feedback.md](milestone-3-feedback.md)**. All of it is done: the 11 scene fixes, cloudy vision portals, journey transitions along the trail, and scripture-first text (the panel prints each beat's key verses and the step's chapters; paraphrase gone from those five steps). Waiting on the user's approval.
- The painted land (trails, slopes, colour) is still awaiting the user's look.
- **Scenes now appear one by one** (setting, then objects, then figures, 0.25 s apart), and N9's ship frame and ship build plank by plank.
- **The second milestone-3 review (12 items) is fixed** (section 2 of [milestone-3-feedback.md](milestone-3-feedback.md)), including the rule that a big stage is first seen whole while it builds. Committed; waiting on the user's look.
- **The vision is written down and checked (uncommitted, 2026-12-20):** [vision.md](vision.md) holds eight rules drawn from all earlier feedback, a per-scene checklist and a feedback ledger. The content build checks names against the text and counts paraphrase; `tests/layout.spec.ts` checks every beat's figures for frame, size, overlap and facing (not all pass: see "Known gaps"); figures take `faces: <id>` (N1, N2, N5, N11 converted); `/scene-review` shoots build-ups (`SHOT_TIMES`) and reviews them before the user sees a scene; `/vision-update` (also run by `/handoff`) reads new feedback with `tools/feedback.ts` and folds it into the vision.
- **Public site:** https://book-of-mormon-explorer.alexgruber496.workers.dev (Cloudflare Workers). It rebuilds on every push to main and is unlisted (noindex).

- **Jerusalem's small houses are bigger (committed, 2026-12-21):** 13 single houses at `scale: 2` with taller doors (about 24 m against 28 m figures) replace the four tight blocks and four singles; one olive moved off the mockers. All 18 layout tests of N1–N4 pass before and after. Contact sheet `docs/screenshots/jerusalem-houses-sheet.png`. The user chose to leave Laban's and Ishmael's `house-large` doors (about 9–12 m) and bulk as they are, though they now look small beside them.

## Next
Milestone 3 is approved; milestones 4 and 4b are done for now (2026-12-20).

1. **Scripture-first N3 is done (committed, 2026-12-21).** Every beat has its agreed `keyVerses` and a one-quote caption, figures face who they speak to, and the altar in the valley moved so tent 3 no longer hides it on beat 5. Beat 2 now shows only the brothers and the angel at the cave: Laban, the gold and silver (with their card) and the plates were out of frame and are removed (the user's choice). Its title still says "The treasure rejected, and the angel".
2. **N4, Ishmael's family joins (1 Ne 7), is built with its batch 6 art (committed, 2026-12-21).** Six beats: the house of Ishmael, the company divided, Nephi bound and praying, the bands loosed, "I did frankly forgive them", and the thanks at Lehi's tent. All six pass the layout check. Waiting on the user's look: contact sheet `docs/screenshots/m5-n4-sheet.png`.
3. **Milestone 5, one scene per session: next N10.** N8 (Nahom) is skipped for now (user, 2026-12-21: not that important). N4's cameras stay at tilt 60–62 by the user's choice. Each session first writes that scene's art prompts (`docs/art/prompts-batch-7.md` onward), builds with existing cutouts, and swaps in the art once the user uploads it.

Done for now:
- **Milestone 4, the Tree of Life dream, is built with its art and committed (9406bbe, 2026-12-20). The user's 12 feedback items are built (uncommitted, 2026-12-20): eye-level cameras, a detailed gulf from behind the tree, a textured field with hills, sky and cloud mist. Waiting on the user's look.** A second round of feedback is also built (uncommitted, 2026-12-20): resizable and collapsible side panel and timeline, "The Wilderness" (was "The Wilderness Road"), N1–N3 scene fixes, N5's vision frames only in their own beat, and in the dream a cracked waste with drifting gloom, a 3 s walk to the tree, the river and gorge moved east with the family west of it, an even mist with cloudy edges, and a 1.5× building. N6 and N7 have no scene: a painted card with one verse rises over the place, then fades (`popup` on a moment). Batch 5 art ([prompts-batch-5.md](art/prompts-batch-5.md)) is cut (2026-12-20): the Liahona and broken bow cards, back-view pilgrims (`pilgrim-rod-1..6`, `pilgrim-lost-1..4`) and the family's `hold-rod` poses; not yet looked at in the running dream. The notes for that session are in [milestone-4-handoff.md](milestone-4-handoff.md). `?portal=tree-of-life&beat=n` opens a scene directly; contact sheet `docs/screenshots/m4-dream-sheet.png`.
- **Milestone 4b, the mini map, is built (2026-12-20):** bottom right above the timeline, a gold dot and name for the step's place ("— in vision" inside a dream), a "Hide map" button, a corner handle to resize it, and a click that flies out to the region (leaving a vision first). After the user's first look it is regional, not whole-world: the lands of the east, or the New World alone once the story is there, with the journey trails drawn as they grow. Pictures: `public/world/minimap-old.png` and `minimap-new.png` from `npm run build:world` (bounds in `src/ui/miniMaps.ts`). Test: "mini map" in `tests/layout.spec.ts`; contact sheet `docs/screenshots/m4b-minimap-sheet.png`. Waiting on the user's look.

Later: milestone 6 (Nephi's vision), 7 (lighting, motion and tags), 8 (Lehi's family tree and "Follow the Plates").

**Art:** the user generates the main cast and key objects with ChatGPT from prompt files (`docs/art/prompts-batch-<n>.md`) and drops them in `art-src/incoming/`.

**Before building the coda:** ask the user for a public-domain Joseph Smith history.

## Known gaps and rough edges
- **Dream symbols are clickable again (2026-12-20):** the tree's wide glow and the mist puffs' faded corners were catching every click, so the river, rod and building only ever showed the tree's card. The glow ignores the pointer and a puff counts only in its middle.
- **The dream** paints the tree, building, spring and pilgrims (batch 4); the river, rod, path and mist stay code shapes. Play inside it dwells N5's 5 s a scene.
- **Night** dioramas light their windows, but there is no darker sky or moonlight yet (milestone 7). Stage tag declutter is in milestone 7 too.
- **Looks:** characters without an authored look get one from group and roles. Author looks as each diorama is built.
- **Poses:** Nephi has no own `walk` or `listen` painting (they borrow `carry-tools` and `ponder`).
- **Key verses** exist for 16 of the 49 teachings; the rest skip level 2 of their cards.
- **Paraphrase left:** every hotspot's `text`, teaching summaries and the card steps still paraphrase. Fix each scene's when it is next touched.
- **Layout check:** until 2026-12-21 it could measure a stage before its pieces appeared, and so pass an empty scene. It now waits, and takes about 25 minutes one at a time, or 2.5 minutes with `--fully-parallel --workers=4`. Last full run (2026-12-21): 39 pass, and only N5 beat 4 fails (`tent-3` and `altar-of-stones` hide each other). Pieces the camera cannot see no longer count as hiding each other.
- **N9's cameras are at eye level (uncommitted, 2026-12-21):** tilt 68–69 on all four beats, tents and trees spread out, beat 2 looking west along the shore; all four pass the layout check. Contact sheet `docs/screenshots/n9-eye-level-sheet.png`. Waiting on the user's look. While a stage loads, the ground flashes plain green or tan for a few seconds; not looked into.
- **Captions:** a long one (N3 beat 3, all of N4) overlaps the side panel's collapse button.
- **Terrain:** the New World silhouette is a little "two-blob", the east-jungle edge is nearly straight and the Nephi highlands read dark. The sea's shallow band has a rectangular edge near the Gulf of Aqaba, the three trails from Jerusalem to the valley run side by side, and Bountiful shows a thin sandy band by the sea in wide views.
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
