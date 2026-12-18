# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change, in:
   - the review's findings
   - the build's final report, where it lists its departures from `plan.md`
   - the person's own messages in this change's Claude Code sessions, for what they corrected
   - what the checks and hooks caught
2. Compare with "Seen once" below. For a mistake that has now happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Then take it off "Seen once".
3. Add each mistake seen for the first time to "Seen once", naming the change it came from.
4. Remove anything out of date.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- A token used beyond what the spec gives it, with a test that checks only the pairs the plan lists, not where the color is drawn (dark-mode: the deeper Cerulean on the New dot and bar in the Midnight bands).
- A test helper that returns an empty result instead of failing when its input is missing, so a test can pass with nothing to check (dark-mode: `tokenBlock`).
- A spec rule not enforced on every API path (mvp: done without a follow-up).
- Input at its limits not handled (mvp: a huge deal value gave a 500).
- Requests racing each other (mvp: pipeline moves).
- A dependency left on `@latest` (mvp: `@playwright/mcp`).
