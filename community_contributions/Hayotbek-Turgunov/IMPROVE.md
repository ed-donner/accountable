# Improve the harness

Run this at Deploy, after the review fixes and before the merge. If a review finding is still open, list it in docs/STATUS.md and tell the person.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. To see what has happened before, read the past reviews in docs/STATUS.md and "Changes made during the build" in the plans in docs/changes/.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead, and show that the check fails on the mistake. Before adding a rule, see whether an existing one covers it and sharpen that one. In your reply, name both times each mistake happened.
3. Remove anything out of date in AGENTS.md, docs/REVIEW.md, docs/TECH_STACK.md and docs/STATUS.md.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
