# Plan: the Accountable MVP

This plan turns `docs/spec.md` into a sequence of work. It follows the spec's requirement IDs (R1.1, R7.4 …) and concern numbers (written C1–C27). Each phase lists the IDs it covers, and the traceability matrix at the end of Proof maps every ID to its phase and tests. Where this plan and the spec disagree, the spec wins and this plan gets fixed. Where the spec and the intent disagree, the intent wins.

The repository has no application code yet: everything below is new, except `docs/STATUS.md`, which gets updated at the end of each phase. `README.md` is the course's own guide and stays as it is.

## Files that change

### Root

| File | Change |
|---|---|
| `package.json` | New. npm workspace with `frontend/`. Scripts: `dev`, `seed`, `test`, `test:frontend`, `test:backend`, `test:e2e`, and `predev`/`preseed`/`pretest` hooks that run the setup check. Dev dependencies: `concurrently`, `@playwright/test`. `engines.node >= 24`. |
| `package-lock.json` | New, generated. |
| `pyproject.toml`, `uv.lock` | New. Python 3.12. FastAPI, uvicorn, SQLAlchemy, Pydantic. No `email-validator`: the email rule is the spec's own simple rule, written once on each side. Dev: pytest, httpx2 (the HTTP client Starlette's TestClient imports). |
| `.python-version` | New, `3.12`, so uv picks the right interpreter. |
| `scripts/setup.mjs` | New. Plain Node (built-in modules only, so it runs before `npm install`). Checks Node ≥ 24 and that `uv` is on the PATH, failing with a plain message and the installer link if either is missing (concern 12). Runs `npm install` if `node_modules` is missing or `package-lock.json` has changed since the last install, launched as `process.execPath` with `process.env.npm_execpath` (a plain `spawn("npm")` fails on Windows with current Node). Python needs no step here: `uv run` syncs the environment from `uv.lock` before it runs anything, so new Python dependencies are picked up too. |
| `scripts/test.mjs` | New. Runs the frontend, backend and end-to-end suites in turn, runs all three even if one fails, prints a summary and exits non-zero if any failed (R1.6). |
| `playwright.config.ts` | New. `channel: "chrome"` (installed Chrome), one worker, `webServer` entries that start uvicorn and Vite on fixed test ports (8765 and 5175, away from the dev defaults) with `ACCOUNTABLE_DB` at a fixed path, `test-results/e2e.db` (already git-ignored), and `ACCOUNTABLE_NOW` set to a fixed local date and time (an afternoon, so the greeting is stable). Playwright loads the config again in each worker, so nothing in it is random: every process sees the same database path and ports. |
| `.gitignore` | No change needed: `*.db`, `test-results/`, `.venv/` and `node_modules/` are already ignored. |

### Backend (`backend/`)

Grouped by domain, following the spec's repository layout and concern 20: a small `core/` that every domain uses, and `crm/` for the MVP, with one module per feature.

