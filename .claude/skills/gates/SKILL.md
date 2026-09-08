---
name: gates
description: >-
  Run the four quality gates (typecheck, lint, format:check, test) and report
  a pass/fail summary. Use this after finishing any code change in the
  e-route repo and before telling the user it is done — CLAUDE.md requires
  all four green. On a lint/format-only failure, apply the safe auto-fixes
  once, re-run, and show what changed. Also available to the user as /gates.
---

# Dört Kapı (gates)

CLAUDE.md: **"Bir işi bitmiş saymadan önce dördü de temiz geçmeli:
`typecheck`, `lint`, `format:check`, `test`."**

This is the same set the `Stop` hook enforces; run it yourself *before* the
turn ends so there are no surprises.

## Steps

1. Run all four, capturing each result:

   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   ```

2. **All pass** → report one green line (`Dört kapı temiz — N test.`) and stop.

3. **Only `lint` and/or `format:check` failed** → apply the safe auto-fixes
   **once**:

   ```bash
   npm run lint:fix && npm run format
   ```

   then re-run all four. Show `git diff --stat` so the user can eyeball what
   the auto-fix touched.

4. **`typecheck` or `test` failed**, or anything still red after step 3 →
   stop guessing. Report each failing gate with the relevant error lines and
   hand it back to the user, unless the fix is small and clearly in scope for
   what you were already doing.

## Output

A short table — `gate | pass/fail | note` — then either "Dört kapı temiz."
or the list of what still needs a human decision. Never mark work complete
while any gate is red.
