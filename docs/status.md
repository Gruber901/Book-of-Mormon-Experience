# Status and next steps

_Last updated 2026-12-19. Read this first when starting a session, and update it when you finish. Keep it to the current state and next steps; finished work goes to [history.md](history.md)._

## Where things stand
Phase 2, the 1 Nephi release. The full brief is [phase-2-session.md](phase-2-session.md); its decisions are in [decisions.md](decisions.md) under "Phase 2 planning".

- Milestones 1 (engine) and 2 (N3 rebuild, approved) are done.
- **Milestone 3 (N1, N2, N5, N9, N11) is built and reviewed; the user's fix list is in [milestone-3-feedback.md](milestone-3-feedback.md)**. All of it is done: the 11 scene fixes, cloudy vision portals, journey transitions along the trail, and scripture-first text (the panel prints each beat's key verses and the step's chapters; paraphrase gone from those five steps). Waiting on the user's approval.
- The painted land (trails, slopes, colour) is still awaiting the user's look.
- **Scenes now appear one by one** (setting, then objects, then figures, 0.25 s apart), and N9's ship frame and ship build plank by plank.
- **The second milestone-3 review (12 items) is fixed** (section 2 of [milestone-3-feedback.md](milestone-3-feedback.md)), including the rule that a big stage is first seen whole while it builds. Not committed yet; waiting on the user's look.
- **Public site:** https://book-of-mormon-explorer.alexgruber496.workers.dev (Cloudflare Workers). It rebuilds on every push to main and is unlisted (noindex).

## Next
1. The user tests milestone 3 on the second laptop and approves it.
2. Milestone 4: the Tree of Life portal. **The engine is built (2026-12-19) on a placeholder island; not committed, waiting on the user's look.** Click N5's cloud (or Next on N5's first scene) to pass through a white veil into the dream's seven scenes; its symbols glow on hover and open cards in the record's words; Next past the last scene (or "Leave the dream") returns to N5's second scene. `?portal=tree-of-life&beat=n` opens it directly. Nephi's cloud shows a "later release" card. Laid out (2026-12-20) after the user's reference: path up to the tree, the gulf and river down the right side, the building in the air across it. Contact sheet: `docs/screenshots/m4-dream-sheet.png`. **Batch 4 art is cut (2026-12-20)** into `public/art/` (scenery `dream-tree`, `dream-building`, `dream-spring`, `pilgrim-rod|lost|fruit|ashamed-N`; man-in-white `stand|lead|beckon`; new poses `walk-dark`, `partake`, `lost`, `hold-rod`, `turn-away`, `look-back`). **Wired in (2026-12-20):** the tree, building and spring are the paintings (billboarded, `Painted` in `src/portal/DreamWorld.tsx`); the family, Laman and Lemuel and Lehi use the new poses; the crowds are painted pilgrims (`art: pilgrim-rod|lost|fruit|ashamed`). Sheet refreshed. **Next:** the user's look, then commit milestone 4.
3. Milestone 5: N4, N6, N7, N8, N10.
4. Milestone 6: Nephi's vision.
5. Milestone 7: lighting, motion and tags.
6. Milestone 8: Lehi's family tree and "Follow the Plates".

**Art:** the user generates the main cast and key objects with ChatGPT from prompt files (`docs/art/prompts-batch-<n>.md`) and drops them in `art-src/incoming/`.

**Before building the coda:** ask the user for a public-domain Joseph Smith history.

## Known gaps and rough edges
- **The dream** paints the tree, building, spring and pilgrims (batch 4); the river, rod, path and mist stay code shapes. Play inside it dwells N5's 5 s a scene.
- **Man in white art** is in `art-src/incoming/Luminous trio with gentle faces.png`, not cut yet (only the third pose has a beard). Faces are fine for him and angels; only Christ has none.
- **Night** dioramas light their windows, but there is no darker sky or moonlight yet (milestone 7). Stage tag declutter is in milestone 7 too.
- **Looks:** characters without an authored look get one from group and roles. Author looks as each diorama is built.
- **Poses:** Nephi has no own `walk` or `listen` painting (they borrow `carry-tools` and `ponder`).
- **Key verses** exist for 16 of the 49 teachings; the rest skip level 2 of their cards.
- **Paraphrase left:** N3's beats and summary, every hotspot's `text`, teaching summaries and the card steps still paraphrase. Give N3's beats `keyVerses` next, the same way as N1–N11.
- **Terrain:** the New World silhouette is a little "two-blob", the east-jungle edge is nearly straight and the Nephi highlands read dark. The sea's shallow band has a rectangular edge near the Gulf of Aqaba, the three trails from Jerusalem to the valley run side by side, and Bountiful shows a thin sandy band by the sea in wide views.
- **Performance** was measured only in the desktop preview pane (30 fps cap, about 28 draw calls and 445k triangles at region zoom).
- **The coda (X1–X3)** is placeholder cards. The morph works (`?morph=1`, or `M` in dev) but the coda's steps don't drive it.

## Working notes
- Ad-hoc screenshots (dev server running; `beat` is 1-based): `SHOT_DIR=<dir> SHOT_QUERY='step=<id>&beat=<n>' npx tsx tools/screenshots.ts http://localhost:5173 <name>`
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
