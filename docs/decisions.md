# Decisions

One line per notable decision, with the reason. Newest at the bottom of each section. Decisions marked "decided" in [storyboard.md](storyboard.md) are not repeated here.

## Data model (Milestone 1)
- **Years are stored as written** (600 BC = -600, no year 0), following `src/data/time.ts`; `plan.md` was corrected. Reason: authors copy years straight from the text, and `yearsBetween` handles the missing year 0.
- **A step is a Moment or a ChronicleCard**; both share `StepBase` (step number, year, order, refs, summary). Reason: the scrubber and the tour treat them the same, and only moments have stages and elements.
- **Moments may have no stage** if they give a `focus` point or a `journey` (ocean crossings). Diorama moments must have a stage. Reason: "Ocean journey" is not a place to build.
- **Stages point at a Location**, and their anchor defaults to its position. Reason: labels, journeys and stages share one set of coordinates.
- **Family relations store only `parents` and `spouses`**; children and siblings are derived (`src/data/relations.ts`). Reason: one-way storage can never contradict itself.
- **Record-keeper chains are their own type (`content/records/`)**, a list of handoffs with keeper, year, place and refs. Reason: "Follow the Plates" draws straight from it, and it is not a property of any one person.
- **Elements are a discriminated union** (`kit`, `cutout`, `crowd`, `object`, `portal`, `caption`) shared by stages and moments, with optional `range`, `states` and `hotspot`. Reason: one loader, one placement mode, and new element types are one schema entry plus one component.
- **Kit piece names are a fixed list** in `src/data/kit-pieces.ts`, checked by the build. Reason: a typo in content should fail the build, not render nothing.
- **Reading order sorts by each step's first ref**, ties broken by chronology. Reason: the storyboard says reading order is derived, never authored.
- **Flashback banners** appear on every backward jump and on forward jumps of 50+ years, with rounded figures ("about 80 years"). A step can override the text with `flashback`. Reason: small forward steps are just the story moving on.
- **Chapter coverage is a warning, not an error.** Reason: half-authored books should still build; the status doc tracks reaching zero.
- **Moment elements ship in the stage bundle** (`public/data/stages/<stage>.json`), keyed by moment. Reason: zooming into a stage loads everything it can show in one request.
