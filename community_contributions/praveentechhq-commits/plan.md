# Plan: building the Accountable MVP

This plan builds what `docs/spec.md` describes, in an order that tests the riskiest parts early. It adds no requirements of its own. If it seems to, the spec wins and this plan is corrected. R1 to R13 are the spec's rules. SC1 to SC8 are the success criteria in `docs/intent.md`, in the order they appear there.

Each phase ends with its checks passing, which makes it a safe place to commit ("Build: phase 1" and so on). The agent doesn't commit. The product owner does.

## 1. Files that change

### Existing files

| File | Change |
|---|---|
| `.gitignore` | Add `data/`, the folder that holds the database (spec 2). `*.db` already covers the file itself. |
| `docs/STATUS.md` | A line at the end of each phase. In phase 6, also the prerequisites, the one-time setup and the everyday commands (spec 10, SC1). |

These stay as they are:
- `README.md` (the course's guide), `course/` and `AGENTS.md`.
- `docs/intent.md` and `docs/TECH_STACK.md`.
- `docs/mockups/`, which is for reference only.

`docs/spec.md` changes only if the build finds that it disagrees with the intent. Any such change is noted in `docs/STATUS.md`.

### Repo root (new)

| File | What it holds |
|---|---|
| `package.json` | The npm workspace `frontend`, the scripts below, `engines.node` `>=24`, and the dev dependencies `concurrently`, `@playwright/test` and `@axe-core/playwright`. |
| `package-lock.json` | Written by npm. |
| `pyproject.toml` | The Python 3.12 project `accountable`, packaged from `backend/accountable` with hatchling so that `uv run` finds it from any folder. Dependencies: `fastapi`, `uvicorn`, `sqlalchemy`. Dev group: `pytest`, `httpx`, `ruff`. Settings for pytest (`testpaths = ["backend/tests"]`, and a `slow` marker that's left out by default) and for ruff (`py312`, line length 100). |
| `uv.lock` | Written by uv. |
| `.python-version` | `3.12`, so uv fetches that version of Python itself. |

The scripts (spec 10):

| Script | Runs |
|---|---|
| `npm run setup` | `npm install && uv sync` |
| `npm run dev` | `concurrently --kill-others`, starting the backend with `uv run uvicorn --factory accountable.main:create_app --host 127.0.0.1 --port 8000 --reload --reload-dir backend` and the frontend with `npm run dev -w frontend` (Vite on `127.0.0.1:5173`, which opens the browser) |
| `npm run seed` | `uv run python -m accountable.seed` |
| `npm test` | `npm run test:backend && npm run test:frontend && npm run test:e2e` |
| `npm run test:backend` | `uv run pytest` |
| `npm run test:frontend` | `npm run test -w frontend` (`vitest run`) |
| `npm run test:e2e` | `playwright test --config e2e/playwright.config.ts` |
| `npm run typecheck` | `npm run typecheck -w frontend` (`tsc --noEmit`) |

No script sets an environment variable inline (`FOO=1 cmd`), because that fails on Windows. Settings come from defaults in the code, or from the Playwright config for the end-to-end tests.

### Backend: `backend/accountable/` (new)

| File | What it holds |
|---|---|
| `__init__.py` | Empty. |
| `main.py` | `create_app(db_path=None)`. It makes the engine. If the database has no tables yet (a new file), it creates them and loads the sample data. A database that already has its tables is never seeded at start-up, even if every record has been deleted (spec 2). Then it mounts the routers under `/api` and installs the error handlers. There's no `app` at module level, so a test that imports this file can't open the real database. uvicorn starts it with `--factory`. |
| `config.py` | The database path: `ACCOUNTABLE_DB` if it's set, otherwise `data/accountable.db` at the repo root. Creates the folder. |
| `clock.py` | `today()` (the computer's local date) and `now()` (UTC). This is the only place the backend reads the clock, so tests can fix it (spec 2). |
| `db.py` | The SQLite engine with foreign keys switched on, one transaction per request that's committed before the reply, and a column type for UTC timestamps. |
| `tables.py` | The four tables from spec 3, in SQLAlchemy Core: columns, limits, foreign keys and indexes. Foreign keys to organizations use `RESTRICT`; activities' foreign keys use `CASCADE`. |
| `schemas.py` | Pydantic models for every request and reply, with the field limits and plain-English messages. |
| `errors.py` | Replies for 404 (`{detail}`), 409 (`{detail, blockers}`) and 422 (`{detail, errors: {field: message}}`). FastAPI's own validation errors are converted to the 422 shape. |
| `listing.py` | The list query every table uses. It searches the given columns with SQLAlchemy's `icontains(q, autoescape=True)`, which ignores case and treats `%` and `_` as plain characters. On SQLite this compares lower-cased text; on Postgres it becomes `ILIKE`. So search keeps ignoring case after the move to Supabase, which a plain `LIKE` wouldn't do. It sorts by an allowed key, with `id` breaking ties, and returns 25 rows a page as `{items, total, page, page_size}`. |
| `rules.py` | The stages in order, their probabilities, and which are open or closed (R3). Also `is_late` (R7), `check_main_contact` (R4), `expected_revenue`, and `place_in_column` and `renumber` (R11). Every route that changes a deal's stage calls `change_stage`, which applies R5, R6, R8 and R9. |
| `timeline.py` | The deal and contact timelines (R12). Each entry carries `automatic` and `overdue` flags. |
| `routes/health.py` | `GET /api/health` returns `{ok, database}`, where `database` is just the file name. The end-to-end tests use it to check they aren't on the real database. |
| `routes/organizations.py`, `routes/contacts.py`, `routes/deals.py`, `routes/pipeline.py`, `routes/activities.py` | The routes in spec 5, with their queries. |
| `routes/dashboard.py` | `GET /api/dashboard` returns:<br>• `today`<br>• the four tiles<br>• 12 months of won value and count<br>• the funnel (concern 6)<br>• the follow-ups (R13)<br>• the 10 newest activities<br>Months are grouped in Python rather than with SQLite's date functions, so the later move to Postgres won't affect this file. |
| `seed.py` | The sample data (spec 9), generated from a fixed random seed, with dates calculated from `clock.today()`. `main()` drops and recreates the tables in the open database for `npm run seed`. It doesn't delete the file, which Windows may have locked. |
| `bulk.py` | Fills a database to the size in spec 11. It won't run unless `ACCOUNTABLE_DB` is set, so it can't fill the real database. |

The tests are in `backend/tests/`: `conftest.py` and one file per area, listed under Proof.

### Frontend: `frontend/` (new)

Configuration: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `src/vite-env.d.ts` and `src/test/setup.ts`. Vite listens on `127.0.0.1` and forwards `/api` to `ACCOUNTABLE_API_URL`, or to `http://127.0.0.1:8000` if that isn't set. Vitest runs in jsdom.

Dependencies:
- App and routing: `react`, `react-dom`, `react-router`.
- Data and tables: `@tanstack/react-query`, `@tanstack/react-table`.
- Charts: `recharts`.
- Pipeline drag and drop: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`.
- Dialogs, menus and tooltips: `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tooltip`.
- Forms, pickers, dates and icons: `react-hook-form`, `downshift`, `date-fns`, `lucide-react`.
- Fonts: `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`.

Dev dependencies: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `@types/react`, `@types/react-dom`.

`frontend/src/`:

| Path | What it holds |
|---|---|
| `main.tsx`, `App.tsx` | The fonts, the query client and the routes in spec 1. After any change, the client refreshes every query, which keeps the dashboard current (6.4). |
| `styles/tokens.css`, `styles/global.css` | Every color, font, radius and spacing from spec 7 as CSS variables, taken from `docs/mockups/shared.css`. Also the focus ring and the reduced-motion rules. |
| `api/client.ts` | A wrapper around `fetch`. It turns 404, 409 and 422 replies into typed errors. It treats a failed request, or a 5xx reply without the API's JSON, as "server down". |
| `api/types.ts` | The reply shapes, matching `schemas.py`. |
| `api/queries.ts` | Query keys and TanStack Query hooks for every route. |
| `lib/format.ts` | Money (`$12,500`, `$12.5k`), dates, times, "2 hours ago", due labels and percentages (7.7). |
| `lib/stages.ts` | Each stage's name, order, color, tint and probability, and whether it's open or closed. The same table as in `rules.py`. |
| `lib/dealForm.ts` | What the deal form does when the stage changes (R5, R6), as pure functions. |
| `lib/pipeline.ts` | `moveCard` and the column and board totals, as pure functions. Rounds the same way as `rules.expected_revenue`. |
| `lib/chartData.ts` | Month labels and funnel bar widths. |
| `lib/tableState.ts` | Reads a table's search, sort, order, page and status from the address, and writes them back (spec 1). |
| `components/AppShell.tsx` | The Midnight navigation bar from mockup B, the skip link, the server-down message and the region where short confirmation messages appear (6.1). |
| `components/DataTable.tsx`, `SearchBox.tsx`, `Pagination.tsx` | The shared table (6.2): TanStack Table, with the server doing the sorting and paging, and `aria-sort` on the headings. |
| `components/Dialog.tsx`, `DeleteDialog.tsx` | A Radix dialog. The delete dialog loads `delete-check` and follows R2. |
| `components/Combobox.tsx`, `Field.tsx` | A Downshift picker for organizations and contacts, and a labelled form field that shows its error. |
| `components/Badges.tsx` | Stage, status, Late and due badges, each showing its name or a word, not just a color (7.3). |
| `components/Timeline.tsx` | Timeline entries. Manual ones have Edit, Delete and Done; automatic ones have the "Automatic" label instead (6.9). |
| `components/ChartPanel.tsx` | A chart's title and its "Show table" switch (6.4). |
| `forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | Forms built with React Hook Form (6.3, 6.9). |
| `pages/` | `Dashboard`, `Organizations`, `Organization`, `Contacts`, `Contact`, `Deals`, `Deal`, `Pipeline`, `NotFound`. |
| `dashboard/` | `Tiles`, `RevenueChart` (a Recharts line chart with the area tinted), `DealsWonChart` (Recharts bars), `Funnel` (plain HTML bars, as in mockup B), `FollowUps`, `RecentActivity`. |
| `pipeline/` | `Board`, `Column`, `DealCard`, `keyboard.ts` and `announcements.ts`. `keyboard.ts` moves a card between and within columns with the arrow keys. `announcements.ts` writes what a screen reader hears. |

Vitest files sit beside the code they test (`*.test.ts`, `*.test.tsx`), and are listed under Proof.

### End-to-end tests: `e2e/` (new)

| File | What it holds |
|---|---|
| `playwright.config.ts` | Uses the installed Chrome (`channel: "chrome"`), one worker and a 1440×900 window. Starts its own servers and never reuses one that's already running:<br>• a backend on 127.0.0.1:8100, using a freshly seeded `accountable-e2e.db` in the system temp folder<br>• a Vite server on 127.0.0.1:5180 |
| `fixtures.ts` | Fails a test on any console error or page error (SC8), except errors that the test declares it causes on purpose. Blocks and fails any request that leaves 127.0.0.1, which also proves the fonts are bundled. Also provides `uniqueName()` and an `api` helper for setting up records. |
| `*.spec.ts` | Listed under Proof. |

### Screenshots (new)

`docs/screenshots/` holds one PNG per screen from the phase 6 walkthrough (SC8), for the product owner's sign-off.

## 2. Order of work

### Choices this plan makes

These hold unless the build turns up a reason to change one. If it does, the change goes in `docs/STATUS.md`.

- **One function changes a stage.** Only `rules.change_stage` writes a deal's stage, and both `PATCH /api/deals/{id}` and `POST /api/deals/{id}/move` call it. It does the following:
  - sets the probability (R5)
  - sets the close date (R6)
  - adds the timeline entry (R8)
  - makes the main contact a customer (R9)
  - places the card in its column (R11)

  The two routes differ only in what they pass. A move always uses the stage's probability and today's date. A form can pass its own values, as R5 and R6 allow.
- **The server decides anything that depends on today's date.** Deals carry `is_late`, follow-ups carry `overdue`, and the dashboard carries `today`. The browser never uses its own clock to decide what's late.
- **Expected revenue is rounded once, on the total.** The formula is `(Σ value × probability + 50) ÷ 100`, rounded down, in whole numbers. Python and TypeScript both use it, so the pipeline's instant totals match the server's.
- **Any change refreshes everything.** Every query is fetched again after any save, delete or move. It's a local app with small replies, and this way the dashboard can't fall behind (6.4). The pipeline is the one exception, below.
- **The pipeline moves cards in its cached copy first** (6.8):
  - The totals are worked out from that copy, so they change as soon as a card lands.
  - When the server replies, its data replaces the copy.
  - If the server refuses the move, the old copy comes back, with the server's message.
- **The pipeline doesn't reload while a move is in progress.** Each move first cancels any pipeline reload already under way (TanStack Query's `cancelQueries`, in the move's `onMutate`). The pipeline is fetched again only once no move is still waiting for the server. Otherwise, when two cards are dragged quickly, the reload after the first move could arrive after the second card lands and snap it back for a moment.
- **The end-to-end tests share one database**, seeded fresh at the start of each run, and the tests run one at a time. A test changes only records it created itself, with a unique name, and only reads the sample data. The app has no reset route just for tests.
- **Decided against:**
  - An ORM, or raw SQL. Spec 2 says SQLAlchemy Core.
  - Alembic migrations. There's one schema, created at start-up. Add migrations with the first schema change.
  - Generating the TypeScript types from the API. It's one more step to run, and the type check and end-to-end tests catch any mismatch.
  - A styled component kit. The brand needs its own look, and Radix's unstyled parts provide the behavior.
  - `wait-on` before opening the browser. The query client retries while the backend starts.
  - Recharts' funnel chart. Its trapezoids don't match mockup B's bars and figure columns.

### Phase 1: a skeleton that runs end to end

The goal is to prove that the commands, both servers and all three test runners work on Windows before any feature is built.

1. Add the root `package.json`, `pyproject.toml` and `.python-version`, and update `.gitignore`. `npm run setup` works from a fresh clone.
2. Build the backend's core files: `config`, `clock`, `db`, `tables`, `errors` and `main`, with `GET /api/health`. The tables are created at start-up. `seed.py` starts with only `main()`, which recreates empty tables; phase 2 adds the sample data.
3. Build the frontend shell:
   - Vite, React and TypeScript, the fonts and `tokens.css`.
   - The app shell with the Midnight navigation bar from mockup B.
   - A page for each route, with only its heading for now.
   - The skip link, the server-down message, the confirmation messages and `lib/format.ts`.
4. `npm run dev` starts both servers and opens the dashboard page in the browser. Ctrl+C stops both. Start and stop it three times, and check each time that ports 8000 and 5173 are free afterwards (see the risk "Leftover servers on Windows").
5. Set up the tests:
   - `e2e/playwright.config.ts`, `fixtures.ts` and `smoke.spec.ts` (the shell only; the sample-data checks come in phase 3).
   - Vitest, with `format.test.ts`.
   - `test_startup.py`.

Phase 1 is done when all of the following are true:
- `npm test` passes in all three test runners.
- `uv run ruff check .` and `uv run ruff format .` report no problems.
- `npm run typecheck` passes.
- `npm run dev` opens the app shell in the browser, and Ctrl+C leaves no server running.

### Phase 2: the backend's rules, API and sample data

Everything the screens need, tested without a browser.

1. `schemas`, `listing`, `rules` and `timeline`.
2. The routes in spec 5, in this order: organizations, contacts, deals, the pipeline (`GET` and `move`), activities, then the dashboard.
3. The sample data in `seed.py`. It's loaded at start-up when the database file is new, and by `npm run seed`. Also `bulk.py` and `test_speed.py`.

Phase 2 is done when all of the following are true:
- Every backend test under Proof passes, apart from the `slow` one.
- ruff reports no problems.
- After `npm run seed`, `GET /api/dashboard` shows plausible figures.

### Phase 3: organizations, contacts, deals and activities

The three tables, their pages, the forms, the delete dialogs and the timelines (spec 6.2, 6.3, 6.5 to 6.7 and 6.9).

1. `api/client`, `api/types` and `api/queries`; `lib/tableState`; `DataTable`, `SearchBox` and `Pagination`.
2. `Dialog`, `DeleteDialog`, `Field`, `Combobox` and `Badges`.
3. The organization, contact and deal forms, with `lib/dealForm` for R5 and R6.
4. The list and record pages, `NotFound`, `Timeline` and `ActivityForm`.

Phase 3 is done when the following pass:
- The Vitest files `tableState`, `dealForm`, `DealForm` and `DataTable`.
- The `organizations`, `contacts`, `deals` and `activities` end-to-end specs.
- `smoke.spec.ts`, now including its sample-data checks.

### Phase 4: the pipeline

The pipeline is the riskiest screen, so it's built before the dashboard to bring problems out early (6.8).

1. `lib/pipeline.ts` and its tests.
2. `Board`, `Column` and `DealCard`, using dnd-kit:
   - A pointer only starts a drag after moving 5px, so a click still opens the deal.
   - The whole column is a drop area, so a card can be dropped into an empty column.
3. Keyboard:
   - Only Space picks a card up and drops it. Enter opens the deal, and Escape cancels a move.
   - `keyboard.ts` moves a card by its position, between and within columns, following dnd-kit's multiple-containers example.
   - `announcements.ts` says, for example, "Acme Annual Plan moved to Negotiation, position 2 of 5."
4. The rest of the board:
   - The "Move to" menu on each card.
   - "Add deal" at the foot of each column.
   - The board and column totals.
   - Moving the card in the cached copy first, and putting it back if the server refuses.
   - Holding back pipeline reloads while a move is waiting for the server.

Phase 4 is done when `pipeline.test.ts` and `pipeline.spec.ts` pass.

### Phase 5: the dashboard

1. The layout from mockup B (6.4), top to bottom:
   - The heading, with the date in Instrument Serif.
   - The four tiles.
   - Revenue won beside deals won.
   - The funnel, across the full width.
   - Follow-ups beside recent activity.
2. `RevenueChart`, `DealsWonChart` and `Funnel`. Each sits in a `ChartPanel` with a tooltip and a "Show table" switch (7.6). The Recharts charts use its accessibility layer, so their tooltips can be reached with the keyboard.
3. `FollowUps`, with the Done checkbox, and `RecentActivity`.

Phase 5 is done when `chartData.test.ts` and `dashboard.spec.ts` pass.

### Phase 6: finish and prove

1. Write `accessibility.spec.ts`: axe on every page and dialog, plus the keyboard-only paths (SC7). Fix whatever it finds.
2. Check speed (spec 11): run `uv run pytest -m slow`, then run the app on a bulk database and check the pipeline and dashboard by eye.
3. Compare the dashboard and the pipeline with `docs/mockups/b-midnight.png`. Screenshot both at 1440×900 and fix any differences in layout, color or type. The figures will differ, because the sample data does. Also check that nothing overlaps at 1280px wide, and that narrower windows scroll sideways.
4. Walk through the app in Google Chrome the way a salesperson would, using every section and every action in the intent (SC8). Save a screenshot of each screen in `docs/screenshots/`, and check the console stays free of errors. Then run `npm run seed`, so the product owner starts from fresh sample data.
5. Add to `docs/STATUS.md`:
   - The prerequisites: Node.js 24 or later, uv and Google Chrome.
   - The commands: `npm run setup`, `npm run dev`, `npm run seed` and `npm test`.
   - What was done.

The MVP is done when everything under Proof passes, and the product owner has checked the app by eye and signed it off.

## 3. Risks

Most serious first.

| Risk | What we do | Proven by |
|---|---|---|
| **Moving pipeline cards with the keyboard.** By default, dnd-kit picks a card up with Enter as well as Space. Its default arrow-key movement guesses positions from the layout, which goes wrong across columns that scroll. | Only Space picks a card up and drops it. Arrow keys move by position instead. The "Move to" menu is a second way to move a card. The pipeline is built in its own phase. | The keyboard tests in `pipeline.spec.ts` |
| **Mouse drags in tests.** A drag that Playwright does in a single step can be too fast for dnd-kit to register. | Drag with `page.mouse` in small steps. Check the result through the API and after a refresh, not by waiting a set time. | `pipeline.spec.ts` |
| **Stage rules applied differently on different paths.** R5, R6, R8, R9 and R11 apply to the form, dragging, the keyboard and the menu. | One function on the server applies them. The frontend only proposes values. | `test_deals.py`, `test_pipeline.py` |
| **The board's totals disagreeing with the server's.** | One rounding formula, tested in both Python and TypeScript with the same numbers. The server's reply replaces the cached copy. | `pipeline.test.ts`, `test_pipeline.py`, `dashboard.spec.ts` |
| **Cards jumping back after quick moves.** The reload after one move can arrive after the next card has landed. | Each move cancels pipeline reloads under way, and the pipeline is fetched again only once no move is waiting. | The two-quick-moves test in `pipeline.spec.ts` |
| **Deleted records coming back.** Seeding whenever the database is empty would bring the sample data back after the user deleted everything, breaking "every change is kept" (SC2). | Seed at start-up only when the database has no tables (a new file). Only `npm run seed` reseeds an existing database. | `test_startup.py` |
| **Dates.** The sample data is relative to today; the dashboard uses month windows; dates are local but timestamps are UTC. On the 1st of a month, deals won this month must have today as their close date, not a later date. | `clock.py` is the only clock. The sample data and the dashboard are tested on several fixed dates, including the 1st, the 31st, Jan 1 and Feb 29. | `test_seed.py`, `test_dashboard.py` |
| **Windows.** Inline environment variables don't work there. Windows may lock the database file, so it can't be deleted. Node may treat `localhost` as the IPv6 address. | Scripts set no variables inline. The seed command recreates the tables instead of deleting the file. Every server and the proxy use `127.0.0.1`. | Phase 1 on this Windows machine; `npm test` |
| **Leftover servers on Windows.** Stopping `npm run dev` with Ctrl+C can leave uvicorn's reload process running and holding port 8000, so the next start fails. | Phase 1 starts and stops `npm run dev` three times and checks the ports are free each time. If a process is left behind, `npm run dev` runs the backend without `--reload`, which only matters to developers, not to the salesperson. `docs/STATUS.md` says how to find and stop a leftover process. | The phase 1 check |
| **Tests changing the real data.** | There's no app at module level. Tests pass in their own database path. The end-to-end tests check that `/api/health` names the test database. | `test_startup.py`, `smoke.spec.ts` |
| **Speed with 1,000 deals on the board.** Won and Lost keep every closed deal. | Cards are memoized. Measure with `bulk.py`. If it's too slow, render long columns lazily as they scroll. | `test_speed.py`, the phase 6 check |
| **The server-down message.** When the backend is down, Vite's proxy replies with an error page instead of the request failing. | The client treats a failed request, or a 5xx reply without the API's JSON, as "server down". Queries retry first, so the message doesn't flash while the app starts. | `smoke.spec.ts` |
| **The app reaching the internet.** Loading fonts from Google would break offline use. | The fonts come from Fontsource. The end-to-end fixture fails any request that leaves the computer. | Every end-to-end test |
| **Contrast.** The brand's bright colors fail WCAG AA as text. | Text uses the spec's darker shades. axe checks every page. | `accessibility.spec.ts` |
| **The end-to-end tests sharing one database.** One test could depend on changes another made. | One worker, unique names, and tests change only records they created. | Running `npm run test:e2e` twice in a row |
| **The TypeScript types no longer matching the API.** | The type check, plus end-to-end tests on every route the screens use. | `npm run typecheck`, the end-to-end tests |
| **Search changing behavior on Postgres.** SQLite's `LIKE` ignores case, but Postgres's doesn't, so search would become case-sensitive after the move to Supabase. | Search uses `icontains`, which ignores case on both databases. | The case tests in `test_listing.py` |
| **Searching names with accents.** SQLite only ignores case for unaccented (ASCII) letters. | Accepted for the MVP. The sample data has no accents. | None |
| **The scope growing.** | The intent's "not in the MVP" list stands. New ideas go in `docs/STATUS.md`. | Review against the spec |

## 4. Proof

`npm test` runs all three sets of tests and fails if any test fails. Each phase also runs these checks:
- `uv run ruff check .`
- `uv run ruff format .`
- `npm run typecheck`

### Backend unit tests (pytest, `backend/tests/`)

Each test gets its own database in a temp folder, with today fixed at Thursday, Dec 17, 2026, unless the test says otherwise. `conftest.py` provides the test client and helpers that create organizations, contacts, deals and activities.

**`test_startup.py`**
- A new database file gets the tables and the sample data. A database that already has data isn't seeded again.
- A database whose records have all been deleted is still empty after a restart (SC2).
- A change made through the API is still there in a new app on the same file (SC2, restart).
- Foreign keys are on.
- `ACCOUNTABLE_DB` sets the path. Without it, the path is `data/accountable.db`, which the test checks without opening the file.
- `GET /api/health` replies with the database file name.

**`test_listing.py`**, run for organizations, contacts and deals in turn
- 25 rows a page, with `total`, `page` and `page_size`. Page 2 carries on where page 1 stopped, and a page past the end is empty.
- Search ignores case and matches any part of each searched field. `%` and `_` count as plain characters. The query is built with `icontains`, not `like`.
- Every sortable column sorts both ways, and ties keep a stable order. An unknown sort key gives a 422. The default sort is name, A to Z.

**`test_organizations.py`**
- It saves with only a name. No name, or a name over 200 characters, gives a 422 that names the field (R1).
- `acme.example` is accepted as a website.
- `GET` includes its contacts and deals. In the list, the contact count and the open-deal value leave closed deals out.
- With contacts or deals, `delete-check` lists them, and `DELETE` gives a 409 with the same list. Without them, it's deleted (R2).
- `options` returns up to 20 matches, sorted by name. An unknown id gives a 404.

**`test_contacts.py`**
- Name and an existing organization are required. A malformed email or an unknown status gives a 422. Status starts as lead (R1).
- The status filter works. The count for each status follows the search but ignores the status filter.
- Search covers the organization's name. `options` returns only the given organization's contacts.
- The main contact of any deal, open or closed, can't be deleted: a 409 that lists the deals (R2).
- Deleting a contact deletes their activities, and `delete-check` gives the number.
- Changing a contact's organization leaves their deals as they are (R4).
- Changing a status by hand adds no entry, and it can lower the status (R9).

**`test_deals.py`**
- Name, organization and main contact are required. A blank value saves as $0. A value or probability out of range gives a 422 (R1, concern 9).
- A main contact from another organization is refused when the deal is created, when its organization changes and when its contact changes (R4).
- Probability (R5, concern 8):
  - A new deal takes its stage's probability.
  - A stage change that doesn't include a probability takes the new stage's.
  - A stage change that includes one keeps it.
  - A probability set by hand lasts until the next stage change.
  - Won is always 100% and Lost always 0%. Any other value for them is refused.
- Close date (R6):
  - Moving to Won or Lost, from each stage, sets the close date to today, or keeps the date the form sent.
  - A closed deal's close date can't be cleared.
  - Reopening a deal keeps the date.
- Late (R7): an open deal with a close date before today is late. A deal isn't late if its date is today or later, if it has no date, or if it's closed.
- A stage change adds "Moved from Proposal to Negotiation". An edit that doesn't change the stage adds nothing (R8).
- Customer on Won (R9):
  - Won makes a main contact who's a lead or qualified into a customer, with the entry "Became a customer when Acme Annual Plan was won".
  - A contact who's already a customer gets no entry.
  - Reopening the deal doesn't lower the status.
- A new deal, or a deal moved to a new stage from a form, goes to the top of its column. Both columns are then numbered from 0 with no gaps (R11).
- `delete-check` counts the deal's activities. Deleting the deal removes them, including its stage-change entries (R2, R10).
- The list searches organization and main-contact names, sorts stages in stage order, and flags late deals.

**`test_pipeline.py`**
- `GET /api/pipeline` returns the six stages in order. Each has its deals in position order, with the fields a card needs.
- Moving a deal within its column puts it at the given index, renumbers the column and adds no entry (R8, R11).
- Moving a deal to another column:
  - sets the new stage
  - sets the stage's probability, replacing one set by hand
  - adds the timeline entry
  - renumbers both columns
- Moving a deal to Won sets its close date to today and makes the main contact a customer. Moving it back to an open stage keeps the date and the contact's status, and adds "Moved from Won to Proposal".
- An index past the end puts the deal last. A negative index or an unknown stage gives a 422. An unknown deal gives a 404.

**`test_activities.py`**
- A note, call or email can be logged on a contact or on a deal. Setting both, or neither, gives a 422.
- `stage_change` and `status_change` entries can't be created through the API.
- The description is required, `occurred_at` defaults to now, and the follow-up date is optional.
- Activities can be edited and marked done. A manual entry can be deleted.
- Editing or deleting an automatic entry gives a 409 (R10).

**`test_timelines.py`**
- A deal's timeline is its own activities, newest first (R12).
- A contact's timeline adds the activities of deals where they're the main contact, each with the deal's name and id, newest first.
- Changing a deal's main contact moves its entries to the new contact's timeline.
- A follow-up that isn't done and is dated before today is marked overdue.

**`test_dashboard.py`**, checked against figures worked out by hand
- The tiles:
  - the open pipeline's value and number of deals
  - expected revenue, rounded once
  - the value and number of deals won this month
  - the number of overdue follow-ups, and the number due from today to 7 days ahead
- 12 months, ending with this one, each with its won value and count. These are left out:
  - Lost deals
  - Won deals that closed before the 12 months
  - close dates after this month
- The funnel, stage by stage, as in concern 6: open deals at that stage or a later one, plus deals won in the last 12 months. Lost deals are left out.
- Follow-ups (R13): those not done and due up to 7 days ahead, oldest first, so overdue ones come first. Done follow-ups, later ones and activities without a follow-up date are left out.
- Recent activity: the 10 newest, including automatic entries, each with its record's name and id.
- The month window when today is Jan 1, 2027 and when it's Feb 29, 2028.
- After a deal moves to Won, the tiles, the months and the funnel include it (SC6).

**`test_seed.py`**
- The sizes match spec 9:
  - about 25 organizations in six or more industries
  - 2 to 5 contacts each, with every status used
  - about 70 deals: 2 to 4 won in each of the last 12 months, about 10 lost, and about 30 open closing within four months, 4 of them late
  - about 300 activities
- Every Won deal's main contact is a customer, with a status-change entry.
- Every main contact works at the deal's organization.
- Each deal has a stage-change entry for each stage it passed through.
- Follow-ups: 3 or 4 overdue, 2 due today, about 5 in the next 7 days, some later and some done.
- Emails are at `example.com`, and phone numbers are `555-01xx`.
- The names are the same every time, and the dates move with today. The test seeds on two different dates to check.
- The data is still valid when seeded on the 1st and 31st of a month, on Jan 1 and on Feb 29: no Won deal closes after today.
- `seed.main()` puts a changed database back to the sample data.

**`test_speed.py`** (marked `slow`; run it with `uv run pytest -m slow`)
- With 1,000 organizations, 1,000 contacts, 1,000 deals and 10,000 activities from `bulk.py` (spec 11):
  - Every list page, search, sort and record page takes under 0.5 seconds.
  - The dashboard and the pipeline each take under 1 second.

### Frontend unit tests (Vitest, beside the code)

- **`lib/format.test.ts`**
  - Money: `$12,500` and `$0`.
  - Short money: `$950`, `$12.5k`, `$100k`, `$1.2M`.
  - Dates and times: `Dec 17, 2026`; `Dec 17` in the current year; `2:30 PM`.
  - Relative times: "2 hours ago", then a date once it's more than a week old.
  - Due labels: "3 days overdue", "1 day overdue", "Today", "Mon, Dec 22".
  - Percentages: `40%`.
- **`lib/dealForm.test.ts`** (R5, R6)
  - A new stage fills in its probability.
  - A probability typed by hand stays until the stage changes again.
  - Won and Lost fill in today's date and lock the probability at 100% and 0%.
  - Going from Won to Lost fills in today's date again.
  - Reopening a deal unlocks the probability and keeps the date.
- **`lib/pipeline.test.ts`**
  - `moveCard` moves a card within a column, to another column, into an empty column and to the end. It leaves the original unchanged, so a refused move can be undone.
  - The column and board totals count only open deals. Closed columns show their value only.
  - Expected revenue, worked out from the same numbers as `test_pipeline.py`, gives the same result.
- **`lib/chartData.test.ts`**
  - 12 month labels, with the year on the first month and on January.
  - Months with no deals won show zero.
  - Funnel bar widths are relative to the largest bar.
- **`lib/tableState.test.ts`**
  - Search, sort, order, page and status are read from the address and written back to it.
  - A new search goes back to page 1.
- **`forms/DealForm.test.tsx`**
  - The contact list is empty until an organization is chosen, then shows only that organization's contacts.
  - Changing the organization clears the contact.
  - When required fields are missing, each shows a "Required" message under it, and focus moves to the first.
  - The server's 422 messages appear under their fields.
- **`components/DataTable.test.tsx`**
  - A search that finds nothing shows "No contacts match "acme"." with a button that clears the search.
  - An empty table says so and offers the Add button.
  - Headings sort when clicked or when Enter is pressed, and set `aria-sort`.

### End-to-end tests (Playwright, `e2e/`)

Every test fails on a console error or on a request that leaves the computer.

**`smoke.spec.ts`** (SC1)
- `/` shows the dashboard with sample figures.
- Each navigation link opens its page with sample rows, and each page has one heading.
- `/api/health` names the test database.
- With `/api` cut off, the server-down message appears.

**`organizations.spec.ts`** (SC2, SC3)
- Add an organization; the required-field message appears first if the name is missing.
- Find it by searching. Sort by a heading, both with the mouse and with Enter.
- Edit it, refresh, and the change is still there.
- An organization with contacts can't be deleted, and the dialog lists them as links. An empty one is deleted after the confirm.
- Its page lists its contacts and deals, and "Add contact" there starts with the organization filled in.
- Back returns to the same search, sort and page.

**`contacts.spec.ts`** (SC2, SC3)
- Add a lead.
- The status filter shows its counts and filters the table. Search and sort work.
- Edit a contact.
- A deal's main contact can't be deleted, and the dialog lists the deals. Another contact is deleted, with the message "This also deletes 2 activities."
- A contact's page links to the organization, and shows their deals and timeline.

**`deals.spec.ts`** (SC2, SC3, SC4)
- Add a deal. The contact list shows only the chosen organization's contacts.
- Changing the stage updates the probability. Won fills in today's date and locks the probability.
- A late sample deal shows the Late badge, both in the table and on its page.
- Deleting a deal shows how many activities go with it.
- After a refresh, every change is still there.

**`activities.spec.ts`** (SC5)
- Log a note with a follow-up on a contact, and see it at the top of their timeline.
- Log a call on a deal, and see it on the main contact's timeline with the deal's name.
- Edit a manual entry, and delete it after the confirm.
- A stage change made in the form appears as "Moved from … to …", with the "Automatic" label and no buttons.

**`pipeline.spec.ts`** (SC4)
- Drag a card to another column with the mouse, with the server's reply held back:
  - The totals change before the reply.
  - The deals list shows the new stage and probability.
  - The timeline shows the entry.
- Drag a card within its column, refresh, and it stays where it was dropped.
- Drag two cards one straight after the other, with the first reply held back. Neither card jumps back, and both are where they were dropped after a refresh.
- With Tab, Space and the arrow keys, move a card and drop it with Space; the announcement is read out. Start moving another and cancel with Escape.
- Move a card with "Move to" in its menu.
- "Add deal" in a column starts the deal at that stage, at the top of the column.
- Drag a card to Won: the close date becomes today and the main contact becomes a customer. Then drag it back to an open stage.
- A late card shows the Late badge.
- A refused move, made to fail on purpose, puts the card back and shows a message.

**`dashboard.spec.ts`** (SC6)
- The tiles, months and funnel match `/api/dashboard`. The open pipeline matches the sum of the open deals in `/api/pipeline`.
- Hovering over a month or a bar shows the exact figure, and "Show table" shows the same numbers.
- Mark a deal won, and Won this month, revenue and the funnel all change.
- Log a follow-up for tomorrow and it's listed. Tick it done and it leaves the list.
- Overdue follow-ups come first, labelled "days overdue".

**`accessibility.spec.ts`** (SC7)
- axe finds no WCAG 2 AA violations on any page, on an open form or on a delete dialog.
- The skip link is the first thing Tab reaches.
- Focus is visible on links, buttons, fields, headings and cards.
- A dialog keeps focus inside it, and gives focus back when it closes.
- A deal can be added and moved on the pipeline with the keyboard alone.
- With reduced motion switched on, nothing animates.

### Success criteria and their proof

| Criterion | Proof |
|---|---|
| SC1 Setup, start and sample data | `smoke.spec.ts`; `test_startup.py`, `test_seed.py`; following `docs/STATUS.md` in phase 6 |
| SC2 Add, find, sort, edit, delete, keep changes, reset | The `organizations`, `contacts` and `deals` specs; `test_listing.py`; restart in `test_startup.py`; reset in `test_seed.py` |
| SC3 Status filter and linked records | `contacts.spec.ts`, `organizations.spec.ts`; `test_contacts.py` |
| SC4 Pipeline | `pipeline.spec.ts`; `test_pipeline.py`, `test_deals.py`; `pipeline.test.ts` |
| SC5 Activities and timelines | `activities.spec.ts`; `test_activities.py`, `test_timelines.py` |
| SC6 Dashboard figures | `dashboard.spec.ts`; `test_dashboard.py` |
| SC7 Brand, charts, keyboard and contrast | `accessibility.spec.ts`; the mockup comparison in phase 6 |
| SC8 Used end to end in Chrome | The phase 6 walkthrough, with screenshots in `docs/screenshots/` and no console errors; then the product owner's sign-off |
