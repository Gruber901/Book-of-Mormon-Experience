# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase. The layout is single-context.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root.
- **`docs/decisions.md`**: the decision log, used instead of `docs/adr/`. Read only the sections that touch the area you're about to work in (`graphify section "<heading>"`), and record new decisions there.

If `GLOSSARY.md` doesn't exist, **proceed silently**. Don't flag its absence; don't suggest creating it upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates it when terms actually get resolved.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag decision conflicts

If your output contradicts a recorded decision, say so explicitly rather than silently overriding:

> _Contradicts the decision under "Phase 2 planning", but worth reopening because…_
