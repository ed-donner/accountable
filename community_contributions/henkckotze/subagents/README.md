# Subagents

My two subagents from Week 1 Day 5, from `.claude/agents/`.

The reviewer's PreToolUse hook runs [`scripts/claude-read-only-bash.mjs`](https://github.com/henkckotze/accountable/blob/main/scripts/claude-read-only-bash.mjs) from my fork. It lets a Bash command through only if every program in it only reads, and refuses redirects to files, commands run inside other commands, and anything else it can't be sure of.
