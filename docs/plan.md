# Plan: building the Accountable MVP

This plan builds what `docs/intent.md` describes, as specified in `docs/spec.md`, with the chosen design in `docs/mockups/d-dashboard.png` and `d-pipeline.png`. Requirement numbers (R1.4 and so on) refer to the spec. The repo has no app code yet, so almost every file is new.

## 1. Files that change

### Root

| File | Purpose |
|---|---|
| `package.json` | npm workspaces (`frontend`), root dev dependencies (`concurrently`, `@playwright/test`), and the scripts `dev`, `test`, `seed` plus `test:backend`, `test:frontend`, `test:e2e`. `predev` runs `uv sync` (concern 6). |
| `package-lock.json` | Created by npm. |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12 project: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`; dev group `pytest`, `httpx`. Created with `uv add`. |
| `playwright.config.ts` | End-to-end config: installed Chrome (`channel: "chrome"`), one worker, and `webServer` entries that start a test backend on port 8001 with its own database and a test frontend on port 5174. |
| `.gitignore` | Add `data/`. |

### Backend (`backend/`)

| File | Purpose |
|---|---|
| `backend/__init__.py`, `backend/app/__init__.py` | Packages. |
| `backend/app/config.py` | Settings from the environment: `ACCOUNTABLE_DB` (default `data/accountable.db`), `ACCOUNTABLE_TODAY` (tests only, fixes the seed's "today"), `ACCOUNTABLE_TEST` (turns on the test reset route). |
| `backend/app/db.py` | Engine, `PRAGMA foreign_keys=ON` on every connection, create-if-missing, and seed when new (R7.1). |
| `backend/app/tables.py` | SQLAlchemy Core tables, foreign keys with `ON DELETE` rules, and check constraints, as in the spec's data model. |
| `backend/app/schemas.py` | Pydantic models for requests and responses, with field validation (R1.1 to R1.6). |
| `backend/app/stages.py` | Stage list, order, default probabilities, open and closed sets (R1.4). |
| `backend/app/rules.py` | The one home for business rules: the probability reset and the hand-set exception (concern 8), the close date on Won or Lost (R1.5), recording stage changes (R1.7), the main contact belonging to the deal's organization (concern 7), positions (R5.7), lateness. |
| `backend/app/queries.py` | Read queries: lists with counts and open value, delete impact (R3.1), merged timelines (R4.4), recent activity (R6.7). |
| `backend/app/dashboard.py` | Every dashboard figure (R6.1 to R6.7), including the funnel's "reached" logic (concern 11) and monthly series for this year and last. |
| `backend/app/routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`, `testing.py` | The JSON API from the spec, under `/api`. `testing.py` adds `POST /api/test/reset`, mounted only when `ACCOUNTABLE_TEST=1`. |
| `backend/app/main.py` | FastAPI app, routers, startup database check. |
| `backend/app/seed_data.py` | Fixed sample records: names, companies, industries, descriptions, and each deal's stage path. |
| `backend/app/seed.py` | Builds the database from `seed_data.py` with every date relative to "today" (R7.3, R7.4). Runs as `uv run python -m backend.app.seed` for `npm run seed`. |
| `backend/tests/conftest.py` | A fresh temporary database per test, a fixed "today", and an `httpx` test client. |
| `backend/tests/test_*.py` | See Proof. |

### Frontend (`frontend/`)

| File | Purpose |
|---|---|
| `frontend/package.json` | React, Vite, TypeScript, `react-router-dom`, `@tanstack/react-query`, `@tanstack/react-table`, `recharts`, `@dnd-kit/core`, `@dnd-kit/sortable`, `date-fns`, the three Fontsource packages (concern 1). Dev: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`. |
| `frontend/index.html`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts` | App shell. The Vite proxy sends `/api` to `API_URL` (default `http://127.0.0.1:8000`) so the tests can point it at port 8001. |
| `frontend/src/main.tsx`, `App.tsx` | Fonts, query client, router with the eight routes. |
| `frontend/src/styles/tokens.css`, `global.css` | Design tokens from the spec on `:root`, base type, panels. |
| `frontend/src/lib/api.ts` | Typed fetch wrapper and the API's types. |
| `frontend/src/lib/hooks.ts` | TanStack Query hooks for each resource, refreshing after saves. |
| `frontend/src/lib/format.ts` | Money (`$48,000`, `$48k`), percentages, dates. |
| `frontend/src/lib/dates.ts` | Local "today" (concern 14), late, overdue, days late, This week and Next week buckets. |
| `frontend/src/lib/position.ts` | Position between neighbours (R5.7). |
| `frontend/src/lib/stages.ts` | Stage names, colors, probabilities, matching the backend. |
| `frontend/src/components/` | `TopBar`, `PageHeader`, `DataTable` (search, sort, row actions), `SidePanel`, `ConfirmDialog`, `Toast`, `Badge`, `Avatar`, `ServerBanner`, `EmptyState`. |
| `frontend/src/forms/` | `OrganizationForm`, `ContactForm` (organization-change warning), `DealForm` (stage presets probability; main contact limited to the organization), `ActivityForm`. |
| `frontend/src/timeline/Timeline.tsx` | Merged activities and stage changes, done checkbox, edit and delete (R4.4, R4.5). |
| `frontend/src/pages/` | `Dashboard`, `Pipeline`, `Organizations`, `OrganizationPage`, `Contacts`, `ContactPage`, `Deals`, `DealPage`. |
| `frontend/src/dashboard/` | `KpiTiles`, `PipelineBand`, `SalesFunnel`, `RevenueChart`, `ClosedChart`, `FollowUps`, `RecentActivity`. |
| `frontend/src/pipeline/` | `Board`, `Column`, `DealCard`, `ClosedZone`. |
| `frontend/src/**/*.test.ts(x)` | See Proof. |

