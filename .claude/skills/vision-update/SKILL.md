---
name: vision-update
description: Read the user's feedback from the sessions since the last ledger row in docs/vision.md, fold it into the vision (examples, sharper rules, new rules) and turn repeated feedback into automatic checks. Use when the user asks to update or learn the vision, or runs /vision-update.
---

The goal: the next feature should need less feedback than the last one. Learn what the user wants from what they said, and make it part of the definition of done, as a check where possible.

1. **Read the new feedback.** `npx tsx tools/feedback.ts > <scratch>/feedback.md` prints every message the user typed since the ledger's last row (pass an ISO date to go further back). Read it all. Skip messages that only start work, approve it or ask questions. Keep the ones that say how something should look, read, move or feel, and say what was wrong.
2. **Sort each piece of feedback** against the 8 rules in `docs/vision.md`:
   - **Fits a rule:** count it. If it shows the rule better than its current example, swap the example in, using the user's own short words.
   - **Fits a rule, but the rule didn't stop it:** sharpen the rule so it would have. Make it specific: a number, a direction, a named case.
   - **Fits no rule:** if it is a preference that will apply to future scenes (not a one-off fix), write a new rule in the same style. If it is a one-off, leave it out.
   - **Contradicts a rule:** the newer feedback wins. Rewrite the rule, and say so in the summary.
3. **Make repeated feedback automatic.** For any rule that got feedback in this round *and* in an earlier round, check whether a test could have caught it. If so, add the check where its kind lives:
   - words on screen → `tools/build-content.ts` (see "the record speaks")
   - what is where on screen → `tests/layout.spec.ts`
   - what can only be judged by eye → a line in `/scene-review`'s step 3
   Run what you changed (`npm run build:content`, `npx playwright test tests/layout.spec.ts` with `npm run dev` running). A new check that fails on current scenes is a finding: list the failures for the user, and don't loosen the check to make them pass.
4. **Keep it short.** `docs/vision.md` stays under about 60 lines: merge rules that say the same thing, and update the checklist to match the rules.
5. **Log the round.** Add one ledger row: the newest message's timestamp from the tool's last line (full ISO, so the next run starts after it), a few words on what the feedback was about, and its rule numbers, with any new rule in bold. Add a line to `docs/decisions.md` for a new or rewritten rule, or a new check.
6. **Tell the user**, in a few lines, what changed: rules sharpened, new rules (quoted), new checks and what they found, and anything you weren't sure counted as a lasting preference. Don't commit unless asked.
