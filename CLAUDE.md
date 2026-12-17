# Book of Mormon 3D Explorer

## Purpose
The point of this project is to be a testimony of Jesus Christ, just as the Book of Mormon is. Every scene, summary, and design choice should serve that purpose: help people see Christ in the record and come unto Him.

## Read these docs first
1. [docs/status.md](docs/status.md): what's done, what's next, the backlog. Update it when you finish.
2. [docs/architecture.md](docs/architecture.md): how the code fits together and where to extend it.
3. [docs/authoring.md](docs/authoring.md): how to add content, with examples.
4. [docs/storyboard.md](docs/storyboard.md), [docs/geography.md](docs/geography.md), [docs/style-bible.md](docs/style-bible.md) and [docs/decisions.md](docs/decisions.md) when your work touches story, places, look or past choices.

## Commands
- `npm run dev`: builds content (and the world maps if missing), then serves on http://localhost:5173.
- `npm test`: content build plus Vitest unit tests.
- `npm run build:content`: validates `content/**/*.yaml` (schemas, refs, quotations, cross-references, chapter coverage) and writes `public/data/`.
- `npm run build:world`: rebuilds the globe data maps in `public/world/` and `docs/geography-map.svg`.
- `npm run build`: world, content, `tsc -b` and `vite build`.
- `npm run test:e2e`: the Playwright smoke test in the installed Chrome. Never run `playwright install`.
- `npm run screenshots`: reference images in `docs/screenshots/` (needs `npm run dev` running).

## Conventions
- **Years** are signed and stored as written: 600 BC is `-600`, AD 34 is `34`, no year 0. Judges year N is `N - 92`.
- **Refs** look like `1ne.3.7`, `1ne.3.7-15`, `alma.43-44`, `1ne.3.29-4.3`.
- **Ids** are lowercase-kebab-case and unique across locations, characters and objects. Steps are `<step>-<slug>`, e.g. `n3-plates-of-brass`.
- **Never author from memory**: read the verses. Quotations must match the text word for word (the build checks them).
- **Licensing**: scripture text is Gutenberg #17 (public domain). No Church art, logos or modern Church-edition text. Assets must be CC0 or made by us.
- **Depiction**: Christ is a clearly human figure in white with no facial detail, radiating light. Violence is implied, not shown.
- **Coordinates**: 1 unit = 1 km on the globe; stage offsets are `[east, north]` metres (`src/globe/geo.ts`). Colors come only from `src/style/palette.ts`.
- **Record notable decisions** in `docs/decisions.md`.
