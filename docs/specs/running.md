# Spec: Running it

Part of `docs/spec.md`.

- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.

## Commands

- `npm run dev` starts the backend (port 8000) and the frontend (port 5173) together.
- `npm test` runs the backend unit tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright Test with the installed Chrome). The end-to-end tests start their own servers on ports 8001 and 5174 with their own database, `data/e2e.db`.
- `npm run seed` resets the data to the sample data.
- `npm run check` runs every check and fails if any fails: Prettier and ESLint (recommended TypeScript, React Hooks and accessibility rules) for the frontend, ruff format and ruff check for the backend, a cyclomatic complexity of at most 15 per function (ESLint's `complexity`, ruff's C901), tsc and ty, gitleaks across every branch's history and the working tree (the git-ignored `.env` is allowed), then every test, with at least 80% line coverage from the backend and frontend unit tests.
- `npm run check:quick` runs the same checks without the end-to-end tests.
- `npm run format` fixes the formatting.

`docs/STATUS.md` explains how to install and run the app.

## Sample data

Created on first start when the database is new, and again by `npm run seed`, so every screen looks alive the first time. All dates are relative to the day it's created, so the dashboard looks current; if it's never reset, the sample data slowly ages. Names are invented, and none belong to real companies or people.

- 12 organizations across at least six industries, such as software, manufacturing, healthcare, retail, logistics and finance.
- 40 contacts: about 15 leads, 10 qualified and 15 customers. A few have no organization.
- 30 deals, between $5,000 and $250,000:
  - about 10 won and 5 lost, closed across the past 12 months, with at least one won in each of most months
  - about 15 open, spread across the four open stages, most closing in the next 3 months and 3 or 4 running late
  - each with a stage history that fits its current stage, so the funnel and timelines look real
- 80 activities on contacts and deals, over the past few months: about 8 with overdue follow-ups, about 8 with follow-ups due in the next 7 days, some done.
