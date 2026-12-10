# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Read first

`docs/spec.md` describes the whole product as it stands today. Read it before anything else. It is the source of truth: when code and spec disagree, one of them is wrong.

## Changes

Each change to the product has its own folder, `docs/changes/<branch name>/`, named after the git branch it's built on. The folder holds that change's `intent.md` (what the change is for) and `plan.md` (how it gets built), and anything else the change produces, such as its review.

Read only the current change's folder: the one named after the branch you're on. The other folders are the history of past changes. They don't describe the product as it is now, so don't read them for that; `docs/spec.md` does. The first change, the MVP, is in `docs/changes/mvp/`.

A change updates `docs/spec.md` so it describes the product as it will be once the change is merged.

## Where to find things

- `docs/spec.md`: the whole product, first thing to read
- `docs/changes/<branch name>/`: the current change's intent and plan
- `docs/TECH_STACK.md`: the stack
- `docs/standards.md`: the coding standards, for any code you write
- the brand skill (`.claude/skills/brand`): the look, for UI work
- `docs/review.md`: the review policy
- `docs/STATUS.md`: what's done so far

## Checks

Run `npm run check` before you call a piece of work done, and fix whatever it finds. It runs every check and fails if any fails:

- Prettier and ESLint (TypeScript, React Hooks and accessibility rules) for the frontend; ruff format and ruff check for the backend
- a cyclomatic complexity of at most 15 per function (ESLint's `complexity`, ruff's C901)
- tsc for the frontend and the end-to-end tests; ty for the backend
- gitleaks, for secrets in every commit and in the files git sees (the git-ignored `.env` is left out)
- `npm test`, with unit test coverage of at least 80% on the backend and the frontend

`npm run check:quick` runs the same checks without the end-to-end tests, for a faster loop while working. `npm run format` fixes the formatting.

Don't weaken a check to make it pass: no disabling a rule, lowering a limit or excluding code. Fix the code. If a rule doesn't suit this project, ask first.

Update `docs/STATUS.md` when you finish a piece of work
