---
name: handoff
description: End a piece of work so the next session can start fresh. Use when the user says to hand off or wrap up the session, or when a milestone piece is finished.
---

1. Update `docs/status.md`: what changed and what is next. Replace stale lines rather than adding to them; finished work goes to `docs/history.md`, finished handoffs and briefs to `docs/archive/`.
2. Write what the next session cannot get from the code or `status.md` into the current handoff file in `docs/`, in 30 lines at most. Skip this if there is nothing to add.
3. Commit this session's own changes. Do not push unless asked.
4. Tell the user to `/clear` or start a new session, and give the one-line prompt to start it with.
