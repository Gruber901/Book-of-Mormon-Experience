---
name: art-intake
description: Cut newly uploaded art sheets from art-src/incoming/ into the game. Use when the user says new art has arrived.
---

1. List `art-src/incoming/`. If any file is not named as `art-src/sheets.yaml` expects, run `npx tsx tools/contact-sheet.ts <scratchpad>/incoming.png art-src/incoming` and match them from that one image, not by opening each file. Rename with `git mv` or `mv`.
2. `npx tsx tools/cut-art.ts`
3. Make one contact sheet of the newly cut files in `public/art/` and look at it once. Check the cell order and the cut edges.
4. `npm run build:content`, and report which poses still have no painting.
