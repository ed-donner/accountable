# Plan: building the Accountable MVP

This plan builds what `docs/spec.md` describes, for the intent in `docs/intent.md`, with the stack in `docs/TECH_STACK.md`. The look follows `docs/mockups/chosen.png` and the brand skill. Rule numbers (S1, D2, R4 and so on) are the spec's.

## Files that change

Everything is new apart from `docs/STATUS.md`. `README.md` is left as it is.

### Repo root

| File | What it holds |
|---|---|
| `package.json` | npm workspace (`frontend`), dev tools (`concurrently`, `@playwright/test`) and the scripts: `dev`, `test`, `seed`, plus `test:backend`, `test:frontend`, `test:e2e` |
| `package-lock.json` | Locked npm packages |
| `pyproject.toml` | The Python project: FastAPI, Uvicorn, SQLAlchemy, Pydantic, email-validator; pytest and httpx for tests; the `backend/accountable` package; pytest settings |
| `uv.lock` | Locked Python packages |
| `playwright.config.ts` | End-to-end settings: installed Chrome (`channel: "chrome"`), one worker, and two `webServer` entries that start the test backend and frontend on their own ports with their own database |
| `.gitignore` | Add `data/` and `e2e/.data/` (the `*.db` rule already covers the files) |

### Backend: `backend/accountable/`

