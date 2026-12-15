This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in Postgres on Supabase, using SQLAlchemy Core with no raw SQL. Alembic creates and updates the tables when the app starts. The tests use SQLite through the same code, and a new SQLite database is filled with the sample data. Supabase's is filled once with `npm run seed`.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

Supabase provides sign-in (Supabase Auth, email and password) and the database. The browser signs in with `@supabase/supabase-js` and sends its token with every request; the backend checks the token's signature with `pyjwt`. The app is deployed to Render's free plan as one web service: FastAPI serves the built frontend and the API (`render.yaml`).

Dependencies added for this, each because the alternative is hand-rolling something a mature library does well: `psycopg[binary]` (SQLAlchemy's Postgres driver), `alembic` (migrations, SQLAlchemy's own tool), `pyjwt[crypto]` (token signatures) and `@supabase/supabase-js` (the session, its renewal and sign-out).

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the database to the sample data (on Postgres it asks first)
- `npm run build` builds the frontend, `npm start` runs the built app the way Render does, and `npm run start:local` does the same with the settings in the local settings file
- `npm run check` runs the formatters' checks, linters, type checkers, gitleaks and every test, and fails if any fails; `npm run check:quick` leaves out the end-to-end tests; `npm run format` fixes the formatting

ESLint runs from the repo root on TypeScript 6, because typescript-eslint doesn't support TypeScript 7 yet; the frontend itself builds and type-checks with TypeScript 7. ESLint stays on version 9 until eslint-plugin-jsx-a11y supports 10.

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a SQLite database of their own and sign in with tokens signed by a key of their own, so running them never changes your data and never reaches Supabase.
