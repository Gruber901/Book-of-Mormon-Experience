# Book of Mormon 3D Explorer

## Purpose
The point of this project is to be a testimony of Jesus Christ, just as the Book of Mormon is. Every scene, summary, and design choice should serve that purpose: help people see Christ in the record and come unto Him.

## Docs
Read [docs/status.md](docs/status.md) first, and update it when you finish. [docs/vision.md](docs/vision.md) is what done looks like: run `/scene-review` on any scene you build or change before the user sees it, and run `/vision-update` to fold new feedback into it. Open the others only when the task touches them, one section at a time (`graphify section "<heading>"`): [architecture](docs/architecture.md), [authoring](docs/authoring.md), [storyboard](docs/storyboard.md), [geography](docs/geography.md), [style-bible](docs/style-bible.md), [decisions](docs/decisions.md).

## Keep token use low
- One task per session: hand off (`/handoff`) instead of carrying on into the next one.
- Read and change files with Read and Edit, not `cat`, `sed` or heredocs.
- Check pictures with one contact sheet (`npx tsx tools/contact-sheet.ts <out.png> <images or folders>`) at the end of a change, not one image at a time.
- Show only failures from tests and builds (pipe long output through `tail`).

## Commands
- `npm run dev`: builds content (and the world maps if missing), then serves on http://localhost:5173.
- `npm test`: content build plus Vitest unit tests.
- `npm run build:content`: validates `content/**/*.yaml` (schemas, refs, quotations, cross-references, chapter coverage) and writes `public/data/`.
- `npm run build:world`: rebuilds the globe data maps in `public/world/` and `docs/geography-map.svg`.
- `npm run build`: world, content, `tsc -b` and `vite build`.
- `npm run test:e2e`: the Playwright smoke test in the installed Chrome. Never run `playwright install`.
- `npm run test:layout`: the layout check on every beat, four at a time (about 2.5 minutes; needs `npm run dev` running). Add `-- -g "<name>"` to run only matching beats.
- `npm run screenshots`: reference images in `docs/screenshots/` (needs `npm run dev` running).

## Conventions
- **Years** are signed and stored as written: 600 BC is `-600`, AD 34 is `34`, no year 0. Judges year N is `N - 92`.
- **Refs** look like `1ne.3.7`, `1ne.3.7-15`, `alma.43-44`, `1ne.3.29-4.3`.
- **Ids** are lowercase-kebab-case and unique across locations, characters and objects. Steps are `<step>-<slug>`, e.g. `n3-plates-of-brass`.
- **Never author from memory**: read the verses. Quotations must match the text word for word (the build checks them).
- **Licensing**: scripture text is Gutenberg #17 (public domain). No Church art, logos or modern Church-edition text. Assets must be CC0 or made by us.
- **Depiction**: Christ is a clearly human figure in white with no facial detail, radiating light; angels and other messengers have a light, simple face. Violence is implied, not shown.
- **Coordinates**: 1 unit = 1 km on the globe; stage offsets are `[east, north]` metres (`src/globe/geo.ts`). Colors come only from `src/style/palette.ts`.
- **Record notable decisions** in `docs/decisions.md`.

## graphify
Code graph in `graphify-out/`. Before searching or reading source, use `graphify def|callers|callees|outline NAME`, or `graphify query "<question>"` for broad questions; tell subagents to do the same. Run `graphify update .` after changing code.

**Follow YAGNI: build only what the task needs, with the simplest solution that works. Prefer a one-line fix when it is just as readable.**

## Agent skills

### Issue tracker

Issues live in GitHub Issues (Gruber901/Book-of-Mormon-Experience), via `gh`. External PRs are not triaged. See `docs/agents/issue-tracker.md`.

### Triage labels

The defaults: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root (created when first needed), decisions in `docs/decisions.md`. See `docs/agents/domain.md`.
