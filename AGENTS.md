# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first: it summarizes the whole product as it stands today and indexes the area files in `docs/specs/` (deals, pipeline, look and feel, and so on). Then read only the area files the current change touches.

- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code is written in this repo
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder for each change, named after its git branch, with its `intent.md` (what the change is for) and `plan.md` (how it's built)

Only read the current change's folder, the one named after the branch you're on. The other folders are past changes, already described by `docs/spec.md`.

Update `docs/STATUS.md` when you finish a piece of work

Keep the files a change affects up to date in the same change. When the build departs from `plan.md`, update `plan.md`, and the area files in `docs/specs/` too if what the user sees changes (and `docs/spec.md` if the summary or the index changes). Where `plan.md` and the spec disagree, the spec wins: fix the plan, or ask.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Commands

- `npm run dev`: start the backend and the frontend
- `npm run check`: run every check, and pass it before calling work done: Prettier, ESLint, ruff, tsc, ty, gitleaks, then every test with at least 80% unit test coverage
- `npm run check:quick`: the same without the end-to-end tests
- `npm run format`: fix the formatting (Prettier and ruff format)
- `npm test`: run every test (pytest, Vitest, then Playwright in the installed Chrome)
- `npm run seed`: reset the data to the sample data

Run one part with `npm run lint`, `npm run typecheck`, `npm run secrets`, `npm run test:backend`, `npm run test:frontend` or `npm run test:e2e`.

Fix what a check finds; don't weaken a rule, skip it or lower the coverage. If a rule doesn't suit this project, ask first.

## Hooks

- **pre-commit** (lefthook, installed by `npm install`): formats the staged files, then runs lint, types and gitleaks on the staged changes. The tests are left to `npm run check`.
- **Claude Code** (`.claude/settings.json`): when a turn ends, `npm run check:quick` runs and any failure comes back to fix, once per turn. Edits to `.env` are blocked.
- **CI** (`.github/workflows/ci.yml`): every push to any branch runs gitleaks, then `npm run check:quick` (no end-to-end tests: run `npm run check` locally for those).