### End-to-end (`e2e/`)

| File | Purpose |
|---|---|
| `e2e/fixtures.ts` | Resets the test database before each test, and fails any test that logs a browser console error. |
| `e2e/*.spec.ts` | See Proof. |

### Docs

| File | Change |
|---|---|
| `docs/STATUS.md` | How to run (`npm install`, then `npm run dev`), test and reset; what's done. Updated at the end of each phase. |
| `docs/spec.md` | Only if building shows a gap; any change is noted in STATUS. |

`README.md` stays as it is.

## 2. Order of work

Each phase ends with `npm test` passing and is a commit point. Phases build from the data up, so every screen is built on rules that are already tested.

### Phase 0: Skeleton and the one command

1. Root `package.json` with workspaces and scripts; `uv init` and `uv add` for the backend; Vite React TypeScript app in `frontend/`.
2. FastAPI app with `GET /api/health`; Vite proxy; a placeholder page that calls it.
3. Vitest, pytest and Playwright set up, each with one trivial test, and `npm test` running all three.
4. Playwright's `webServer` starting the test backend and frontend on their own ports and database.

Done when `npm install && npm run dev` opens a page that reaches the backend on a clean clone, and `npm test` passes.

### Phase 1: Data, rules and sample data

1. Tables, engine, foreign keys, constraints.
2. `stages.py` and `rules.py`.
3. `seed_data.py` and `seed.py`, with stage history and relative dates. `npm run seed` works.
4. Backend tests for every rule and the seed.

### Phase 2: The API

1. Organizations, contacts, deals and activities CRUD with validation.
2. `POST /deals/{id}/move`, `delete-impact` routes, timelines.
3. `GET /dashboard` with every figure, for a given `today`.
4. Test reset route behind `ACCOUNTABLE_TEST`.
5. Backend tests for each route and each dashboard figure against a small known dataset.

### Phase 3: Frontend foundation

1. Tokens, fonts, global styles, `TopBar`, router and empty pages.
2. `api.ts`, `hooks.ts`, `format.ts`, `dates.ts`, `position.ts`, `stages.ts`, with unit tests.
3. Shared components: `DataTable`, `SidePanel`, `ConfirmDialog`, `Toast`, `Badge`, `Avatar`, `ServerBanner`, `EmptyState`, with unit tests.

### Phase 4: Tables, forms and record pages

1. Organizations table, form and page.
2. Contacts table with status filter, form and page.
3. Deals table with stage filter and late badges, form and page.
4. Delete confirmations with the impact text (R3).
5. Timeline, activity logging, editing, deleting and marking done.
6. End-to-end tests for these.

### Phase 5: Pipeline board