| File | Change |
|---|---|
| `backend/__init__.py`, `backend/app/__init__.py` | New, empty. |
| `backend/app/main.py` | Builds the FastAPI app, includes the CRM router under `/api`, `GET /api/health` returning the server's `now()` (the e2e fixture starts the browser clock from it), startup checks whether the database file exists, creates tables, and seeds only if the file was new (R1.2). An existing file is never refilled, even with no records in it. |
| `backend/app/core/config.py` | Reads `ACCOUNTABLE_DB` (default `data/accountable.db`, directory created if missing) and the test-only `ACCOUNTABLE_NOW`. |
| `backend/app/core/clock.py` | `today()` and `now()`: local date and date-time (C11). In tests, `ACCOUNTABLE_NOW` sets the moment the clock starts from, and it runs on from there, so timestamps made during a test stay in order. Every date rule calls these, never `date.today()` directly. |
| `backend/app/core/db.py` | Engine, `PRAGMA foreign_keys=ON` and a busy timeout on every connection, and SQLAlchemy's pysqlite recipe so every transaction starts with `BEGIN IMMEDIATE` (spec data model): seeding is atomic, moves read and renumber in one transaction, and a second writer waits instead of failing; the shared `metadata`, a `connection()` dependency that opens a transaction per request. No tables: each domain declares its own. |
| `backend/app/core/validators.py` | Reusable Pydantic field types for email, website (normalised to `https://`), phone, and whole numbers in a range (R5.5). |
| `backend/app/core/errors.py` | One 422 shape for every validation failure, with a plain message per field (R5.4). |
| `backend/app/crm/__init__.py` | The CRM router, including each feature module's router. |
| `backend/app/crm/tables.py` | The five CRM tables from the spec's data model, on `core.db.metadata`. |
| `backend/app/crm/stages.py` | Stage constants: key, label, usual probability, open or closed, order. |
| `backend/app/crm/records.py` | `find`, `get_or_404` and `require_exists`: the record lookups every feature module makes (`find` treats an id beyond SQLite's range as missing; 404 for a missing record, a field error for a link to one). Three functions, not a generic CRUD layer. |
| `backend/app/crm/organizations.py` | Organization models (full save), queries and routes: CRUD, list with counts and open value, delete preview, timeline. |
| `backend/app/crm/contacts.py` | Same for contacts: list with organization name; full-save model requires email and organization (R5.3). |
| `backend/app/crm/deals.py` | Same for deals: list with names and expected revenue; full-save and quick-change models (C4); `POST /deals/{id}/move` (C18). A new deal, from any screen, goes to the top of its stage's column (R7.7). |
| `backend/app/crm/activities.py` | Activity models, create, update, delete, `PATCH …/follow-up`. |
| `backend/app/crm/pipeline.py` | One stage-move function used by both `move` and `PUT /deals/{id}`: probability, close date on Won/Lost, lost reason, stage-change record, position renumbering; a stage change made without a drag (form, stage selector, reopening) puts the card at the top of its new column. `move` sets the usual probability and, for Won or Lost, today's close date; `PUT` keeps the probability and close date the form sent (R7.3–R7.5, R7.8, C16, C19, C21, C23). No routes. |
| `backend/app/crm/deleting.py` | Delete previews and deletes for organizations, contacts and deals, in one transaction (R9). Deleting a deal also renumbers the rest of its column (R7.8). Called by the three feature modules' routes. |
| `backend/app/crm/timelines.py` | Contact, deal and organization timelines, de-duplicated (R6.5). Called by the three feature modules' routes. |
| `backend/app/crm/search.py` | `GET /api/search?q=`, up to 5 per kind (R8). |
| `backend/app/crm/dashboard.py` | `GET /api/dashboard`: every dashboard figure, including the 12-month series and the funnel (R10, C7). |
| `backend/app/crm/seed.py` | Sample data with a fixed random seed, dates relative to `today()` (R11). `python -m backend.app.crm.seed` drops and re-creates every CRM table inside the existing file and reloads, in one transaction, for `npm run seed` (R1.3). Because it re-creates the tables, it also picks up schema changes during the MVP. |
| `backend/tests/conftest.py` | Temporary database per test, fixed `today`, a `TestClient`, small factory helpers. |
| `backend/tests/core/`, `backend/tests/crm/` | Test modules mirroring `app/`. See Proof. |

### Frontend (`frontend/`)

Grouped by feature, following the spec's repository layout and concern 20: `app/` (the shell) uses `features/`, which use `shared/`. `shared/` never imports a feature.

| File | Change |
|---|---|
| `frontend/package.json` | React, React DOM, React Router, TanStack Query, TanStack Table, React Hook Form, Zod, `@hookform/resolvers`, Radix UI primitives, dnd-kit, Recharts, date-fns, lucide-react, Sonner, the three `@fontsource` packages. Dev: Vite, TypeScript, Vitest, Testing Library, jsdom. |
| `frontend/vite.config.ts` | Proxy `/api` to the backend; target port from an environment variable so the e2e run can use spare ports. Vitest config picking up `src/**/*.test.ts(x)`. |
| `frontend/tsconfig.json`, `frontend/index.html` | New. |
| `frontend/src/main.tsx` | Mounts the app, font imports. |
| `frontend/src/app/` | `App.tsx` (query client, router, toaster), `routes.tsx`, `Shell.tsx`, `TopBar.tsx` (wordmark, tabs, global search), `NotFound.tsx`. |
| `frontend/src/styles/tokens.css`, `global.css` | The color, type, spacing and radius tokens from the spec's visual design. |
| `frontend/src/shared/api.ts` | Typed fetch wrapper; turns a 422 into per-field errors; `refetchAfterChange()`, which invalidates every active query after a save, move or delete, so every screen agrees without a central list of query keys. After a delete, the caller navigates away and removes the deleted record's own queries first, so nothing refetches a record that's gone (a 404 would log a console error). |
| `frontend/src/shared/format.ts` | Money (full and compact), dates (`Dec 26, 2026`, Today, Yesterday, Tomorrow), `mailto:` links. |
| `frontend/src/shared/forms.ts` | `showServerError`: puts a 422's messages next to the form's fields, or a toast for anything else. |
| `frontend/src/shared/DeleteDialog.tsx` | Loads a record's delete preview and deletes it, around `ConfirmDeleteDialog` (R9). |
| `frontend/src/shared/validators.ts` | Zod rules for email, website and phone, matching `core/validators.py`. |
| `frontend/src/shared/DataTable.tsx` | TanStack Table with search, sort, filters, count, row actions, URL state (R3). |
| `frontend/src/shared/ui/` | `Button`, `Badge`, `SplitBar`, `Dialog`, `ConfirmDeleteDialog`, `Field`, `Skeleton`, `EmptyState` (with `ErrorPanel`), `PageTitle`, `Record` (record page header, facts, panels and rows). |
| `frontend/src/features/organizations/` | `api.ts` (types and query hooks), `schema.ts` (Zod), `OrganizationsPage.tsx`, `OrganizationPage.tsx`, `OrganizationForm.tsx`, `OrgLink.tsx`. |
| `frontend/src/features/contacts/` | `api.ts`, `schema.ts`, `ContactsPage.tsx`, `ContactPage.tsx`, `ContactForm.tsx`, `StatusBadge.tsx`, `ContactLink.tsx`. |
| `frontend/src/features/deals/` | `api.ts`, `schema.ts`, `stages.ts` (mirroring the backend, plus colors), `DealsPage.tsx`, `DealPage.tsx`, `DealForm.tsx`, `LostReasonDialog.tsx`, `StageBadge.tsx`, `LateBadge.tsx`. |
| `frontend/src/features/activities/` | `api.ts`, `schema.ts`, `ActivityForm.tsx`, `Timeline.tsx`, `TimelineEntry.tsx`, `FollowUpCheckbox.tsx`, `dealPicker.ts` (C5). |
| `frontend/src/features/pipeline/` | `PipelinePage.tsx`, `PipelineBoard.tsx`, `Column.tsx`, `ClosedColumn.tsx`, `DealCard.tsx`, `BoardSummary.tsx`, `board.ts` (pure functions: totals, optimistic move, rollback, the 90-day Closed filter), `keyboard.ts` (dnd-kit keyboard coordinate getter for moves between and within columns, C22). Uses the deals feature's API hooks. Board moves share one mutation scope so they run one at a time in order, and the board refetches only when the last pending move settles. |
| `frontend/src/features/dashboard/` | `api.ts`, `DashboardPage.tsx`, `headline.ts` (R10.0), `charts/` (`RevenueLine`, `WonLostBars`, `Funnel`, `Sparkline`, `ChartTooltip`), `FollowUps.tsx`, `RecentActivity.tsx`, `HeadlineTiles.tsx`. |
| `frontend/src/features/search/` | `api.ts`, `GlobalSearch.tsx` (R8). |
| `frontend/src/**/*.test.ts(x)` | Unit tests beside the file they test. See Proof. |

### End to end (`e2e/`)

| File | Change |
|---|---|
| `e2e/fixtures.ts` | Fails a test on any console error or warning or page error, except the failed responses a test declares it expects (for example the move rejected on purpose in `sc4`, which Chrome logs as "Failed to load resource"); fails on any request to a host other than localhost (R1.5); reads the server's current time from `GET /api/health` and starts the browser clock there, letting it run (Playwright's clock API), so the browser and server agree on today and the time of day even late in the run; reseeds the database before each test. |
| `e2e/helpers.ts` | Shared steps: open a section, fill a form, confirm a delete, drag a card. The drag helper uses `mouse.down`, `mouse.move` in ten or more steps and `mouse.up`, then waits for the drop to settle, because dnd-kit's pointer sensor needs an activation distance and a stream of moves that `locator.dragTo` doesn't send. |
| `e2e/*.spec.ts` | See Proof. |

### Docs

| File | Change |
|---|---|
| `docs/plan.md` | This file. |
| `docs/STATUS.md` | Updated at the end of every phase: what's done, how to install Node and uv, the three commands. |
| `docs/spec.md` | Already updated with concerns 16 to 24, the decisions this plan and its review raised, including the domain-based code layout (C20). Fixed again if building finds another gap. |

## Order of work

Each phase ends with its tests passing under `npm test`, a look at the result in a browser where there is something to see, a commit, and an update to `docs/STATUS.md`. End-to-end specs are written in the phase that builds the feature, not saved for the end. A spec that spans several screens grows phase by phase: `sc1` starts in Phase 4 with the shell and tabs, and each later phase adds the checks for the screen it builds, so `sc1` is complete in Phase 8. `sc5` is written in Phase 6 and gains its dashboard checks (recent activity, marking a follow-up done there) in Phase 8. In Phase 5, `sc2` checks that a row click opens the record's URL; the record pages themselves are checked by `sc3` in Phase 6.

