# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Record the review's findings in the History of `docs/STATUS.md`, each as fixed or left open, because the next round can't see this conversation.
2. Compare them with the earlier findings and faults in that History. Look for the same cause, not only the same symptom.
3. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. If nothing has happened twice, add no rule.
4. Remove anything out of date. Check AGENTS.md, `docs/TECH_STACK.md` and "Left open" in `docs/STATUS.md` against the code and the checks.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