1. Columns and cards from the deals list, ordered by position.
2. Drag between and within columns with dnd-kit, an optimistic update and a rollback on failure (R5.4, R5.5).
3. Won and Lost zones (R5.8), totals and late figures in the header (R5.2).
4. "Add deal to Proposal" at each column foot (R5.6).
5. Unit and end-to-end tests.

### Phase 6: Dashboard

1. `KpiTiles`, `PipelineBand`.
2. `SalesFunnel` (top-down trapezoids, R6.3).
3. `RevenueChart`, `ClosedChart` with Recharts.
4. `FollowUps` with tabs and done checkboxes, `RecentActivity`.
5. Unit and end-to-end tests.

### Phase 7: Finish and prove

1. Screenshots of every page with Playwright, compared with mockup D by eye, and fixes.
2. Empty and error states (backend stopped, empty search, empty column).
3. A full walk-through in Chrome, following success criteria 1 to 8 in the intent, with the console open.
4. `docs/STATUS.md` updated with how to run, test and reset.

## 3. Risk

| Risk | What could go wrong | How the plan handles it |
|---|---|---|
| Drag and drop | Dropping within a column, or into an empty column, lands in the wrong place, or flickers back after the save. | dnd-kit's sortable preset with one shared drag context; positions computed in one tested function; optimistic cache update with rollback; end-to-end tests that drag with the mouse and then reload. |
| Probability rules | The board, the form and the Deals table disagree on probability, close date or stage history. | All stage changes go through `rules.py`, used by both `PATCH /deals/{id}` and `/move`. Backend tests cover each path. |
| Dates and "today" | Late and overdue flip near midnight, or tests break as the real date moves. | Dates stored without times; the frontend sends its local `today`; tests fix "today" with `ACCOUNTABLE_TODAY` in the backend and Playwright's clock in the browser. |
| Funnel figures | "Reached" is computed wrongly for lost or reopened deals. | Concern 11's rule as one function, tested on hand-built stage histories. |
| Recharts funnel shape | Recharts' funnel may not produce the labelled top-down trapezoids with side notes. | Try Recharts' `FunnelChart` first; if it can't match the mockup, draw the five trapezoids as a small SVG component, which is simple and fully tested. |
| End-to-end tests touch real data | Tests change the user's own database. | Tests use their own database file and ports, and reset it through a route that exists only in test mode. |
| Flaky end-to-end tests | Timing problems with servers starting or charts rendering. | `webServer` waits for `/api/health`; tests wait on visible text, not timeouts; one worker. |
| Windows | Scripts that use shell syntax fail on Windows. | Only `npm`, `uv` and `concurrently` in scripts; paths built with `pathlib`; environment variables set in config files, not in the script lines. |
| First run | `uv` missing, or Chrome missing for tests. | STATUS lists both prerequisites. `npm run dev` fails with a clear message if `uv` isn't found. |
| Offline | A font or library loads from the internet. | Fontsource bundles the fonts; the phase 7 walk-through runs with the network off. |
| Scope creep | Adding extras from earlier mockups or ideas. | Build only what the spec lists; anything else goes to STATUS as a suggestion. |

## 4. Proof

`npm test` runs all three suites and fails if any test fails. The app isn't called done until phase 7's walk-through has also been done in a real browser (success criterion 8).

### Backend unit tests (pytest, `backend/tests/`)

- `test_stages.py`: stage order; default probabilities 10, 25, 50, 75, 100, 0; open and closed sets.
- `test_rules.py`:
  - a new deal takes its stage's probability;
  - a stage change resets probability;
  - a hand-set probability is kept until the stage changes;
  - a probability typed in the same save as a stage change wins;
  - moving to Won or Lost sets the close date to today;
  - reopening keeps the date and the deal shows as late;
  - every stage change records from and to stages; a new deal records none;
  - lateness for open deals only.
