This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using Next.js (App Router) with React, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, `data/accountable.db`, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new. The backend listens on `127.0.0.1` only.

Next.js serves the user interface only. FastAPI is the only backend, so there are no Next.js Route Handlers, Server Actions or server-side data fetching. The browser calls `/api/...` on the Next.js server, which passes the request to FastAPI with a rewrite to `http://127.0.0.1:8000`.

The app supports Chrome and Edge and needs no internet connection to run, so fonts and other assets are bundled with it. Fonts are loaded with `next/font/local`, not `next/font/google`, which downloads them from Google. The Next.js server also listens on `127.0.0.1` only (`-H 127.0.0.1`, as its default is every network interface), and Next.js telemetry is turned off. How the app behaves is described in `docs/spec.md`.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` installs anything missing, then starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` asks first, then resets the database to the sample data (`npm run seed -- --yes` skips the question)

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running. They build the frontend and run it with `next start` on their own ports, so they also work while `npm run dev` is running.

The tests use a database of their own, so running them never changes your data.
