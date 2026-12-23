# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Tests

Run `npm test` from the repo root before you finish a piece of work. It runs everything: API type check, TypeScript, pytest (`backend/tests/`), Vitest (`frontend/src/`) and the Playwright end-to-end tests (`e2e/`). It exits with an error if any of them fails.

It starts its own servers with a temporary database, so nothing else needs to be running and `data/accountable.db` is never touched. Fix failures at their cause: don't skip tests or loosen their limits.