| File | What it holds |
|---|---|
| `__init__.py` | Empty |
| `config.py` | Reads `ACCOUNTABLE_DB` (default `data/accountable.db`) and `ACCOUNTABLE_TEST_RESET` |
| `db.py` | Engine, the four tables in SQLAlchemy Core `MetaData`, foreign keys turned on for every connection, `create_all`, a helper that opens a transaction |
| `stages.py` | The six stages in order, their usual probabilities, which are open, `is_late(deal, today)` and the furthest-stage rule (S6, S7) |
| `schemas.py` | Pydantic models for input and output of each record, with the validation rules (required fields, email, website normalised to `https://`, no blank names) |
| `services/organizations.py` | List with counts, get with contacts and deals, create, update, delete preview, delete (D1) |
| `services/contacts.py` | Same for contacts, status filter, timeline, delete (D2) |
| `services/deals.py` | Same for deals, `expected_value` and `is_late`, change of stage (S1 to S5, S7) shared by `PUT` and `move`, positions, delete (D3) |
| `services/activities.py` | Create (linking a deal's main contact, concern 4), update, delete, mark done; refuses Update entries (concern 3, D4) |
| `services/pipeline.py` | Deals by stage with column totals and open totals |
| `services/dashboard.py` | Every dashboard figure, the 12-month series, funnel, follow-ups and recent activity, all from a `today` passed in |
| `routes.py` | The FastAPI routes in the spec's API table, each a thin call into a service; a test-only `POST /api/test/reset` mounted only when `ACCOUNTABLE_TEST_RESET=1` |
| `main.py` | The FastAPI app: creates tables on start-up and loads the sample data when the database is empty |
| `seed.py` | Builds the sample data around a given `today` with a fixed random seed; `uv run python -m accountable.seed` wipes and reseeds |

### Backend tests: `backend/tests/`

`conftest.py` (a fresh temporary database per test, a `TestClient`, a fixed `today`), `test_validation.py`, `test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_stage_rules.py`, `test_moves.py`, `test_activities.py`, `test_deletes.py`, `test_pipeline.py`, `test_dashboard.py`, `test_seed.py`.

### Frontend: `frontend/`

| File | What it holds |
|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | Vite + React + TypeScript; the `/api` proxy, whose target port comes from `API_PORT` (default 8000); Vitest settings (jsdom) |
| `src/main.tsx`, `src/App.tsx` | Fonts imported from Fontsource, TanStack Query provider, router, toast area |
| `src/styles/tokens.css`, `src/styles/global.css` | The spec's color tokens, type scale, panels, buttons, badges |
| `src/api/client.ts`, `src/api/types.ts`, `src/api/hooks.ts` | Fetch wrapper that turns 422s into field messages, types matching the API, one Query hook or mutation per endpoint |
| `src/lib/format.ts` | Money (`$48,000`, `$1.2M`), percentages, plain dates, relative times ("Today, 9:41") |
| `src/lib/stages.ts` | Stage names, order, colors and usual probabilities, for display and for the form's probability fill |
| `src/components/TopBar.tsx` | Midnight navigation bar from mockup C |
| `src/components/DataTable.tsx` | TanStack Table with search, sortable headings, count, empty state, row actions |
| `src/components/SidePanel.tsx`, `ConfirmDialog.tsx`, `Toast.tsx`, `Badge.tsx`, `LateBadge.tsx`, `Money.tsx` | Shared pieces |
| `src/components/forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | React Hook Form + Zod; the deal form's contact picker lists the organization's people first and fills the usual probability on a change of stage |
| `src/components/Timeline.tsx` | Entries newest first, Mark done, edit and delete for Note, Call and Email |
| `src/pages/OrganizationsPage.tsx`, `OrganizationPage.tsx`, `ContactsPage.tsx`, `ContactPage.tsx`, `DealsPage.tsx`, `DealPage.tsx` | Tables and record pages |
| `src/pages/PipelinePage.tsx`, `src/components/pipeline/Column.tsx`, `DealCard.tsx` | Mockup B's board with dnd-kit, optimistic moves and roll-back |
| `src/pages/DashboardPage.tsx`, `src/components/dashboard/Figures.tsx`, `StageTiles.tsx`, `RevenueChart.tsx`, `Funnel.tsx`, `WonLostChart.tsx`, `FollowUps.tsx`, `RecentActivity.tsx` | Mockup C's dashboard with Recharts |
| `src/test/setup.ts` | Testing Library set-up and a `ResizeObserver` stand-in for Recharts |
| `src/**/*.test.ts(x)` | Unit tests beside the code they test (listed under Proof) |

### End to end: `e2e/`

`helpers.ts` (reset the test database before each test, collect console errors and fail on any), `dashboard.spec.ts`, `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`, `pipeline.spec.ts`, `activities.spec.ts`, `persistence.spec.ts`.

### Docs

`docs/STATUS.md`: what's done, and how to run it in three steps (install Node.js and uv, `npm install`, `npm run dev`), plus `npm run seed` and `npm test`.

## Order of work

Each phase ends with `npm test` passing and a line in `docs/STATUS.md`. Each is a natural commit point.

### Phase 1: Skeleton that runs and tests

1. Root `package.json` with the workspace and scripts; `pyproject.toml` via `uv add`; Vite React TypeScript app in `frontend/`.
2. `npm run dev`: `uv sync`, then `concurrently` runs `uv run uvicorn accountable.main:app --port 8000 --reload` and `npm run dev -w frontend`. A `/api/health` route and a page that shows its answer prove the proxy works.
3. `npm test` runs `test:backend` (`uv run pytest`), `test:frontend` (`vitest run`) and `test:e2e` (`playwright test`) in that order and stops at the first failure. One trivial test in each.
4. `playwright.config.ts` starts the backend on port 8011 with `ACCOUNTABLE_DB=e2e/.data/test.db` and `ACCOUNTABLE_TEST_RESET=1`, and the frontend on port 5183 with `API_PORT=8011`, through the `env` option so it works on Windows too.
5. Check on Windows (this machine) that `npm run dev` starts both, stops both with Ctrl+C, and that `npm test` passes from a clean clone.

### Phase 2: Backend records and rules

1. `db.py` tables and `stages.py`.
2. `schemas.py` and the CRUD services and routes for organizations, contacts and deals, with list counts, `is_late` and `expected_value`.
3. Change of stage in one function used by both `PUT /deals/{id}` and `POST /deals/{id}/move`: probability, close date on Won or Lost, furthest stage, Update entry on the deal and its contact, customer status on Won.
4. Positions: `move` takes the deal out of its old column, puts it at the given index in the new one and renumbers both columns, in one transaction. New deals go to position 0.
5. Activities: create, update, delete, mark done; the deal's main contact linked on create; Update entries refused.
6. Delete previews and deletes for D1 to D3, each in one transaction.
7. Timelines and `GET /pipeline`.
8. pytest for all of it (Proof, backend).

### Phase 3: Sample data and dashboard figures

1. `seed.py`: 12 organizations, 40 contacts, 30 deals, 80 activities around `today`, with stage-change entries that match each deal's story and furthest stage.
2. `main.py` loads it when the database is empty; `npm run seed` reloads it.
3. `services/dashboard.py` and `GET /dashboard`.
4. pytest for the seed's counts and spread and for every dashboard figure against a small hand-made data set.

### Phase 4: Frontend shell and shared pieces

1. Fontsource fonts, tokens, global styles, top bar, routes for all five sections and the record pages, a not-found page.
2. API client, types and hooks; formatting and stage helpers.
3. `DataTable`, `SidePanel`, `ConfirmDialog`, `Toast`, badges.
4. Vitest for formatting, stages, `DataTable` search and sort, and the client's error handling.

### Phase 5: Tables, forms and record pages

1. Organizations, Contacts (with the status filter) and Deals tables, with add, edit and delete.
2. The four forms with validation messages from both Zod and the API; the deal form's contact picker and probability fill.
3. Delete dialogs that load the preview and show its counts.
4. Organization, Contact and Deal pages; the Timeline and Log activity; the deal page's stage control.
5. Vitest for the forms and the timeline.

### Phase 6: Pipeline

1. Board, columns and cards as in `docs/mockups/chosen.png`.
2. dnd-kit: sortable cards in six containers, a drop placeholder, pointer and keyboard sensors.
3. On drop: update the Query cache at once (stage, probability, totals), call `move`, then replace the cache with the server's answer, or roll back with a toast on failure.
4. "Add deal" in each column, "Show N more" on Won and Lost.
5. Vitest for the column totals and the optimistic update.

### Phase 7: Dashboard

1. Figures, stage tiles, revenue line chart, funnel, won and lost bar chart, follow-ups with Mark done, recent activity, laid out as `docs/mockups/chosen.png`.
2. Refetch the dashboard whenever a deal, contact or activity changes (Query invalidation), so it's never stale.
3. Vitest for the funnel and the follow-up grouping.

### Phase 8: End to end and finish

1. The Playwright specs under Proof.
2. Screenshots of the dashboard and pipeline with Playwright, compared by eye with `docs/mockups/chosen.png`; fix differences.
3. Check every page at 1024 and 1440 pixels wide, with no console errors or warnings.
4. Update `docs/STATUS.md` with how to run it. Then the student uses it end to end (intent success criterion 8).

## Risks

1. **Drag and drop across columns is the riskiest step.** dnd-kit's sortable across several containers needs care to keep the drop position right, the placeholder in place and the optimistic update in step with the server. Mitigation: one source of truth (the Query cache), the server's answer always wins, and a backend test for every kind of move before the UI is built.
2. **Playwright and dnd-kit.** dnd-kit's pointer sensor ignores a jump straight to the target, so a plain `dragTo` can fail. Mitigation: drag with `mouse.down`, several `mouse.move` steps and `mouse.up`; keyboard moves as a second test.
3. **Tests changing each other's data.** End-to-end tests share one server. Mitigation: a reset route, mounted only when `ACCOUNTABLE_TEST_RESET=1`, which the Playwright config sets and `npm run dev` never does; each test resets before it starts, and tests run one at a time.
4. **"Today" in tests.** Late deals, overdue follow-ups and the 12-month window depend on the date. Mitigation: every backend rule takes `today` as an argument; pytest passes a fixed date. End-to-end tests use the real date and check relationships (a late deal has a Late badge), not fixed dates.
5. **Windows.** Environment variables in npm scripts and stopping child processes differ on Windows. Mitigation: no inline variables in scripts (Playwright's `env` option and Python defaults instead), `concurrently --kill-others`, and checking each phase on this Windows machine.
6. **Console warnings from Recharts.** `ResponsiveContainer` warns when its box has no size, which breaks R7. Mitigation: fixed chart heights and a minimum width; the end-to-end console check catches it.
7. **SQLite foreign keys are off by default.** Without them `SET NULL` does nothing. Mitigation: turn them on in a connect event; a delete test checks the link is cleared.
8. **Dates moving across time zones.** A plain date parsed as UTC in the browser can show the day before. Mitigation: plain dates travel as `YYYY-MM-DD` strings and are formatted without `new Date()` time-zone conversion; a Vitest test covers it.
9. **Port clashes.** Something else on 8000 or 5173 stops `npm run dev`. Mitigation: Vite's `strictPort` and a clear message; the tests use other ports.
10. **Scope creep.** Mitigation: only what the spec lists; anything extra goes into `docs/STATUS.md` as an idea.

## Proof

### Backend unit tests (pytest)

- `test_validation.py`: required fields for each record; blank names refused; bad emails and websites refused with a 422 and a message per field; `acme.com` saved as `https://acme.com`; value below 0 and probability outside 0 to 100 refused.
- `test_organizations.py`, `test_contacts.py`, `test_deals.py`: create, get, list (with counts, `is_late`, `expected_value`), update, and 404 for a missing record; contacts filtered by status.
- `test_stage_rules.py`: S1 the new stage's probability on change, a hand-set probability kept while the stage stays; S2 a new deal's default probability; S3 one Update entry per change, on the deal and its contact; S4 close date set to today on Won and on Lost; S5 the contact made a customer on Won, with an entry, and never lowered on Lost or reopening; S6 late only when open, dated and past; S7 furthest stage rises, and stays on Lost; reopening keeps the close date (concern 5).
- `test_moves.py`: move within a column up and down, to another column at the top, middle and end; positions renumbered with no gaps or repeats in both columns; a move to the same place changes nothing.
- `test_activities.py`: an activity on a deal links its main contact; one on a deal with no contact links only the deal; one on a contact links only the contact; Update entries can't be created, edited or deleted; mark done and undo; timelines newest first, for both the contact and the deal.
- `test_deletes.py`: D1 to D3 previews give the right counts; after each delete the linked records are kept or removed as the rules say; an activity on both a deal and a contact survives the first delete and goes with the second; foreign keys clear links.
- `test_pipeline.py`: six columns in order, cards in position order, column totals and expected revenue, open totals leave out Won and Lost.
- `test_dashboard.py`: against a small known data set and a fixed today: open pipeline and expected revenue; won this month; 12 months of revenue and won and lost counts, ending this month, a deal from 13 months ago left out; funnel values and counts using furthest stage; follow-ups overdue first then the next 7 days, a done one and one on day 8 left out; the 10 latest activities.
- `test_seed.py`: 12, 40, 30, 80 records; every stage and status present; at least one deal won this month; 3 late deals; overdue and soon follow-ups present; same data twice with the same `today`.

### Frontend unit tests (Vitest)

- `format.test.ts`: `$48,000`, `$1.2M`, `$310K`, 0 and large values; plain dates show the same day in any time zone; relative times.
- `stages.test.ts`: order, colors and usual probabilities.
- `client.test.ts`: a 422 becomes field messages; other errors become one message.
- `DataTable.test.tsx`: search across columns, case-insensitive; sort ascending then descending; count and empty state.
- `ContactsPage.test.tsx`: the status filter and its counts.
- `DealForm.test.tsx`: changing the stage fills the usual probability, which can then be typed over; the organization's contacts are listed first; required-field messages.
- `ActivityForm.test.tsx` and `Timeline.test.tsx`: required fields; Update entries have no edit or delete; overdue follow-ups shown as overdue; Mark done calls the API.
- `pipeline.test.ts`: column totals and the open totals; an optimistic move changes stage, probability and totals, and a failure puts them back.
- `DeleteDialog.test.tsx`: shows the preview's counts in plain words.
- `Funnel.test.tsx` and `FollowUps.test.tsx`: bars in order with values and percentages; overdue and next-7-days groups with counts.

### End-to-end tests (Playwright, installed Chrome)

Every test resets the test database first and fails on any console error or warning.

- `dashboard.spec.ts`: the app opens on the dashboard with sample figures, a line chart, a bar chart, stage tiles and the funnel; follow-ups show overdue first; Mark done takes one off the list and it stays off after a refresh.
- `organizations.spec.ts`: add, search, sort, edit and delete an organization; the delete dialog's counts; its contacts and deals stay without an organization.
- `contacts.spec.ts`: add a lead, filter by status, search, sort, edit, open the contact page; delete with the dialog's counts.
- `deals.spec.ts`: add a deal, check the default probability; a late deal shows its badge; search, sort, edit, delete with the dialog's counts.
- `pipeline.spec.ts`: drag a deal to another column and check its stage, probability and the column and board totals change at once and stay after a refresh; drag within a column and check the order stays after a refresh; move a card with the keyboard; add a deal in a column; drag a deal to Won and check its close date is today, its contact is a customer, and both timelines have the entries.
- `activities.spec.ts`: log a call with a follow-up on a deal; it shows on the deal's and the contact's timelines, newest first, and on the dashboard; edit it; mark it done; delete it.
- `persistence.spec.ts`: one change to each kind of record is still there after a browser refresh and after a new browser context opens the app.

Restarting the app is checked in pytest rather than Playwright, since Playwright can't restart the servers it started: `test_seed.py` also checks that data written through one app is read by a second app opened on the same file, and that the seed command wipes changes and brings back the sample data.

### Checks by eye

- Dashboard and pipeline screenshots compared with `docs/mockups/chosen.png`.
- Every page at 1024 and 1440 pixels wide.
- The student uses every section and action in a real browser (intent success criterion 8).
