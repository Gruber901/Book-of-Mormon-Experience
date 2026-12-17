# Status and next steps

_Last updated 2026-12-16. Read this first when starting a session._

## Documents
- [art/style-board-prompts.md](art/style-board-prompts.md): image-generation prompts for the style board; the chosen images go in `docs/art/`.
- [first-build-session.md](first-build-session.md): the brief for the first build session (Opus), which lays the Phase 1 foundations: data model, all 107 steps, the world map, the globe and art direction, the engine skeleton, and handoff docs.
- [plan.md](plan.md): the approved technical plan (stack, data model, LOD, roadmap).
- [storyboard.md](storyboard.md): the decided story layout, with all 107 steps, the timeline rules, teachings, genealogy, vision portals and the visit of Christ. It wins where it differs from the plan.
- [../CLAUDE.md](../CLAUDE.md): the project's purpose, which every scene, summary and design choice should serve.

## Done (Phase 0)
- Scaffold: Vite + React + TypeScript + React Three Fiber, with a placeholder sphere in `src/App.tsx`.
- Scripture:
  - `book_of_mormon.txt` is Project Gutenberg eBook #17, public domain in the US, with modern versification.
  - `npm run parse:scripture` produces `content/scripture/verses.json` and `chapters.json`: 6,604 verses in 239 chapters, validated.
- Refs and time:
  - `src/data/refs.ts` parses refs like `1ne.3.7-15`.
  - `src/data/time.ts` holds the year utilities. Years are written as signed numbers: negative is BC, there is no year 0.
  - Both have Vitest tests.
- Content pipeline:
  - Zod schemas are in `src/data/schema.ts`.
  - `npm run build:content` validates `content/**/*.yaml`, checks cross-references, and checks refs against real verse counts.
  - It writes `public/data/` (gitignored), including one verse file per book.
- Sample content: a few 1 Nephi entities in `content/`.
- Not used: `tools/extract-pdf.ts` and the 2013 PDF. The PDF is copyrighted and gitignored; keep it out of the app.

## Next: Phase 1, to start when the user says go
**1. Update the data model to the storyboard.** The schemas still follow the original plan.
- Split `Scene` into **Stage** (a place's diorama base, with appearance states over time) and **Moment** (a time-bounded beat on a stage, with `year`, an `order` within the year, cast, props and refs).
- Add **Teaching**: `{ id, title, speakers, audience, momentId, summary, keyVerses, refs, themes }`.
- Add **ChronicleCard**.
- Add **VisionPortal**: `{ id, title, frameMomentId, symbols[{ label, meaning, refs }], refs }`.
- Moments get a `tier`: `diorama` or `card` (the card fallback for moments without art yet).
- Reading order is derived from each moment's first ref; don't add it as an authored field.
- Remove `scrubberWeight` from eras. Scrubber width is per step.
- Add a chapter-coverage warning to the content build: every chapter must be referenced by some moment or card.
- Migrate the sample content in `content/` to the new shapes.

**2. Phase 1 proper** (plan §8):
- the stylized globe, with the real Old World and the v1 New World coastline
- the camera rig with fly-to
- labels
- the step-based chronological scrubber
- story tour mode (reading order by default, with a chronological toggle)
- the info panel with teaching cards
- dev placement mode

## After that: Phase 2 (the first release, 1 Nephi)
- **Scenes:** N1–N11 as full dioramas, ending at the landing.
- **Vision portal:** the Tree of Life, as the flagship.
- **Genealogy:** Lehi's household family tree and the first stretch of "Follow the Plates" (Laban → Nephi → Nephi's plates).
- **Art:** the starter kit and about 15 character cutouts.

## Reminders
- Before coda work (X1–X3), ask the user for a public-domain Joseph Smith history file. Don't fetch one.
- Depicting Christ: a clearly human figure in white with no facial detail, radiating light.
- Violence is implied, not shown.
