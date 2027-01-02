# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. If any review findings are still open, tell the person.
2. Search the progress log in `docs/STATUS.md` for earlier cases of each mistake. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Record a mistake that has happened once in the progress log, so that a later round can tell when it repeats.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