Each phase lists the spec IDs it covers: requirements (R…) and concerns (C1–C27, the numbered list at the top of the spec). Many requirements are built in two steps, the backend rule first and then the screen. "(backend)" or "(UI)" marks a part. A requirement is delivered in the last phase that builds it; the matrix at the end of Proof gives that phase for every ID.

### Phase 0: Scaffold and test harness

1. Root `package.json` with the workspace, `scripts/setup.mjs` and the `pre*` hooks.
2. `pyproject.toml`, `.python-version`, `uv lock`; a FastAPI app with `GET /api/health`.
3. Vite + React + TypeScript app in `frontend/` showing a placeholder; `/api` proxy.
4. `npm run dev` runs both with `concurrently` and prints `http://localhost:5173`.
5. One trivial test in each suite; `scripts/test.mjs`; `playwright.config.ts` starting both servers on spare ports with a temporary database.
6. Install the frontend libraries at versions that support React 19 (React Router v7, Recharts, dnd-kit, Radix) and check that a placeholder page using each one leaves the console clean.

Done when: from a fresh clone, `npm run dev` installs everything and serves the placeholder; `npm test` runs three suites and fails if any one fails. Check on Windows, or at least avoid anything shell-specific (no `&&` chains that assume a POSIX shell, no `rm -rf`, paths built with `path.join`). Also check by hand that `npm test` exits non-zero when one test is made to fail, and that `npm run dev` stops with the plain message when `uv` is missing from the PATH.

Covers: R1.1, R1.6, C12.

### Phase 1: Backend data and CRUD

1. `core/`: `config.py`, `clock.py`, `db.py`, `validators.py`.
2. `crm/tables.py` and `crm/stages.py`; tables created on start.
3. Feature modules `crm/organizations.py`, `contacts.py`, `deals.py` and `activities.py`, each with its own models (every field rule, and the full-save / quick-change split for deals and contacts), queries and routes: list, get, create, update, delete (plain delete for now), with list extras (counts, names, expected revenue). `crm/__init__.py` combines their routers.

Done when: pytest covers validation and CRUD for all four record types, and data survives a new app instance on the same file.

Covers: R1.2 (tables created on start), R1.4 (backend), R5.3, R5.4, R5.5, R5.6, R5.9 (backend), C4 (backend), C10 (table), C11, C20 (backend layout).

### Phase 2: Backend rules

1. `crm/pipeline.py` and `POST /deals/{id}/move` in `crm/deals.py`; `PUT /deals/{id}` routed through it when the stage changes. Positions renumbered per stage.
2. `crm/deleting.py` and the three `delete-preview` endpoints; the feature modules' deletes switched to it.
3. `crm/timelines.py` and the three timeline endpoints.
4. `PATCH /activities/{id}/follow-up`.
5. `crm/search.py`.
6. `crm/dashboard.py`.

Done when: every rule in the spec's backend testing list has a passing test.

Covers: R6.5, R6.7, R6.8, R7.3, R7.4, R7.5, R7.7, R7.8, R8.1, R8.2, R9.2, R9.3, R10.1–R10.7 (backend: the figures), C4, C7, C8, C10, C16, C18, C19 (backend), C20 (backend), C21 (backend), C23 (backend).

### Phase 3: Sample data and commands

1. `crm/seed.py` building the R11.2 data set from a fixed seed relative to `today()`.
2. Seed on first start only when the database file didn't exist before.
3. `npm run seed`, which drops and re-creates the tables inside the existing file and reloads, in one transaction, rather than deleting the file. It works while the app is running, including on Windows where an open file can't be removed, and picks up any schema change.

Done when: seed tests pass for two different fixed "todays", and `npm run seed` works with the app running.

Covers: R1.2, R1.3, R11.1, R11.2, R11.3.

### Phase 4: Frontend foundation

1. Tokens, fonts, global CSS following the brand skill and the spec's visual design.
2. `app/`: shell, top bar, tabs, routes for every page (placeholder pages in each feature folder), not-found page.
3. `shared/`: `api.ts` with `refetchAfterChange()`, `format.ts`, `validators.ts`, and the UI kit (buttons, badges, split bar, dialog, confirm-delete dialog, field, skeleton, empty and error states, toasts).
4. `features/deals/stages.ts`, which the pipeline and dashboard features also use.

Done when: the shell matches mockup 4's top bar, every tab routes, unit tests for the lib modules pass, and the console is clean.

Covers: R1.5, R2.1, R2.3, R2.4, R2.5 (shell), R12.1 (the console check starts here and runs in every later phase), R12.5, C1, C2, C3 (tokens), C15 (shell), C20 (frontend layout).

### Phase 5: Tables and forms

