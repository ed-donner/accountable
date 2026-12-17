# Spec: Running it

Part of `docs/spec.md`.

- It runs locally with one documented command that works on Mac, Linux and Windows. It needs an internet connection and the settings below, because sign-in and the data are on Supabase. The tests and `npm run check` need neither: they never touch Supabase, with or without the settings.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data. On Postgres it first asks the person to confirm, naming the database host, because the data is shared.

## Settings

In `.env`, which is git-ignored and edited by hand: `DATABASE_URL` (the Postgres database on Supabase), `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. The browser gets only the publishable key. The app says which setting is missing if it can't start without one.

## On the web

- It deploys to Render's free plan as one web service. FastAPI serves the built frontend and the API, and any address outside `/api` gets the app, so a reload on any page works.
- The database migrations run when it starts. It answers at its onrender.com address.
- `render.yaml` describes the service. The three settings are entered in Render, and are not written in the file.
- On the free plan the service sleeps when idle, so the first visit after a while is slow.
- One documented command runs the built app on this computer the way Render runs it, signed in against Supabase.

## Commands

- `npm run dev` starts the backend (port 8000) and the frontend (port 5173) together, against Supabase.
- `npm run build` builds the frontend. `npm start` runs the built app on `$PORT`, the way Render does, with its settings from the environment. `npm run start:local` runs it on port 8000 with the settings from the settings file.
- `npm run dev:ui-check` starts the app on ports 8002 and 5175 with its own SQLite database and a signed-in session in `data/ui-check-session.json`, for the `ui-check` agent. Ctrl+C stops it and deletes the file.
- `npm test` runs the backend unit tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright Test with the installed Chrome). The end-to-end tests start their own servers on ports 8001 and 5174 with their own SQLite database, `data/e2e.db`, and sign in without Supabase (see `testing.md`).
- `npm run seed` resets the data to the sample data, in the database `DATABASE_URL` names.
- `npm run check` runs every check and fails if any fails: Prettier and ESLint (recommended TypeScript, React Hooks and accessibility rules) for the frontend, ruff format and ruff check for the backend, a cyclomatic complexity of at most 15 per function (ESLint's `complexity`, ruff's C901), tsc and ty, gitleaks across every branch's history and the working tree (the git-ignored `.env` is allowed), then every test, with at least 80% line coverage from the backend and frontend unit tests.
- `npm run check:quick` runs the same checks without the end-to-end tests.
- `npm run format` fixes the formatting.

`docs/STATUS.md` explains how to install and run the app.

## Sample data

Created by `npm run seed`, which Supabase gets once to start, and on first start when a SQLite database is new, as in the tests. Either way every screen looks alive the first time. All dates are relative to the day it's created, so the dashboard looks current; if it's never reset, the sample data slowly ages. Names are invented, and none belong to real companies or people.

- 12 organizations across at least six industries, such as software, manufacturing, healthcare, retail, logistics and finance.
- 40 contacts: about 15 leads, 10 qualified and 15 customers. A few have no organization.
- 30 deals, between $5,000 and $250,000:
  - about 10 won and 5 lost, closed across the past 12 months, with at least one won in each of most months
  - about 15 open, spread across the four open stages, most closing in the next 3 months and 3 or 4 running late
  - each with a stage history that fits its current stage, so the funnel and timelines look real
- 80 activities on contacts and deals, over the past few months: about 8 with overdue follow-ups, about 8 with follow-ups due in the next 7 days, some done.
