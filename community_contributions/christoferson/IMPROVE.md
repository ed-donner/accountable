# Improve the harness

Run this at Deploy, after the review fixes and before the merge. It changes only the harness: `AGENTS.md`, the harness docs, the checks and hooks. If review findings are still open, or the fixes have not been reviewed again, say so first and leave that to the review.

"This change" means everything since the branch left `main`.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. Look in:
   - the review's report and the review sections of docs/STATUS.md
   - the person's own messages in the coding agent's session logs, for anything they had to correct or say more than once. Claude Code keeps one `.jsonl` file per session in `~/.claude/projects/`, in the folder named after this project's path
   - the hook results and failed checks in those logs, and anything the agent says it got wrong

   The logs are large and private. Do not read them whole: use a script to pull out the person's messages and the failed tool results. On Windows the folder name can start with `c--` or `C--`, so read both. Do not copy quotes or personal details from the logs into the repository.
2. For a mistake that has happened twice, in this change or across changes, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead, and see the new check fail on the mistake. Check Seen once below for earlier times. Put each rule in one place.
3. Add each mistake that has happened only once to Seen once, with the change it came from and the fix you'd make if it comes back. Take out any that became a rule.
4. Remove anything out of date, in the harness docs and in docs/STATUS.md, such as a finding still marked open after it was fixed.
5. Say in docs/STATUS.md what this run changed.
6. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

| Mistake | Change | Fix if it comes back |
|---|---|---|
| A file was edited while staged work waited for the person's commit, and the commit did not build on its own | dark-mode | Rule in AGENTS.md: check for staged, uncommitted work before editing, and ask the person to commit it first |
| A harness change (the end-of-turn hook) travelled on a feature branch that did not mention it | dark-mode | Rule in AGENTS.md: a harness change gets its own branch, or a line in the change's intent.md |
| `npm run test:e2e:update` kept old reference images because the change was within tolerance | dark-mode | Add `--update-snapshots=all` to the script, and check which images differ |
| A unit test looked for a color class name and broke when the class was renamed (STANDARDS T1) | dark-mode | Line in docs/REVIEW.md: flag tests that assert class names |
| `docs/REVIEW.md` and `docs/STANDARDS.md` disagree: unsure findings are questions in one and dropped in the other, and the report format has no rule ID | harness | Suggest the person settles it in docs/STANDARDS.md |
| A script wrote a file in the default Windows encoding and failed | mvp | Line in AGENTS.md: set `PYTHONUTF8=1` for Python scripts |
| The end-of-turn hook could not find a newly installed tool until the agent was restarted | harness | Line in AGENTS.md: restart the agent after installing a tool |