1. `shared/DataTable.tsx` with search, sort, count, row actions, empty states, URL state (R3).
2. The list pages in `features/organizations/`, `features/contacts/` (with status filter) and `features/deals/` (with stage filter, Late badge, gaps), each with its `api.ts` and `schema.ts`.
3. Organization, contact and deal forms in dialogs, in their feature folders (the deal form's Lost handling, C24, comes with the lost-reason dialog in Phase 6), with Zod validation, server 422 errors shown per field, gap handling (R5.6), deal defaults and probability rule (R5.7, R5.8), "Show all contacts" switch (concern 6).
4. Delete dialogs driven by the delete preview (R9).

Done when: the tables end-to-end spec passes and each table is checked by eye against the spec.

Covers: R1.4 (UI: changes survive a reload), R3.1–R3.11, R5.1, R5.2, R5.3–R5.9 (UI, for organizations, contacts and deals), R9.1, R9.2 (UI), C4 (UI), C6, C19 (UI), C23 (UI).

### Phase 6: Record pages, activities and global search

1. Organization, contact and deal record pages in their feature folders (R4), including the deal page's stage selector and the lost-reason dialog, used by the stage selector and the deal form (C24). Deleting from a record page navigates to the table and drops the record's queries before refetching.
2. `features/activities/`: activity form with the prefill rules (R6.1–R6.3) and the deal picker.
3. `features/activities/`: timeline with follow-ups, edit, delete (R6.4–R6.8), used by the three record pages.
4. `features/search/`: global search popover (R8), placed in the top bar.

Done when: the activities, links and search end-to-end specs pass.

Covers: R2.2, R4.1–R4.4, R5.3 (activity form), R6.1–R6.8 (UI on record pages), R7.5 (stage selector and deal form), R8.1–R8.3, C5, C9 (deal form and stage selector), C24.

### Phase 7: Pipeline

1. `features/pipeline/`: board layout with four open columns and the Closed column with Won and Lost sections, last 90 days (R7.1, concern 13).
2. Cards (R7.2) and headers with totals and bars (R7.6).
3. Drag and drop with dnd-kit across all six drop targets, with its pointer and keyboard sensors (C22). Optimistic update from `board.ts`: on drag start, cancel any queries still loading; moves share one mutation scope so they reach the server one at a time in order, and the board refetches only after the last pending move settles; rollback with a toast on error (R7.3, R7.4).
4. Lost reason on drop, Cancel returns the card (concern 9).
5. "Add deal" per column, new deal at the top (R7.7).

Done when: the pipeline end-to-end spec passes, including reloads after every kind of drop.

Covers: R5.7 (adding from a column), R7.1–R7.8, R12.3 (keyboard moves on the board), C9 (drag), C13, C15 (board), C16, C21 (UI), C22.

### Phase 8: Dashboard

1. `features/dashboard/`: summary headline (R10.0).
2. Four headline tiles with their small visuals (R10.1).
3. Revenue line, won/lost bars and funnel with tooltips (R10.2–R10.4, R10.8), using the dataviz skill for chart colors and marks.
4. Follow-ups panel with Show all and Done (R10.5).
5. Recent activity strip (R10.6).

Done when: the dashboard end-to-end spec passes and the dashboard is checked by eye against mockup 4.

Covers: R6.7 (recent activity), R6.8 (Done on the dashboard), R10.0–R10.8, C7, C8, C14, C15 (dashboard), C17.

### Phase 9: Quality pass and sign-off

1. Keyboard pass over every screen and dialog, including moving cards on the board: tab order, visible focus, Escape closes (R12.3, C22).
2. Contrast check of every text color in use (R12.3, concern 3).
3. Copy pass against the brand tone (R12.4) and money formats (R12.5).
4. Timing check: every screen under a second on the sample data, after a warm-up visit (R12.2).
5. Full manual walk-through in a real browser, as a salesperson, on the sample data (success criterion 9): every section, every action, every screen checked by eye, console open. Fix what it finds.
6. Layout check at 1024px and 1280px wide on every screen (R2.5).
7. Final `docs/STATUS.md`: how to install, run, reset and test.

Covers: R12.1–R12.5, and a final check of R1.1 and R2.5 from a fresh clone. C3 (contrast check), C15 (every screen against mockup 4). It also re-checks every ID in the matrix below through the manual walk-through.

## Risks

| Risk | Mitigation |
|---|---|
| **Drag and drop is the hardest piece.** Six drop targets, two of them sections inside one column, drop at any index, keyboard moves as well as the mouse, optimistic totals, and rollback. dnd-kit's multi-container sortable needs care, the lost-reason dialog interrupts a drop half way, and a refetch from one move can undo a second move made before the first is saved. | Keep all board state changes in pure functions in `board.ts`, unit-tested apart from the UI. Hold the drop as "pending" while the lost-reason dialog is open, then commit or roll back. Cancel queries still loading when a drag starts, run board moves one at a time in a shared mutation scope, and refetch only after the last one settles (standard TanStack Query practice for optimistic updates). Test two quick moves in a row and a keyboard move. Build the pipeline before the dashboard so it gets the most time. Check dnd-kit's React version support when installing. |
| **Hidden cards in the Closed sections.** The Closed column only shows the last 90 days, but positions cover every won or lost deal. A drop index from the board doesn't map directly to a position. | As spec R7.8 and concern 16 say: the client sends the index within the visible list. The server applies the same 90-day filter, places the card among the visible deals and keeps the hidden ones after them. Covered by a position test. |
| **Closed order** (resolved, spec concern 16). The visual design said won cards show "newest close first"; R7.4 says a card stays wherever it's dropped. | R7.4 holds: Closed sections are ordered by position, and the seed sets positions newest close first (R11.3). |
| **Follow-up count** (resolved, spec concern 17). Concern 8 said "Show all" appears after 8; R10.5 said five at a time. | Five, then "Show all N" (N being the total). |
| **Hand-set probability on a form save** (resolved, spec concern 19). R5.8 says the form keeps a probability the user edited in the form; the backend can't tell from a PUT whether the user touched it. | The form decides: it sends the stage's usual probability unless the user edited the field. `PUT /deals/{id}` with a stage change uses the probability it is sent; `move` always uses the stage's usual value. Tested on both sides. |
| **Dates and times in tests.** "Late", "overdue", the greeting, "Today", the 12-month window and the sample data all depend on the date, the greeting on the time of day, and timeline order on timestamps. The browser and server must agree, and a frozen clock would give every new entry the same timestamp. | All backend date logic goes through `clock.py`. `ACCOUNTABLE_NOW` (test-only, ignored unless set) sets the moment the clock starts from, and it runs on from there. The server starts once per run, so its clock moves ahead of `ACCOUNTABLE_NOW`; each test therefore starts the browser clock from the server's current time (`GET /api/health`) and lets it run. Timelines break ties newest record first, so order is stable even when two entries share a time. Backend tests run for at least two "todays", including one near a month and year boundary. |
| **Console must be clean** (R12.1, success criterion 9). Recharts' responsive container, React key warnings and Radix accessibility warnings (missing dialog titles or descriptions) are common sources. Libraries warn too: React Router v6 prints upgrade warnings, and some Recharts versions warn under React 19. | The e2e fixture fails on any console warning or error from the first spec onward, so they're caught when introduced, not at the end. Use React Router v7 (as the spec says). In Phase 0, install the chosen versions of every UI library and confirm a blank page using them leaves the console clean, before building on them. |
| **One command on Mac, Linux and Windows.** Shell syntax, path separators, `uv` not on PATH, `concurrently` not installed yet on first run. | `scripts/setup.mjs` uses only Node built-ins and runs before anything else. npm scripts avoid shell-specific syntax. `uv run` is invoked through `concurrently` with plain arguments. Check on Windows before calling Phase 0 done, if a machine is available; otherwise note it in STATUS. |
| **Seeding while the app runs.** Deleting the SQLite file fails on Windows and confuses the running server, and writing while the server reads can hit "database is locked". | `npm run seed` drops and re-creates the tables and reloads in one transaction inside the existing file (SQLite runs table changes inside a transaction, so the app never sees half a reset). `core/db.py` sets a busy timeout on every connection, so a write waits instead of failing. |
| **Offline.** A stray CDN link (fonts, chart library assets) would break the no-internet rule. | Fonts from `@fontsource`. The e2e fixture fails any request that isn't to localhost. |
| **Rules duplicated on two sides.** Zod schemas and Pydantic models, and the stage constants, could drift. | The backend is the authority and its tests are the full list. Frontend schema tests use the same example inputs as the backend validation tests. |
| **The e2e suite shares one database.** Tests that change data could affect each other. | One worker, and the fixture reseeds before each test with `python -m backend.app.crm.seed` against the test database. No test-only API endpoints. |
| **Driving drag and drop from Playwright.** dnd-kit's pointer sensor ignores a drag until the pointer has moved a few pixels through a stream of moves; `locator.dragTo` sends too few, so drops are flaky. | The shared drag helper moves the mouse in ten or more steps and waits for the drop to settle. Keyboard moves in `sc7` don't depend on this. |
| **Expected errors versus the console rule.** Chrome logs every 4xx or 5xx response as a console error, including the ones a test causes on purpose, and a deleted record's page refetching itself would log a 404. | The fixture lets a test declare the failed responses it expects. A delete navigates away and drops the record's queries before refetching. |
| **SQLite transactions with Python's driver.** The built-in driver begins a transaction only before the first write, so table changes and reads fall outside it, and a read lock upgrading to a write can fail at once despite the busy timeout. | SQLAlchemy's pysqlite recipe with `BEGIN IMMEDIATE` for every transaction (spec data model). `test_seed` checks that a reset seen from a second connection is all-or-nothing. |
| **Playwright config runs in every worker.** Random temp paths or ports picked in the config would differ between the runner and workers. | Fixed test ports and a fixed database path in `test-results/`. |
| **Timing checks on a dev server.** Vite prepares its files the first time a page is visited, which can make that first load slower than a second for reasons the app doesn't control. | `sc7` visits every screen once to warm up before it measures. The Phase 9 timing check is done the same way. |
| **Playwright needs installed Chrome.** | Stated in STATUS. The config uses `channel: "chrome"` as the tech stack asks. |
| **Scope creep on looks.** "Visually stunning" and "demo-ready" have no end point. | Mockup 4 and the spec's visual design are the bar. Polish beyond them waits until every requirement passes. |

## Proof

`npm test` runs all three suites against their own databases and fails if any test fails. Passing tests are necessary but not enough: success criterion 9's manual walk-through (Phase 9) is the final proof.

### Backend unit tests (pytest, `backend/tests/`)

Paths are relative to `backend/tests/` and mirror `backend/app/`.

| File | Covers |
|---|---|
| `test_health.py` | `GET /api/health` answers. |
| `test_imports.py` | No module in `core/` imports from `crm/` (or any future domain), so the shared core stays domain-free (C20). |
| `test_startup.py` | Tables created on start; sample data loaded when the database file is new; an existing file with every record deleted is not refilled on restart; `ACCOUNTABLE_DB` respected; data still there from a second app instance on the same file (R1.2, R1.4). |
| `core/test_validators.py` | Email, website (with `https://` added) and phone accepted and rejected (R5.5). |
| `crm/test_validation.py` | Required fields per record type, each missing one at a time; the email, website and phone rules applied on each record type; value and probability limits, with a message naming both ends; an overlong email refused for its length without running the pattern; length limits; an activity with neither contact nor deal rejected; 422 shape with a message per field (R5.2–R5.5, R5.9). |
| `crm/test_gaps.py` | A contact or deal with a missing link can be read, moved, have its stage changed and have activities logged and follow-ups marked done, but a full save without the link is rejected (C4, R5.4, R5.6). |
| `crm/test_dates.py` | `ACCOUNTABLE_NOW` sets the starting moment and the clock runs on from it; without it, today is the local date; late is false on the close date itself and true the day after; overdue the same for follow-ups; closed deals are never late (C11, R3.10). |
| `crm/test_organizations.py`, `crm/test_contacts.py`, `crm/test_deals.py`, `crm/test_activities.py` | Create, get, list, update, delete; list extras for the R3 table columns (contact count, open deal count, open value, organization and contact names, expected revenue rounded to whole dollars); activities edited and deleted through the API (R3 columns, R6.6). |
| `crm/test_pipeline.py` | Probability set to the stage's usual value on a move; a probability edited after a stage change kept until the next one; `PUT` with a changed stage saves the probability and `lost_reason` it's sent (the reason only when the stage is Lost), while `move` always uses the usual value; close date set to today on Won and Lost by `move`, while `PUT` saves the close date it's sent; close date unchanged when reopening; lost reason saved on Lost and cleared on reopening; one stage-change record per change, with the lost reason copied; no record for a move within a stage (R5.8, R6.7, R7.3–R7.5, C10, C19, C23). |
| `crm/test_positions.py` | Moves within a column up and down, between columns, to the top and bottom, into the Won and Lost sections with hidden older deals present (the index counts only deals on show); `index` is the final position after the card is taken out of its old place, so moving a card down within a column lands exactly where dropped; positions stay contiguous with no collisions; new deals, created from any screen, go to the top of their stage's column; a stage change by `PUT` or a reopen puts the card at the top of its new column; deleting a deal renumbers its column with no gap; moves through `POST /api/deals/{id}/move` (R7.4, R7.7, R7.8, C16, C18, C21). |
| `crm/test_deleting.py` | Previews return the right counts; deleting an organization unlinks its contacts and deals; deleting a contact unlinks its deals and activities, and deletes activities left with no links; deleting a deal deletes its stage changes and orphaned activities, and keeps activities still linked to a contact; nothing else is removed; all in one transaction (R9.2, R9.3, C10). |
| `crm/test_timelines.py` | Newest first; activities and stage changes mixed; an activity linked to a contact and a deal at the same organization appears once on the organization timeline; linked names included; entries with the same time come newest record first (R6.4, R6.5, R6.7). |
| `crm/test_follow_ups.py` | Marking done and undone (R6.8). |
| `crm/test_search.py` | Case-insensitive, matches anywhere in the name, from one character, at most 5 per kind, context fields present (R8.1, R8.2). |
| `crm/test_dashboard.py` | On a small known data set: open count, value and expected revenue; won this month and last month; win rate over 12 months, and no win rate when nothing closed in that time; 12 months ending with the current month with zero-filled gaps, for a "today" in December and one in January; funnel values per C7 with Lost left out; follow-ups overdue or due within 14 days, not done, overdue first; recent activity newest first and including stage changes (R10.1–R10.7, C7, C8). |
| `crm/test_consistency.py` | Figures shown in more than one place agree (expected revenue rounded per deal on deals, the organization page, the board and the dashboard), and endpoints refuse states the UI never makes. |
| `crm/test_seed.py` | Counts within the R11.2 ranges; every stage and status present; 2 contacts with no organization; 4–5 late deals; a win in each of the last 12 months; follow-ups due soon and overdue; stage changes in date order and before the close date; same data apart from dates for two different "todays"; a reset seen from a second connection while it runs shows either the old data or the new, never missing tables; card positions start by close date, soonest first in open stages and newest first in Won and Lost; reseeding replaces all rows (R1.3, R11.1–R11.3). |

### Frontend unit tests (Vitest, beside the code in `frontend/src/`)

Paths are relative to `frontend/src/`.

| File | Covers |
|---|---|
| `imports.test.ts` | No file in `shared/` imports from `features/` or `app/`, and no feature imports from `app/` (C20). |
| `shared/format.test.ts` | `$48,500`, `$48.5K`, `$1.2M`, zero and large values; `Dec 26, 2026`, Today, Yesterday, Tomorrow (R12.5); a `mailto:` link can't add mail fields. |
| `shared/api.test.ts` | A record id from the URL is plain digits, or nothing (R4). |
| `features/deals/stages.test.ts` | Order, usual probabilities, open or closed, colors match the spec (C2). |
| `styles/contrast.test.ts` | Every text color token on every background it's used on (white, page, badge tints, Midnight, the button fills) meets 4.5:1, or 3:1 where the spec allows large or bold text only (C3, R12.3). |
| `shared/validators.test.ts` | Email, website and phone rules accept and reject the same examples as `core/test_validators.py` (R5.5). |
| `features/*/schema.test.ts` | Each feature's Zod schema (organizations, contacts, deals, activities) accepts and rejects the same examples as `crm/test_validation.py` (R5.3, R5.5, R5.9). |
| `features/pipeline/board.test.ts` | Board and column totals and expected revenue; the optimistic move between columns, within a column and into Won or Lost; rollback restores the old state; the 90-day Closed filter (R7.3, R7.4, R7.6, C13). |
| `features/activities/dealPicker.test.ts` | Main-contact deals first, then open deals at the contact's organization, no duplicates, closed deals at the organization left out (R6.3, C5). |
| `features/dashboard/headline.test.ts` | Greeting by time of day; "up" and "down"; no comparison when last month had no wins; "nothing is overdue" (R10.0). |
| `shared/DataTable.test.tsx` | Search filters case-insensitively; sort toggles with the arrow; "8 of 42 contacts" count; empty state (R3.1, R3.2, R3.6, R3.7). |
| `features/deals/DealForm.test.tsx` | Defaults for a new deal (R5.7); changing the stage replaces the probability, including an earlier edit, and an edit made after the stage change is kept and sent (R5.8, C19); gap fields marked (R5.6); required fields marked and server errors shown next to fields (R5.2); contacts limited to the chosen organization until "Show all contacts" is on, and switching it off drops a contact from another organization (C6); the selects show the record's values when the lists arrive after the form opens; choosing Won or Lost fills in today's close date, which can still be changed before saving (C23); choosing Lost opens the reason dialog, Cancel puts the stage back, and the Lost reason field is editable while the stage is Lost (C24). |
| `features/contacts/ContactForm.test.tsx` | The organization shows when the list arrives after the form opens. |
| `features/activities/ActivityForm.test.tsx` | Type chosen with three buttons, date and time default to now (R6.1); prefilled from a deal with its main contact, which can be cleared (R6.2); prefilled from a contact with the deal picker (R6.3); can't save with neither contact nor deal (R5.3). |
| `shared/ui/ConfirmDeleteDialog.test.tsx` | Shows only the lines that apply, with the counts given (R9.1). |

### End-to-end tests (Playwright Test, installed Chrome, `e2e/`)

Every test runs through `e2e/fixtures.ts`, so each one also fails on a console error or warning, or on a request beyond localhost. Each starts from freshly seeded sample data with a fixed "today".

| File | Covers |
|---|---|
| `sc1-start.spec.ts` | Grows from Phase 4 to Phase 8 (see Order of work). `/` is the dashboard with sample data; every tab shows sample data and the board shows its five columns; the top bar shows the wordmark, the five tabs and the search box, and marks the active tab; no requests beyond localhost (success criterion 1, R1.5, R2.1–R2.3, R7.1). |
| `sc2-tables.spec.ts` | For each of organizations, contacts and deals: the spec's columns and default sort; "New …" opens the form; create, with a "… saved" toast; find by search; sort by a column both ways; edit; click a row to open its page (the URL; the page's content is checked in `sc3`); delete with the confirmation; every change still there after a reload. Row count reads "8 of 42 …" while filtered; a search with no results shows its message. Contacts: status filter with counts, combined with search. Deals: stage filter defaults to All open; a late deal shows the Late badge; a deal with no organization shows "No organization". Money in `$48,500` form. The delete dialog's lines and counts match the linked records. Search and sort state survive a reload. Running the seed restores the sample data (success criterion 2, R1.3, R1.4, R3.1–R3.11, R5.1, R9.1, R9.2, R12.5). |
| `sc3-links-search-validation.spec.ts` | Organization page: details, website opens in a new tab, open figures, contacts and deals lists, "New contact" and "New deal" fill in the organization, the combined timeline. Contact page: `mailto:` link, organization link or gap, their deals. Deal page: "Expected close" or "Closed", lost reason, Late badge. Edit and Delete on each page; after a delete the app returns to the table with no console error. A record page survives a refresh and the back button returns to it. Global search finds an organization, a contact and a deal, shows each one's context, opens each and clears the box; "No matches". Saving with each required field empty, or with a bad email, website or phone, shows the field's message; a record with a gap must be filled before saving, while quick changes on it still work; the deal form's "Show all contacts" switch (success criterion 3, R2.2, R2.4, R4.1–R4.4, R5.2, R5.3, R5.5, R5.6, R8.1–R8.3, C4, C6). |
| `sc4-pipeline.spec.ts` | Cards show their fields; clicking one opens the deal. Drag a card to another open column: stage and probability change on the board and in the deals table, column and board totals update at once. Drag within a column, higher and lower, then reload: the order holds. Drag within the Won section: the order holds after a reload. Drag to Won: close date becomes today. Drag to Lost: reason dialog; Mark as lost with a reason shows it on the card and the deal page; Cancel puts the card back. Lost from the deal edit form: Cancel leaves the form open with the stage unchanged. Won from the edit form fills in today's close date in the form; Lost from the edit form asks for the reason, which shows on the deal page and can be edited later in the form. The deal page's stage selector moves a deal the way a drag does. Reopening a won deal keeps its close date and clears any lost reason. A move the server rejects (forced with `page.route`) puts the card back and shows the error. Two quick drags in a row, the second before the first is saved, both stick. A stage change from the deal page puts the card at the top of its new column. The Closed column says "last 90 days" and shows no older deals; its header and sections show the won and lost values and counts. Add a deal from a column: it starts at that stage, with that stage's probability and a close date 30 days out, at the top. Late deals show the Late badge (success criterion 4, R4.3, R5.7, R7.1–R7.8, C9, C13, C16, C21, C23, C24). |
| `sc5-activities.spec.ts` | Written in Phase 6; its dashboard checks are added in Phase 8. Log an activity with a follow-up from a deal: type buttons, the contact is prefilled; it appears newest first on the deal, the contact and the organization timelines, once only on the organization's. Log from a contact and pick one of the offered deals. An overdue follow-up is marked. Edit an activity; delete one, which asks first. A stage change appears on the deal's and organization's timelines with no edit or delete controls, and in recent activity. Mark a follow-up done on the dashboard and it disappears; unmark it from the timeline (success criterion 5, R6.1–R6.8, C5). |
| `sc6-dashboard.spec.ts` | Summary sentence and date; headline tiles match figures computed from the seeded data for the fixed "today"; the line chart, bar chart and funnel show the seeded figures, the funnel counting per C7; tooltips show month and exact figures; follow-ups show the first five overdue-first, and "Show all N" expands the list; recent activity shows five entries newest first. Marking a deal Won raises "Won this month" and the line chart's last point; a new follow-up appears in the follow-ups panel (success criterion 6, R6.7, R6.8, R10.0–R10.8, C7, C8, C17). |
| `sc7-quality.spec.ts` | Tab through the shell, a table, a form dialog and the board with the keyboard: focus visible, Escape closes dialogs. On the board, pick up a card with the keyboard, move it to another column and within a column, drop it, and check the stage and order after a reload; Escape during a keyboard move puts the card back. At 1280px and 1024px wide, no screen scrolls sideways. The brand fonts are loaded from the app itself (`document.fonts`). After a warm-up visit to every screen, each screen loads within a second on the sample data. Screenshots of every screen saved for the by-eye check (success criterion 7, R2.5, R3.5, R12.2, R12.3, C1, C14, C15, C22). |

