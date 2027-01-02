# Subagents: Sabi Mantock

My two Week 1 Day 5 subagents for Claude Code. They go in `.claude/agents/`.

- `reviewer.md`: reviews a change against `docs/REVIEW.md` and reports what it finds, without changing anything
- `ui-check.md`: checks the running app in the browser against the brand skill and the spec

`reviewer.md` runs a hook script that blocks any shell command that doesn't just read. Copy it to `.claude/hooks/` too: [read-only-bash.mjs](https://github.com/SabiMantock/accountable/blob/main/.claude/hooks/read-only-bash.mjs).