- `test_organizations.py`: create, read, update, delete; name required and unique ignoring case; list counts and open value; delete impact counts; deleting deletes deals, their activities and stage changes, and unlinks contacts.
- `test_contacts.py`: CRUD; name required; email format; status filter; changing organization removes them as main contact on the old organization's deals; deleting deletes activities and clears main contact on deals.
- `test_deals.py`: CRUD; organization required; main contact must belong to the organization; changing organization clears a main contact from elsewhere; expected revenue rounding; deleting removes activities and stage changes.
- `test_move.py`: move between columns changes stage, probability and position in one transaction; move within a column changes only position; drop at top, middle, bottom and into an empty column; a new deal goes to the bottom.
- `test_activities.py`: exactly one of contact or deal; edit; mark done; delete.
- `test_timeline.py`: newest first; stage changes merged in; a contact's timeline includes activities on deals where they're main contact, and follows a change of main contact.
- `test_dashboard.py`, on a small dataset built in the test:
  - each headline figure;
  - monthly won revenue and counts for this year and last;
  - monthly lost counts;
  - funnel reached value and counts, including lost and reopened deals;
  - move-on percentages and the overall win share;
  - follow-up buckets (overdue, this week, next week);
  - recent activity order and limit.
- `test_seed.py`:
  - counts close to R7.3;
  - every stage and status present;
  - late deals, overdue and upcoming follow-ups present;
  - won deals in each month of this year so far;
  - dates move with `today`;
  - the same records every run.
- `test_persistence.py`: a change is still there after the engine is disposed and reopened (stands in for a restart); a new database file is seeded; an existing one is not.

### Frontend unit tests (Vitest, `frontend/src/`)

- `lib/format.test.ts`: money in full and short form, percentages, dates.
- `lib/dates.test.ts`: late, overdue, days late, This week and Next week buckets, around month and year ends.
- `lib/position.test.ts`: between two cards, at the top, at the bottom, in an empty column.
- `lib/stages.test.ts`: matches the backend's probabilities and order.
- `components/DataTable.test.tsx`: search filters as you type, case-insensitive; clicking a heading sorts and reverses; the empty search message clears.
- `components/ConfirmDialog.test.tsx`: shows the impact text; Cancel does nothing; Delete calls back.
- `forms/DealForm.test.tsx`: choosing a stage presets probability; main contact list limited to the organization; required fields.
- `forms/ContactForm.test.tsx`: the organization-change warning appears when it would remove them as main contact.
- `pipeline/Board.test.tsx`: column totals and open totals from a deals list; Won and Lost left out of open totals; late cards marked.
- `dashboard/SalesFunnel.test.tsx`: five layers in order, widths shrink, labels and percentages shown.
- `dashboard/FollowUps.test.tsx`: tabs and counts; ticking calls the API and removes the row.

### End-to-end tests (Playwright, `e2e/`, mapped to the intent's success criteria)

- `smoke.spec.ts` (criterion 1): the app opens on the dashboard; each of the five sections loads with sample data; no console errors.
- `organizations.spec.ts` (2, 3):
  - add, search, sort, edit and delete an organization;
  - the delete confirmation states what happens to linked records;
  - the organization's page lists its contacts and deals.
- `contacts.spec.ts` (2, 3):
  - add a lead, a qualified contact and a customer;
  - filter by status;
  - edit and delete;
  - the contact's page shows their organization and timeline.
- `deals.spec.ts` (2, 3):
  - add, search, sort, edit and delete a deal;
  - late deals show the badge;
  - the deal's page shows its details.
- `pipeline.spec.ts` (4):
  - drag a deal to the next column: its stage and probability change in the Deals table, and the totals change at once;
  - drag within a column and reload: the order is kept;
  - drop on Won: it closes with today's date and leaves the open totals;
  - add a deal in a column: it starts at that stage;
  - late cards stand out.
- `activities.spec.ts` (5):
  - log a note on a contact and a call with a follow-up on a deal; they appear newest first;
  - a deal's activity shows on its main contact's timeline;
  - a stage change appears as "Moved from X to Y";
  - the follow-up appears on the dashboard and goes once marked done there or in a timeline.
- `dashboard.spec.ts` (6, 7):
  - the figures match the seeded data;
  - marking a deal won updates Won this year, the win rate and the funnel;
  - a new follow-up appears;
  - the line chart, bar chart, pipeline band and funnel render.
- `persistence.spec.ts` (2): changes survive a reload; the test reset brings back the sample data.

### Checks by hand (phase 7)

- `npm run seed` resets the data. Restarting `npm run dev` keeps every change.
- Every page is screenshotted and compared with mockup D and the brand.
- A full walk-through in Chrome as a salesperson, with the console open and the network off.