### Manual proof (success criteria 7, 8 and 9)

Before the MVP is called done, a person (or the agent driving a real browser through the Playwright MCP) walks through every section and every action above on the sample data, the way a salesperson would, with the console open, comparing each screen with mockup 4 and the spec's visual design. Anything found is fixed and covered by a test where possible. The result is recorded in `docs/STATUS.md`.

A few IDs can only be proved, or fully proved, by hand:

| Check | When | IDs |
|---|---|---|
| `npm run dev` from a fresh clone installs, starts both servers and prints the address | Phase 0, again in Phase 9 | R1.1 |
| `npm test` exits non-zero when one test is made to fail in each suite | Phase 0 | R1.6 |
| `npm run dev` with `uv` removed from the PATH stops with the plain message | Phase 0 | C12 |
| No console errors or warnings during the whole walk-through | Phase 9 | R12.1 |
| Keyboard-only walk-through of every screen and dialog, and moving cards on the board | Phase 9 | R12.3, C22 |
| Copy read against the brand tone | Phase 9 | R12.4 |
| Won/lost chart colors run through the dataviz skill's color checker | Phase 8 | C14 |
| Every screen compared with mockup 4 and the visual design | Phases 4, 7, 8, 9 | C15 |

### Traceability matrix

Every requirement and concern in the spec, the phase that delivers it, and the tests that prove it. "P2 → P5" means the backend part is built in Phase 2 and the requirement is complete in Phase 5. Phase 9 re-checks every row in the manual walk-through. Test names are the files listed above, in `backend/tests/`, beside the code in `frontend/src/`, and in `e2e/`.

