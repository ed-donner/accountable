# Plan: building the Accountable MVP

This plan turns `docs/spec.md` into work in order. It follows mockup 1 for the look. No code is written yet. IDs such as G1, D3 and P2 are the requirement IDs from the spec, and SC 1 to 8 are the success criteria in `docs/intent.md`.

## Files that change

All paths are relative to the repo root. Nothing outside this list changes. `README.md` keeps the course's own notes at the bottom. At the product owner's request it also has a run guide at the top and a section on the steps of this project (added after the plan was approved).

### Existing files

| File | Change |
|---|---|
| `.gitignore` | Add `data/`, `*.db`, `*.db-journal`, `e2e/screenshots/` and `playwright-report/`. Existing rules that could hide source files are listed under Risks. |
| `docs/STATUS.md` | After each phase: what is done, and the exact commands to install and run (the tech stack says this file is where that goes). |

### Root

| File | Purpose |
|---|---|
| `package.json` | npm workspace for `frontend/`. Scripts `dev`, `test`, `seed`, `db:revision` (writes a new migration), `api:types` (regenerates the frontend's API types), plus `test:types`, `test:backend`, `test:frontend` and `test:e2e` that `test` runs in turn. |
| `package-lock.json` | Generated. |
| `shared/stages.json` | The six stages: key, name, order, usual probability, open or closed. Read by the backend and imported by the frontend. |
| `shared/expected-revenue-cases.json` | Deals and the expected-revenue total each should give. Read by one pytest file and one Vitest file, so both sides use the same rule. |
| `pyproject.toml`, `uv.lock` | Python dependencies (FastAPI, uvicorn, SQLAlchemy, Alembic, pytest, httpx). Lock file generated. |
| `scripts/dev.mjs` | Starts the backend and frontend together, installs missing packages on first start, and stops both children on exit. Works on Windows, Mac and Linux. |

### Backend (`backend/`)

| File | Purpose |
|---|---|
| `app/main.py` | FastAPI app, `/api` routers, binds to `127.0.0.1`, runs migrations at startup and seeds a new database. |
| `app/config.py` | Reads `ACCOUNTABLE_DATABASE_URL` (default `sqlite:///data/accountable.db`) and the port. |
| `app/clock.py` | The one place that says what "today" is. Tests replace it. |
| `app/domain/stages.py` | The `Stage` enum, loaded from `shared/stages.json`: order, usual probability, open or closed. |
| `app/domain/entities.py` | Frozen dataclasses for Organization, Contact, Deal and Activity. Each checks its own rules when built or changed (name not empty, probability 0 to 100, value 0 or more, allowed stage, status and type, one of contact or deal, follow-up not before the activity). |
| `app/domain/errors.py` | `ValidationFailed` (a message per field), `NotFound` and `Conflict`. |
| `app/domain/pipeline.py` | Pure functions: reorder a column when a card moves, and expected revenue (add up value times probability, divide by 100, round half up once). |
| `app/db/engine.py` | Engine from the URL, the SQLite foreign-key setting, and the per-request connection and transaction. |
| `app/db/tables.py` | All SQLAlchemy Core table definitions, constraints and indexes. |
| `app/db/migrate.py` | Runs Alembic from code: "is this database new" and "upgrade to latest". |
| `app/db/migrations/env.py`, `versions/0001_initial.py` | Alembic setup (batch mode for SQLite) and the first migration. |
| `app/repositories/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | One class per record type: get, list, add, update, delete, delete-impact counts, and the queries that type needs (a column in order, a timeline, follow-ups). |
| `app/repositories/dashboard.py` | `DashboardQueries`: the totals, monthly series, funnel and lists as SQLAlchemy Core statements. |
| `app/services/organizations.py`, `contacts.py`, `deals.py` | Use cases: create, edit, delete with counts. They check the rules that need the database: the records referred to exist, a deal's contact belongs to its organization, and an organization change can't break that. |
| `app/services/pipeline.py` | The single stage-change and move use case (checks the index, then ordering, probability, close date, stage-change entry) in one transaction. |
| `app/services/activities.py` | Log, edit, delete, mark done, timelines (including a contact's deals). Refuses to edit or delete a stage-change entry. |
| `app/services/dashboard.py` | Builds the dashboard response from `DashboardQueries`. |
| `app/schemas/*.py` | Pydantic request and response models, one file per record type, plus dashboard. |
| `app/routers/*.py` | One router per resource, plus dashboard. HTTP only. |
| `app/main.py` error handler | Turns `ValidationFailed`, `NotFound` and `Conflict` into the 422, 404 and 409 responses. |
| `app/seed/data.py`, `app/seed/cli.py` | Sample data relative to a given "today", and the `npm run seed` entry point that upgrades the database, empties the tables and refills them. |
| `tests/conftest.py` | Temporary database per test, migrated to the latest version, and a fixed "today". |
| `tests/test_*.py` | See Proof. |

### Frontend (`frontend/`)

| File | Purpose |
|---|---|
| `package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html` | Vite, React and TypeScript setup. The dev server proxies `/api` to the backend. |
| `src/styles/tokens.css` | Brand colors, radii, shadows and fonts as Tailwind tokens, taken from mockup 1. |
| `src/main.tsx`, `src/App.tsx`, `src/routes.tsx` | Providers (query client, router) and the eight routes. |
| `src/api/client.ts`, `src/api/schema.d.ts` | The typed fetch client, and the request and response types generated from the backend (checked in, regenerated by `npm run api:types`). |
| `src/utils/` | Money, date, late check, board totals and stage lookups (from `shared/stages.json`). Pure functions. Named `utils`, not `lib`, so no ignore rule hides it. |
| `src/components/` | Shell and sidebar, `DataTable`, `RecordDialog`, `DeleteConfirm`, `Timeline`, `ActivityForm`, `StageChip`, `StatusChip`, `Money`, loading, empty and error states. |
| `src/features/organizations/`, `contacts/`, `deals/` | For each: list page, detail page, form with its Zod rules, and `api.ts` with its TanStack Query hooks. |
| `src/features/pipeline/` | Board, column, card, deal quick-add, the drag logic, and the optimistic move hook. |
| `src/features/dashboard/` | Summary tiles, line chart, bar chart, funnel, follow-ups, recent activity, and its `api.ts`. |
| `src/**/*.test.ts(x)` | Vitest tests next to the code they test. |

### End-to-end (`e2e/`)

| File | Purpose |
|---|---|
| `playwright.config.ts` | Uses installed Chrome (`channel: 'chrome'`), starts the backend and frontend itself on test ports with a test database. |
| `fixtures.ts` | Resets the test database before each test, and fails any test that logs a browser console error. |
| `helpers/` | Drag helper, table helpers, "today" helper. |
| `*.spec.ts` | See Proof. |
| `screenshots/` | One screenshot per screen for the visual review (ignored by git). |

## Order of work

Each phase ends with something that runs, its tests passing, and a status update. I will ask you whether a phase is finished before I mark it done in `docs/STATUS.md`.

**Phase 0. Skeleton and tooling**
Root `package.json`, workspace, `pyproject.toml`, Alembic wired to an empty set of tables, `shared/stages.json`, `scripts/dev.mjs`, Vite app with the brand tokens and bundled fonts, FastAPI app with a health route, the `api:types` generator and its check, Vitest, pytest and Playwright set up with one trivial test each, `.gitignore` additions.
Done when: `npm run dev` prints the address, the page opens there in Chrome as a styled blank page with the health route answering, the generated API types are in place and the types check passes, and `npm test` runs every layer and passes. (G1, G2, G5, G6)

**Phase 1. Data and records (backend)**
Tables, constraints and indexes, the first migration and the startup upgrade, the `Stage` enum and entities with their own rules, the errors and the handler that maps them to 422, 404 and 409, a repository and service for organizations, contacts and deals with validation in the service (the contact-belongs-to-organization rule and the references-exist checks), delete-impact counts, the seed script and `npm run seed`.
Done when: a new database is created by the migration, the API can create, edit and delete all three record types, bad input is refused with a message per field, deletes follow the intent, and `npm run seed` gives 8 organizations, 20 contacts and 31 deals. (G3, G4, O1, O3, C1, C4, D1, D8, S1, S2)

**Phase 2. Stage changes, activities and dashboard (backend)**
The stage-change and move function, activities with timelines and follow-ups, stage-change entries, the dashboard endpoint, and the activity part of the seed.
Done when: moving a deal gives the right stage, probability, close date, positions and timeline entry, and the dashboard figures match a small known data set. (D2, D3, D7, P4, A1 to A5, H1 to H7, S3, S4)

**Phase 3. App shell and shared pieces (frontend)**
Layout and sidebar from mockup 1, routing, the API client with the generated types, the query setup that refetches everything after a change, formatters, the late check and board totals, `DataTable` with search and sorting, `RecordDialog`, `DeleteConfirm`, chips, and the loading, empty and error states.
Done when: every route opens inside the shell, a demo table sorts and searches, and the unit tests for the shared pieces pass. (T1, T2, T4, T5, L1 to L3)

**Phase 4. Organizations, contacts and deals screens**
The three lists with search, sort, add, edit and delete with confirmation, the contact status filter, and the three detail pages with linked records. Late label on deals.
Done when: each record type can be added, found, sorted, edited and deleted in Chrome, the forms and delete confirmations show the rules from Phase 1 (the deal's contact choice, the counts of what a delete removes), the deal form's probability starts at the stage's usual value and its stage can be changed, and every change survives a refresh and a restart. (SC 2, SC 3; G3, T1 to T5, O1 to O3, C1 to C4, D1 to D6, D8)

**Phase 5. Activities and timelines**
Log activity dialog on contact and deal pages, edit, delete, mark done, and timelines newest first, including a contact's deals and the automatic stage-change entries.
Done when: an activity with a follow-up appears in the right timeline, and a stage change made by editing a deal adds its entry. (SC 5; G3, A1 to A5, C3, D6)

**Phase 6. Pipeline board**
Six columns, cards, column and board totals, drag between and within columns with dnd-kit (mouse and keyboard), the optimistic update with roll-back, add a deal in a column, and late cards.
Done when: a card dropped anywhere stays there after a refresh, a drop in another column changes the stage, probability and close date, a deal added in a column starts at that stage and probability, the totals change as the card moves, late cards show the label, and a rejected move puts the card back. (SC 4; G3, P1 to P8, D2, D3, D4, D7)

**Phase 7. Dashboard**
Summary tiles, line chart, bar chart, funnel, follow-ups with mark done, and recent activity, laid out as in mockup 1.
Done when: the figures match the data, marking a deal Won or adding a follow-up changes them, a follow-up can be marked done from the dashboard, and every chart has data. (SC 6, SC 7; G3, H1 to H7, A2, S4)

**Phase 8. Polish and sign-off**
Check each screen against mockup 1 and the brand, measure the contrast of the white-on-Cerulean and white-on-Raspberry labels, confirm the app works with the network off, fill in empty and error states, finish the run instructions in `docs/STATUS.md`, run every test, then use the app end to end in Chrome with a screenshot of each screen.
Done when: `npm test` passes, the console shows no errors on any screen, every screen works at 1280 and 1440 px wide, and you have looked at the screens and approved them. (SC 1, SC 7, SC 8; G2, S4, L1 to L3)

**After Phase 8: additions** (B1 to B4, X1 in `docs/spec.md`)
Breadcrumbs, colour on the list pages, the Dashboard and Pipeline look changes, and the fixed-date reference screenshots were added after sign-off at the product owner's request. New files: `Breadcrumbs.tsx`, `Avatar.tsx`, `StatTiles.tsx`, `e2e/today.ts`, `e2e/baseline/`. Changed: `Panel.tsx` (`PageHeader` takes crumbs and a badge), the three list and detail pages, the Dashboard and Pipeline components, `backend/app/clock.py`, the Playwright config and fixtures.
Done when: breadcrumbs link back to each list, the screens match their reference images, and `npm test` passes. (B1 to B4, X1)

## Risks

Items marked **Decided** have your answer. The rest are things I will handle and watch.

1. **Decided: one line of raw SQL.** `docs/TECH_STACK.md` says SQLAlchemy Core with no raw SQL, but SQLite only enforces foreign keys after `PRAGMA foreign_keys=ON`, and that can only be sent as raw SQL. You approved that one line, sent only when the database is SQLite. The delete counts in the confirmation still come from the repositories, so they are exact either way.

2. **Decided: the four open decisions in the spec.** You approved building on my assumptions: bundled fonts, the stage color mapping, setup installs run by `npm run dev` on first start, and the close date set to today on Won or Lost.

3. **Node.js is older than the stack asks for.** This computer has Node 22.14. The stack says Node 26, and 24 or later works. Vite and the other tools will probably run on 22, but I can't promise it. If anything fails in Phase 0 that looks like a Node version problem, I will stop and ask you to upgrade before going further.

4. **Decided: `.gitignore` follows best practice.** The old Python template ignored `lib/`, `var/`, `parts/`, `build/` and `*.spec`, which could hide source files. It was replaced with a shorter file made for this project, which ignores the database files (`/data/`, `*.db`, `*.db.bak`), test output, Playwright files, environments, `node_modules/` and build output, anchored to the places this repo builds into. Lock files and `.env.example` stay tracked.

5. **Drag and drop is the hardest part.** Moving a card within one column, between columns, and by keyboard, with an optimistic update that rolls back, is where off-by-one errors in the drop position are likely. I will keep the position logic in one pure function with its own unit tests, and test the drag in Chrome with real mouse movements in small steps. Playwright drags can be flaky, so I will use the same helper everywhere and no fixed waits.

6. **"Today" differs between the seed, the server, the browser and the tests.** Late deals, overdue follow-ups and "won this month" all depend on it. The seed takes a date as an argument, the backend reads its clock in one place, and tests fix that clock. The end-to-end tests seed with a fixed date so they never depend on the day they run.

7. **`npm run seed` while the app is running.** On Windows a running server can hold the database file open, so deleting the file would fail. The seed empties and refills the tables inside a transaction instead of deleting the file.

   **Migrations on SQLite.** SQLite can't change most table definitions in place, so Alembic has to copy the table (batch mode) for any later change. That works but needs a test with real rows, which `test_migrations.py` has. Migrations use Alembic's operations only, to keep the no-raw-SQL rule. Timestamps are stored in UTC and sent with a `Z`, while calendar dates have no time zone, so a later move to Postgres and several users doesn't change what is stored. A migration that fails halfway on your own data is the worst case, and SQLite can't undo every table change. So before applying any pending migration to an existing database, the app copies the file to `data/accountable.db.bak`. If a migration fails, the app stops with a clear message and leaves the backup in place.

8. **Starting two programs from one command on three operating systems.** Child processes, ports already in use and stopping both on Ctrl+C all behave differently on Windows. `scripts/dev.mjs` handles this, and I will test it on this Windows machine. I can't test Mac or Linux here, so those stay untested and I will say so in `docs/STATUS.md`.

9. **Chrome for the end-to-end tests.** Chrome is installed at `C:\Program Files (x86)\Google\Chrome\Application\`. Playwright's `channel: 'chrome'` should find it. If it doesn't, I will point the config at that path.

10. **Contrast of white text on Cerulean and Raspberry.** My estimate is about 4 to 1, under the 4.5 target for small text. I use only bold labels of 14 px or more on them and will measure the final colors in Phase 8. If they fail, the fix is a slightly darker shade, which departs from the brand and needs your approval. **Decided:** measured at 3.96:1 (white on Cerulean) and 3.62:1 (white on Raspberry). The product owner chose to keep the brand colors as they are.

11. **"Visually stunning" can't be tested.** Tests check that the charts show the right data, not that they look good. Mockup 1 is the reference, and Phase 7 and Phase 8 each end with you looking at the screens.

12. **Decided: more Won deals in the sample data.** The sample data now has 12 Won deals, at least one in each of the last 6 months, 31 deals in all, so the bar chart and the line chart have data in every month. Mockup 1 still shows the earlier, smaller data set.

13. **Offline use can break quietly.** A chart or font library that calls out to the internet would work on a connected computer and fail elsewhere. The end-to-end tests block every request that isn't to the local app and fail if one is attempted.

14. **Sharing files between the backend and the frontend.** The frontend imports `shared/stages.json`, which sits outside `frontend/`, so Vite must be allowed to read it and TypeScript must be able to import JSON. The backend finds the file from the repo root, so the app has to be started from there, as the npm scripts do. The generated API types are only as fresh as the last `npm run api:types`, which is why `npm test` runs a check that fails when the file is out of date.

15. **Validation in three places can disagree.** The form (Zod), the request model (Pydantic), the entity and the service each check something, and a rule in one but not the others shows up as a confusing error. The rule is: the entity and service are the authority, Pydantic and Zod only check shape and answer quickly. The validation tests call the services without the web layer, and an end-to-end test checks that a 422 message appears next to the right field.

16. **Size.** This is a large build. Because each phase ends in something that runs, we can stop after any phase with a working app. The order puts the data rules first so the screens are built on tested ground.

## Proof

### Backend unit tests (pytest)

Each test uses a temporary database and a fixed "today".

| File | What it proves |
|---|---|
| `test_migrations.py` | A new database upgrades to the latest version and every table, constraint and index matches `tables.py` (a table change with no migration fails the test). Upgrade, downgrade, upgrade works. Existing rows survive an upgrade. A backup copy is made before a pending migration runs on an existing database, and none is made when there is nothing to apply. A database that already has a version table isn't treated as new, so it isn't seeded again. |
| `test_pipeline_rules.py` | The pure reorder function for the top, middle, bottom, the same place and an empty column, with no gaps or ties. Expected revenue against every case in `shared/expected-revenue-cases.json`, including fractional amounts and the round-half-up edge. Each stage's usual probability and open or closed status. |
| `test_migrations.py` | Foreign keys are on. Deleting an organization removes its contacts, deals and activities. Deleting a contact clears `contact_id` on its deals and removes its activities. Deleting a deal removes its activities. |
| `test_domain.py` | Every rule is called through the services, with no web layer. Entities: empty or blank name, probability below 0 and above 100, negative value, unknown stage, status or type, an activity with both or neither of contact and deal, a follow-up before the activity. Services: an organization, contact or deal that doesn't exist, a contact from another organization on a deal, a change of organization that would break that rule, editing or deleting a stage-change entry, and a move index outside the column. Each gives the right error (`ValidationFailed` with a message per field, `NotFound` or `Conflict`) and changes nothing in the database. The seed data passes the same rules. |
| `test_organizations_api.py` | Create, read, update and delete. Name is required. List shows contact and deal counts. Delete-impact counts are exact. |
| `test_contacts_api.py` | Create, read, update, delete. Status must be lead, qualified or customer. Organization is required. Filter by status. Delete-impact counts. |
| `test_deals_api.py` | Create, read, update, delete. Value is 0 or more, probability 0 to 100. A main contact from another organization is refused with a plain message. Changing a contact's or deal's organization that would break the rule is refused. A new deal starts at the top of its stage with the stage's probability. |
| `test_move_api.py`, `test_pipeline_rules.py` | Move to another column sets the stage, the probability and the position. A hand-set probability survives a move within the same column and is replaced on a stage change. Moving to Won or Lost sets the close date to today. Positions have no gaps or ties in both columns after any move. A move to the top, middle, bottom and the same place works. A move adds a "Moved from X to Y" entry, and a move within a column adds none. A bad stage or index is refused. Editing the stage through the update call behaves the same as a move. |
| `test_activities_api.py` | Log a note, call and email with and without a follow-up. Edit, delete and mark done. Stage-change entries cannot be edited or deleted (409). A contact's timeline includes its own entries and its deals' entries, newest first. A deal's timeline has only its own. An entry must have exactly one of contact or deal. |
| `test_dashboard_api.py` | On a small known data set: open pipeline value, expected revenue, revenue won this month, overdue count, the six monthly figures including zero months, the funnel values with Lost left out, the follow-up list order and its 14-day edge, done follow-ups left out, and the 10 latest activities. Marking a deal Won changes the figures. |
| `test_seed.py` | Counts are 8 organizations, 20 contacts (6, 7 and 7 by status), 31 deals (4, 4, 4, 3, 12, 4 by stage) and about 40 activities. 3 open deals are late. At least 5 follow-ups are due in 14 days, at least 3 overdue and some done. Each of the last 6 months has at least one won deal and some won revenue. Running the seed twice gives the same counts. A date other than today gives the same shape. |
| `test_api.py` | Each route through the test client: status codes, 404 for a missing record, 409 for a blocked action, 422 with `{"errors": {"field": "message"}}` for bad input and for input that fails an entity or service rule, and that the app only binds to `127.0.0.1`. |

### Frontend unit tests (Vitest)

| File | What it proves |
|---|---|
| `utils/money.test.ts` | `$48,000 USD` in full form, `$48K` in compact form, zero, and thousands separators. |
| `utils/dates.test.ts` | Late check on the day before, the day of and the day after the close date, and never late for Won or Lost. Follow-up labels: overdue by N days, due today, tomorrow, a date. |
| `utils/board.test.ts` | Column and board totals and expected revenue exclude Won and Lost from the board header, and change after a simulated move. Expected revenue matches every case in `shared/expected-revenue-cases.json`, the same file the backend test reads. |
| `utils/stages.test.ts` | The six stages come from `shared/stages.json` in the right order with their usual probabilities and open or closed status. |
| `utils/move.test.ts` | The pure drop-position function for moves to the top, middle, bottom and empty columns, within and between columns. |
| `features/pipeline/optimistic.test.ts` | The cache changes at once on a move, and goes back to the earlier state if the request fails. |
| `components/DataTable.test.tsx` | Typing in the search box filters rows. Clicking a heading sorts, clicking again reverses, and the arrow shows. |
| `components/DeleteConfirm.test.tsx` | The text lists the counts it is given, and nothing is deleted until confirm. |
| `components/RecordDialog.test.tsx` | Required fields show a message and block saving. The deal form only offers contacts from the chosen organization. |
| `components/Timeline.test.tsx` | Newest first, follow-up status shown, stage-change entries have no edit or delete buttons. |
| `components/Chips.test.tsx` | Each stage and status maps to its brand color and label. |
| `components/States.test.tsx` | The loading, empty and error states each render their message, and the error state offers a retry. |

### API types check

`npm run test:types` regenerates `src/api/schema.d.ts` from the backend and fails if the checked-in file is different. It runs first in `npm test`.

### End-to-end tests (Playwright in Chrome)

The suite starts the backend and frontend itself with a test database seeded for a fixed date. Every test fails on any console error, and each screen is screenshotted. Each file is written in the phase where its feature lands: `smoke.spec.ts` in Phase 3 and extended in Phase 8, `organizations`, `contacts`, `deals` and `persistence` in Phase 4, `activities` in Phase 5, `pipeline` in Phase 6, `dashboard` in Phase 7 and `screens` in Phase 8. `docs/plan-traceability.md` maps every spec ID to its phases and tests.

| File | Success criterion | Steps |
|---|---|---|
| `smoke.spec.ts` | SC 1 | Open the app and land on the dashboard. Visit all five sections and see data on each. Block every request that isn't to the local app and check that nothing fails and the fonts still load. |
| `records.spec.ts` | SC 2, 3 | Try to add one with no name and see the backend's message next to the Name field. Add an organization. Search for it. Sort by name both ways. Edit it. Delete one with contacts and deals: the confirmation lists the counts, cancelling changes nothing, confirming removes the organization, its contacts and its deals. Open one and see its contacts and deals. Reload and check. |
| `records.spec.ts` | SC 2, 3 | Add a lead, a qualified contact and a customer. Filter by each status, and with search at the same time. Sort. Edit. Delete a contact who is a main contact: the deal stays and shows no contact. Open a contact and see the organization link and deals. |
| `records.spec.ts` | SC 2, 3, 4 | Add a deal. The contact choice shows only people at the chosen organization. Search and sort by value and close date. Edit the stage and see the probability change. A deal with a past close date shows Late, and a Won one doesn't. Delete with confirmation. |
| `activities.spec.ts` | SC 5 | Log a call with a follow-up on a deal and a note on a contact. Both show newest first. Edit and delete one. Change a deal's stage and see the "Moved from…" entry with no edit or delete button. The contact's timeline shows its deals' entries. |
| `pipeline.spec.ts` | SC 4 | Drag a card to another column: stage, probability and totals change at once, and the deals table shows both. Drag a card higher and lower in its own column. Reload and check the order stayed. Drag to Won and see the stage-change entry and the close date. Add a deal in a column: it starts at that stage, at the top. Late cards show the label. Move a card with the keyboard. Force a server error and check the card goes back and a message shows. |
| `dashboard.spec.ts` | SC 6, 7 | Figures equal the values computed from the seed. The line chart, bar chart and funnel are on the page. Mark a deal Won and check the tiles and charts change. Add a follow-up and check it appears, then mark it done and check it leaves and the overdue count drops. |
| `records.spec.ts`, `pipeline.spec.ts` | SC 2 | Make a change, stop and restart the servers, and check the change is still there. Run `npm run seed` and check the sample data is back. |
| `screens.spec.ts` | SC 7, 8 | Visit every screen at 1440 px and at 1280 px wide and save a screenshot of each. Check the page doesn't scroll sideways (the pipeline board may scroll inside itself at 1280 px), that each screen has a visible heading, and that an empty search shows the empty state. |

### Checks by hand (SC 7 and SC 8)

Tests can't judge these, so before sign-off I will use the app in Chrome and give you the screenshots:

- Every section and every action in the intent, done the way a salesperson would.
- Each screen compared with mockup 1 and the brand: fonts, colors, tone, money shown with USD.
- The browser console open on every screen, with no errors.
- The dashboard looked at by you, for the "visually stunning" call.

### Coverage of the success criteria

| SC | Where it is proved |
|---|---|
| 1 | `smoke.spec.ts`, `test_seed.py`, manual check |
| 2 | `records.spec.ts`, `pipeline.spec.ts`, `test_migrations.py` and the record tests |
| 3 | `records.spec.ts` |
| 4 | `pipeline.spec.ts`, `test_move_api.py`, `test_pipeline_rules.py`, `board.test.ts`, `board.test.ts` |
| 5 | `activities.spec.ts`, `test_activities_api.py`, `Timeline.test.tsx` |
| 6 | `dashboard.spec.ts`, `test_dashboard_api.py` |
| 7 | `screens.spec.ts`, `dashboard.spec.ts`, and your review of the screens |
| 8 | The manual check above, plus every test passing and no console errors |