| ID | Requirement | Delivered | Proof |
|---|---|---|---|
| R1.1 | `npm run dev` starts both, prints the address | P0 | Manual (P0, P9) |
| R1.2 | First start creates and seeds the database; an existing file is never refilled | P1 → P3 | `test_startup` |
| R1.3 | `npm run seed` resets to sample data | P3 | `test_seed`, `sc2` |
| R1.4 | Every change saved, survives refresh and restart | P1 → P5 | `test_startup`, `sc2`, `sc4` |
| R1.5 | No network requests beyond localhost | P4 | e2e fixture (every spec), `sc1` |
| R1.6 | `npm test` runs all suites on a test database | P0 | `scripts/test.mjs`, manual (P0) |
| R2.1 | Top bar with wordmark and tabs, active tab shown | P4 | `sc1` |
| R2.2 | Global search in the top bar | P4 → P6 | `sc1`, `sc3` |
| R2.3 | Dashboard is the landing page | P4 → P8 | `sc1` |
| R2.4 | Every record page has its own URL | P4 → P6 | `sc3` |
| R2.5 | Designed for 1280px, works at 1024px | P4 → P9 | `sc7` |
| R3.1 | Table search | P5 | `DataTable.test`, `sc2` |
| R3.2 | Column sort and default sorts | P5 | `DataTable.test`, `sc2` |
| R3.3 | "New …" button | P5 | `sc2` |
| R3.4 | Row Edit and Delete; row click opens the page | P5 | `sc2` |
| R3.5 | All rows, no pagination, no visible delay | P5 → P9 | `sc7` |
| R3.6 | Row count | P5 | `DataTable.test`, `sc2` |
| R3.7 | Empty and no-results states | P5 | `DataTable.test`, `sc2` |
| R3.8 | Contact status filter with counts | P5 | `sc2` |
| R3.9 | Deal stage filter | P5 | `sc2` |
| R3.10 | Late badge in the deals table | P5 | `test_dates`, `sc2` |
| R3.11 | Missing links shown as muted text | P5 | `sc2` |
| R4.1 | Organization page | P6 | `sc3`, `sc5` |
| R4.2 | Contact page | P6 | `sc3` |
| R4.3 | Deal page and its stage selector | P6 | `sc3`, `sc4` |
| R4.4 | Edit and Delete on record pages | P6 | `sc3` |
| R5.1 | Forms in dialogs, confirmation, screens update | P5 | `sc2` |
| R5.2 | Required fields marked, errors next to fields | P5 | `DealForm.test`, `sc3` |
| R5.3 | Required fields per record type | P1 → P6 | `test_validation`, `schema.test`, `ActivityForm.test`, `sc3` |
| R5.4 | Backend checks the same rules, 422 per field | P1 | `test_validation`, `test_gaps` |
| R5.5 | Email, website, phone, value, probability formats | P1 → P5 | `test_validators`, `test_validation`, `validators.test`, `schema.test`, `sc3` |
| R5.6 | A gap must be filled on the next full edit | P1 → P5 | `test_gaps`, `DealForm.test`, `sc3` |
| R5.7 | New deal defaults | P5 → P7 | `DealForm.test`, `sc4` |
| R5.8 | Probability follows the stage unless set by hand | P2 → P5 | `test_pipeline`, `DealForm.test` |
| R5.9 | Text length limits | P1 → P5 | `test_validation`, `schema.test` |
| R6.1 | Log activity form | P6 | `ActivityForm.test`, `sc5` |
| R6.2 | Logged from a deal: prefills | P6 | `ActivityForm.test`, `sc5` |
| R6.3 | Logged from a contact: deal picker | P6 | `dealPicker.test`, `ActivityForm.test`, `sc5` |
| R6.4 | Timeline entries, newest first, follow-ups, overdue | P2 → P6 | `test_timelines`, `sc5` |
| R6.5 | Same activity on every linked timeline, once | P2 → P6 | `test_timelines`, `sc5` |
| R6.6 | Edit and delete activities from timelines | P1 → P6 | `test_activities`, `sc5` |
| R6.7 | Stage-change entries, not editable | P2 → P8 | `test_pipeline`, `test_timelines`, `sc5`, `sc6` |
| R6.8 | Mark follow-up done and undone | P2 → P8 | `test_follow_ups`, `sc5`, `sc6` |
| R7.1 | Board columns and Closed column | P7 | `sc1`, `sc4` |
| R7.2 | Card contents; click opens the deal | P7 | `sc4` |
| R7.3 | Drag changes stage; optimistic; rollback | P2 → P7 | `test_pipeline`, `board.test`, `sc4` |
| R7.4 | Drop anywhere, stays after refresh | P2 → P7 | `test_positions`, `board.test`, `sc4` |
| R7.5 | Won/Lost close date; lost reason; reopening | P2 → P7 | `test_pipeline`, `sc4` |
| R7.6 | Board and column totals update at once | P7 | `board.test`, `sc4` |
| R7.7 | Add deal from a column, at the top | P2 → P7 | `test_positions`, `sc4` |
| R7.8 | Server renumbers positions, including after a delete | P2 → P7 | `test_positions`, `sc4` |
| R8.1 | Global search matching | P2 → P6 | `test_search`, `sc3` |
| R8.2 | Grouped results with context | P2 → P6 | `test_search`, `sc3` |
| R8.3 | Click opens and clears; "No matches" | P6 | `sc3` |
| R9.1 | Delete dialog with the lines that apply | P5 | `ConfirmDeleteDialog.test`, `sc2` |
| R9.2 | Backend delete preview | P2 → P5 | `test_deleting`, `sc2` |
| R9.3 | Delete removes only what it should, in one transaction | P2 | `test_deleting` |
| R10.0 | Summary headline | P8 | `headline.test`, `sc6` |
| R10.1 | Four headline tiles | P2 → P8 | `test_dashboard`, `sc6` |
| R10.2 | Revenue won line chart | P2 → P8 | `test_dashboard`, `sc6` |
| R10.3 | Deals won and lost bar chart | P2 → P8 | `test_dashboard`, `sc6` |
| R10.3a | A closed deal dated after today counts this month | P8 (fourth review) | `test_dashboard` |
| R10.4 | Pipeline funnel | P2 → P8 | `test_dashboard`, `sc6` |
| R10.5 | Follow-ups panel | P2 → P8 | `test_dashboard`, `sc6` |
| R10.6 | Recent activity | P2 → P8 | `test_dashboard`, `sc6` |
| R10.7 | Figures from the endpoint, reflect changes | P2 → P8 | `test_dashboard`, `sc6` |
| R10.8 | Chart tooltips | P8 | `sc6` |
| R11.1 | Sample data from code, fixed seed, relative dates | P3 | `test_seed` |
| R11.2 | Sample data contents | P3 | `test_seed` |
| R11.3 | Starting card order | P3 | `test_seed` |
| R12.1 | No console errors or warnings | P4 → P9 | e2e fixture (every spec), manual (P9) |
| R12.2 | Every screen under a second | P9 | `sc7` |
| R12.3 | Keyboard (including the board), visible focus, WCAG AA contrast | P4 → P9 (board in P7) | `contrast.test`, `sc7`, manual (P9) |
| R12.4 | Copy follows the brand tone | P9 | Manual (P9) |
| R12.5 | Money always shown with its currency | P4 | `format.test`, `sc2` |
| C1 | Fonts bundled, nothing from a CDN | P4 | `sc7`, e2e fixture |
| C2 | Stage colors | P4 | `stages.test` |
| C3 | Darker text shades for contrast | P4 → P9 | `contrast.test`, manual (P9) |
| C4 | Gaps: only the full edit form enforces links | P1 → P5 | `test_gaps`, `sc3` |
| C5 | Which deals the activity form offers | P6 | `dealPicker.test`, `sc5` |
| C6 | "Show all contacts" in the deal form | P5 | `DealForm.test`, `sc3` |
| C7 | How the funnel is counted | P2 → P8 | `test_dashboard`, `sc6` |
| C8 | Upcoming means overdue or due in 14 days | P2 → P8 | `test_dashboard`, `sc6` |
| C9 | Cancelling the lost reason | P6 → P7 | `sc4` |
| C10 | `stage_changes` table | P1 → P2 | `test_pipeline`, `test_deleting` |
| C11 | "Today" is the local date; dates have no time | P1 | `test_dates`, fixed clock in every e2e spec |
| C12 | Node and uv check on first start | P0 | Manual (P0) |
| C13 | Closed column, last 90 days | P7 | `board.test`, `sc4` |
| C14 | Won Midnight, Lost Slate in the bar chart | P8 | Manual (P8 color checker), `sc7` screenshots |
| C15 | Mockup 4 is the visual reference | P4, P7, P8 → P9 | Manual, `sc7` screenshots |
| C16 | Closed sections keep their dropped order | P2 → P7 | `test_positions`, `sc4` |
| C17 | Five follow-ups, then "Show all N" | P8 | `sc6` |
| C18 | Move lives in the deals module | P2 | `test_positions` |
| C19 | The form decides a hand-set probability | P2 → P5 | `test_pipeline`, `DealForm.test` |
| C20 | Code grouped by domain and feature | P1 → P4 | `test_imports`, `imports.test` |
| C21 | Stage change without a drag: card to the top of its new column | P2 → P7 | `test_positions`, `sc4` |
| C22 | Moving cards on the board with the keyboard | P7 | `sc7`, manual (P9) |
| C23 | The form fills today's close date for Won or Lost | P2 → P5 | `test_pipeline`, `DealForm.test`, `sc4` |
| C24 | Choosing Lost in the deal form | P2 → P6 | `test_pipeline`, `DealForm.test`, `sc4` |
| C25 | Phone numbers need 7 digits | P2 → P4 (fourth review) | `test_validators`, `validators.test` |
| C26 | A closed deal dated after today | P8 (fourth review) | `test_dashboard` |
| C27 | Compact money outside charts and tiles | P7, P8 (fourth review) | `format.test`, `sc6`, manual (P9) for cards |
