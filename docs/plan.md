# Plan: building the Accountable MVP

This plan turns `docs/spec.md` into a sequence of work that can be checked at each step. The intent (`docs/intent.md`) and the spec stay the source of truth: requirement numbers (R1, R2, …) refer to the spec. No code has been written yet.

---

## 1. Files that change

Everything below is new, except the files marked *existing*. `README.md` is the course's guide and is not touched.

### Repo root

| File | Purpose |
|---|---|
| `package.json` | npm scripts `dev`, `test`, `seed`, plus `test:backend`, `test:frontend`, `test:e2e`; `frontend` as a workspace; `concurrently` and `@playwright/test` as dev dependencies |
| `package-lock.json` | lockfile |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: FastAPI, Uvicorn, SQLAlchemy, Pydantic, Faker; pytest and httpx for tests |
| `.gitignore` *(existing)* | add `node_modules/`, `.venv/`, `backend/data/`, `frontend/dist/`, `test-results/`, `playwright-report/` |
| `playwright.config.ts` | uses the installed Chrome (`channel: 'chrome'`), starts the backend and frontend on test ports with a test database |

### Backend: `backend/accountable/`

| File | Purpose |
|---|---|
| `__init__.py` | package marker |
| `main.py` | FastAPI app, router mounting under `/api`, startup creates and seeds a new database |
| `config.py` | `ACCOUNTABLE_DB` path; `today()` and `now()`, which tests can replace to freeze the date |
| `db.py` | engine, the four `Table` definitions, indexes, `create_all` |
| `schemas.py` | Pydantic request and response models, field validation (R20–R24) |
| `money.py` | dollars ↔ cents conversion |
| `rules.py` | stage rule (R31–R34), board moves, deletes (R40–R42), delete impact, timelines (R52), late check (R35) |
| `dashboard.py` | dashboard figures (R60–R66) |
| `routers/meta.py` | `GET /api/meta` |
| `routers/organizations.py` | organization endpoints |
| `routers/contacts.py` | contact endpoints |
| `routers/deals.py` | deal endpoints, including `move` |
| `routers/activities.py` | activity endpoints |
| `routers/dashboard.py` | `GET /api/dashboard` |
| `seed.py` | sample data generator, run by `npm run seed` |
| `tests/conftest.py` | temporary database per test, frozen `today`, test client, small factory helpers |
| `tests/test_*.py` | the backend tests listed in each phase below |

### Frontend: `frontend/`

| File | Purpose |
|---|---|
| `package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html` | Vite + React + TypeScript; `/api` proxied to the backend; Vitest config |
| `src/main.tsx`, `src/App.tsx` | entry, router, Query client, toaster |
| `src/theme/tokens.css`, `src/theme/global.css`, `src/theme/fonts.ts` | brand tokens (spec §5.1), base styles, Fontsource imports |
| `src/lib/format.ts` | money, percentages, dates, relative follow-up wording |
| `src/lib/stages.ts` | stage and status colours and labels (the order and probabilities come from `/api/meta`) |
| `src/lib/board.ts` | pure functions for board moves and column totals, used for the optimistic update |
| `src/api/client.ts` | typed fetch wrapper and error handling |
| `src/api/hooks.ts` | TanStack Query hooks and the cache invalidation for each change |
| `src/api/types.ts` | API response types |
| `src/components/Rail.tsx` | navigation rail |
| `src/components/PageHeader.tsx` | page headers, with the breadcrumb on detail pages |
| `src/components/DataTable.tsx` | TanStack Table with search, sort, paging, URL state |
| `src/components/Badge.tsx`, `LateMarker.tsx`, `Money.tsx` | small display pieces |
| `src/components/Dialog.tsx`, `ConfirmDialog.tsx` | Radix dialogs |
| `src/components/Timeline.tsx`, `ActivityForm.tsx` | timeline and activity logging |
| `src/components/Skeleton.tsx`, `EmptyState.tsx` | loading and empty states |
| `src/forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `schemas.ts` | React Hook Form + Zod forms |
| `src/pages/Dashboard.tsx` and `src/pages/dashboard/*` | pipeline strip, KPIs, revenue line, follow-ups, recent activity, funnel, won/lost bars |
| `src/pages/Pipeline.tsx` and `src/pages/pipeline/*` | board, column, card (dnd-kit) |
| `src/pages/Organizations.tsx`, `OrganizationPage.tsx` | list and detail |
| `src/pages/Contacts.tsx`, `ContactPage.tsx` | list and detail |
| `src/pages/Deals.tsx`, `DealPage.tsx` | list and detail |
| `src/test/setup.ts` | Testing Library setup |
| `src/**/*.test.ts(x)` | the frontend tests listed in each phase below |

### End to end: `e2e/`

| File | Purpose |
|---|---|
| `fixtures.ts` | a `page` fixture that fails the test on any console error or warning, page error, or request to a host other than localhost |
| `helpers.ts` | shared steps: unique names, choosing from a searchable select, reading the API |
| `*.spec.ts` | the end-to-end tests listed in each phase below |

### Docs

| File | Change |
|---|---|
| `docs/plan.md` | this plan |
| `docs/STATUS.md` *(existing)* | updated at the end of every phase; at the end, how to install, run, seed and test |

---

## 2. Order of work

The order follows spec §8, with one change: the backend stage rule (R31) moves forward from step 4 to step 3. A deal can't be edited correctly without it, and the `activities` table it writes to already exists after step 2. Step 4 then covers logging activities and showing timelines.

1. **Skeleton first.** Every later phase relies on the three test runners working through `npm test`. The console-error fixture is set up then too.
2. **Data before screens.** The tables and the seed come next, so every screen is built against realistic data from its first day.
3. **Backend before frontend in each phase.** Each phase writes and tests its endpoints with pytest, then builds the screens on top, then adds its end-to-end tests.
4. **Records before the board and the dashboard.** The board and the dashboard only read and move data that phases 3 and 4 already create and test.
5. **Dashboard last among the features.** It depends on every rule before it (stages, follow-ups, timelines), and its figures can only be checked once those rules are fixed.
6. **Finish with the full walk-through.** One end-to-end journey follows the success criteria, followed by a manual pass in a real browser.

Each phase ends with `npm test` passing, a look at the new screens in Chrome with an empty console, a `docs/STATUS.md` update, and a commit.

---

## 3. Risks

| Risk | Effect | How we handle it |
|---|---|---|
| **Dates depend on "today"** (late deals, follow-up windows, 12-month charts, the seed) | Tests that pass today fail on the 1st of a month or near midnight | All backend code gets the date from `config.today()`. Backend tests freeze it to fixed dates, including month ends and the 1st. End-to-end tests compare against what the API reports, never against hard-coded dates. |
| **Board ordering with dnd-kit across several columns** is the hardest UI piece | Cards jump, land in the wrong place, or the order is lost after a refresh | One backend `move` endpoint owns the ordering. The frontend's optimistic update uses a pure `applyMove` function with unit tests that check it gives the same result as the backend. End-to-end tests drag a card, reload, and check the order. |
| **Optimistic updates get out of step** with the server | The totals shown differ from the saved data | After every move, refetch the board and the dashboard. A unit test covers rollback when a save fails. |
| **Console noise** (Recharts sizing warnings, React key warnings, StrictMode double effects) breaks R6 | The e2e console fixture fails the tests | The fixture is in place from phase 1, so noise is caught as soon as it appears. Charts get explicit sizes in their containers. |
| **Cross-platform commands** (Windows paths, `rm`, env vars in scripts) | `npm run dev` or `seed` fails on Windows | Scripts call only `uv run`, `npm` and `concurrently`. The reset is done in Python, never with shell commands. Environment variables are set in Node and Python, not inline in npm scripts. |
| **Offline use** (fonts or assets fetched from the internet) breaks R3 | The app looks wrong without a network | Fonts come from Fontsource. The e2e fixture fails on any request that leaves localhost. |
| **SQLite foreign keys are off by default**, and turning them on needs a PRAGMA (raw SQL) | Orphan rows, or a breach of the "no raw SQL" rule | Deletes are carried out explicitly in `rules.py` in one transaction (spec §3). Backend tests check that no orphan references are left after each delete. |
| **Money rounding** | Totals off by a cent | Money is stored as integer cents and converted only at the API edge. Unit tests cover the conversion and the totals. |
| **The installed Chrome is missing or outdated** on the machine | E2E tests can't start | Document the requirement in `docs/STATUS.md`. The config names `channel: 'chrome'` explicitly, so the error says what's wrong. |
| **Ports already in use** | Tests hit the developer's running app and its data | E2E uses its own ports (backend 8100, frontend 5180), does not reuse an existing server, and uses its own `ACCOUNTABLE_DB`. |
| **Seed realism vs. speed** (about 800 rows, generated with Faker) | `npm test` gets slow | Seed with a fixed random seed and bulk inserts; aim for under 2 seconds. |
| **Scope drift from the mockup** | Time spent on extras the intent doesn't ask for | Spec §5 wins over the mockup, and spec §9 lists what's out of scope. Anything new is noted in `docs/STATUS.md` for later, not built. |
| **Colour contrast** of darkened Sea Green and Marigold text | Unreadable small text | A unit test computes the contrast ratio of each text token on white (≥ 4.5:1). |

---

## 4. Phases

Each phase lists its work, each item tagged with the spec IDs it addresses (requirement numbers and spec sections), then its **Proof**: the unit and end-to-end tests that must pass before the phase is done. The R numbers show what each test covers.

### Phase 1: Project skeleton

**Work**
- Root `package.json` with the workspace and scripts; `pyproject.toml` with uv; `.gitignore`. *Spec: R1, §1 Commands*
- FastAPI app with `GET /api/meta`; `config.py` with the database path and a `today()` that can be replaced. *Spec: R30, §1, §4 Meta*
- Vite app with the brand tokens, Fontsource fonts, the navigation rail, routes for every section (placeholder pages), and the `/api` proxy. *Spec: R1, R3, R5, §5.1, §5.3*
- `src/lib/format.ts` and `src/lib/stages.ts`. *Spec: §5.1 stage and status colours, §5.2*
- Vitest, pytest and Playwright set up; `npm test` runs all three; the e2e console and offline fixture. *Spec: R3, R6, §7*

**Proof**

Unit, backend (pytest):
- `test_meta.py`
  - stages are returned in order, New to Lost, with probabilities 10, 25, 50, 75, 100 and 0 (R30)
  - statuses are lead, qualified and customer; activity types are note, call and email
- `test_config.py`
  - `ACCOUNTABLE_DB` sets the database path
  - `today()` can be frozen

Unit, frontend (Vitest):
- `lib/format.test.ts`
  - `48500` shows as `$48,500 USD`; cents are shown only when not zero
  - compact money: `1234567` shows as `$1.2M`
  - `75%`
  - `12 Mar 2026`
  - `14:30`
- `lib/stages.test.ts`
  - each stage and status has its colour and text colour (spec §5.1)
- `theme/contrast.test.ts`
  - `--primary-text`, `--secondary-text`, `--info` and `--alert` reach 4.5:1 on white
- `components/Rail.test.tsx`
  - five items with the labels Home, Pipeline, Deals, Contacts and Orgs
  - the current route is marked active

End to end (Playwright):
- `smoke.spec.ts`
  - opening `/` lands on the Dashboard page with the rail (R1)
  - every rail link opens its section
  - no console errors and no requests leave localhost (R3, R6)

### Phase 2: Database and sample data

**Work**
- The four tables, with their indexes and the check on activities. *Spec: R2, R23, §3*
- A new database is created and seeded on startup; an existing one is never reseeded. *Spec: R1, R2, §1*
- `seed.py` and `npm run seed`. *Spec: R4, §6*
- The e2e test server resets the test database to the sample data before it starts. *Spec: §7*

**Proof**

Unit, backend:
- `test_db.py`
  - starting with no database file creates the tables and the sample data
  - starting with an existing database, even an empty one, leaves it as it is (spec §1)
  - an activity with neither a contact nor a deal is rejected by the check
- `test_seed.py`
  - counts: about 50 organizations, 150 contacts, 100 deals and 400 notes, calls and emails, within ±10%, plus the stage and status entries that match the deals' histories
  - at least eight industries
  - status mix about 50% lead, 25% qualified, 25% customer
  - about 35 open deals, 5–8 of them late; about 40 won and 25 lost, all within the last 12 months; won deals' contacts are customers
  - a few deals have a hand-set probability
  - every deal past New has stage-change entries that match its current stage
  - 8–12 overdue follow-ups and 8–12 due in the next 7 days
  - two seeds give the same names
  - the seed prints its summary line
  - board positions are dense within each stage
- `test_persistence.py`
  - data written through the API is still there after the engine is disposed and the app is created again (R2, restart)

End to end:
- `smoke.spec.ts` still passes against the seeded test database.

### Phase 3: Organizations, contacts and deals

**Work**
- CRUD endpoints, list figures (counts, open value, names, `is_late`) and delete-impact endpoints. *Spec: R2, R20–R24, R35, R43, §3, §4*
- The stage rule in `rules.py`, applied by `PUT /api/deals/{id}`. *Spec: R30–R34*
- Explicit deletes. *Spec: R40–R42*
- DataTable with search, three-way sort, paging at 25 and state in the URL. *Spec: R10, R11, R13, R15, §5.3, §5.4*
- Forms with Zod validation; ConfirmDialog with impact text. *Spec: R12, R14, R20–R25, R43, §5.4*
- List pages and detail pages with linked records, the contact status filter; stage badges and late markers. *Spec: R13, R16, R17, R35, §5.4, §5.5*

**Proof**

Unit, backend:
- `test_organizations.py`, `test_contacts.py`, `test_deals.py`
  - create, read, update and delete each record type
  - a missing name returns 422 with a field error
  - a bad email or website returns 422 (R24)
  - a negative value, or a probability outside 0–100, returns 422
  - 404 for a missing record
  - list figures are correct
  - contacts can be filtered with `?status=`
  - `is_late` holds only for open deals with a past close date (R35)
- `test_money.py`
  - `19.99` dollars is stored as `1999` cents and returned as `19.99`
- `test_stage_rule.py` (through `PUT`)
  - the probability resets to the stage's usual value, even if it was set by hand (R31.1)
  - a "Moved from Proposal to Negotiation" entry is linked to the deal and its main contact (R31.2)
  - a deal with no main contact gets the entry on the deal only
  - moving to Won or Lost sets the close date to today (R31.3)
  - Won promotes a lead to customer, with a status-change entry (R31.4); a customer stays a customer; Lost changes no status (R34)
  - a form that changes both stage and probability keeps the hand-set probability (R32)
  - a probability change alone is kept, with no timeline entry
  - the close date can be edited after Won (R33)
- `test_deletes.py`
  - deleting an organization keeps its contacts and deals, with the organization cleared (R40)
  - deleting a contact removes their contact-only activities and clears them from deal-linked activities; their deals are kept with no main contact (R41)
  - deleting a deal deletes all its activities, including stage changes (R42)
  - impact counts match what the delete then does (R43)
  - no orphan references remain
  - a failed delete leaves nothing half done

Unit, frontend:
- `components/DataTable.test.tsx`
  - search filters any visible text column, ignoring case (R10)
  - sort cycles ascending, descending, then off, and shows the direction (R11)
  - 25 rows a page, with the total count (R15)
  - search, sort and page are kept in the URL
- `forms/schemas.test.ts`
  - required fields
  - email and website formats
  - value ≥ 0 and probability 0–100 (R20–R24)
- `forms/DealForm.test.tsx`
  - choosing an organization narrows the contacts, with "show all"
  - choosing a contact fills in an empty organization (R25)
- `components/ConfirmDialog.test.tsx`
  - shows "Delete {name}?" and the impact sentence (R43)
  - focus starts on Cancel
  - nothing is called until Delete is pressed (R14)
- `components/Badge.test.tsx`, `LateMarker.test.tsx`
  - stage and status colours
  - "Late" text alongside the colour (spec §5.6)

End to end:
- `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts`
  - add a record through the dialog, then find it with search
  - sort by a column
  - edit it
  - delete it, checking the dialog's impact text
  - reload and check every change was kept (R2, R10–R15, success criterion 2)
  - clicking a row outside its actions opens the record's page (R13)
- `contacts.spec.ts`
  - the status filter shows its counts, and each option filters the table (R16)
- `detail-pages.spec.ts`
  - an organization shows its contacts and deals
  - a contact shows its organization and deals
  - a deal shows its details (success criterion 3)
- `deals.spec.ts`
  - changing a deal's stage in the edit form updates its stage and probability in the Deals table
  - late deals are marked in the table (R17)

### Phase 4: Activities and timelines

**Work**
- Activity endpoints, with the deal's main contact added automatically, 409 for system entries, and `done` toggling. *Spec: R23, R51, R53, R54, §4 Activities*
- Timeline endpoints for contacts, deals and organizations (merged). *Spec: R52*
- Timeline and ActivityForm components on the contact, deal and organization pages; the stage selector on the deal page. *Spec: R31, R50, R52–R54, §5.4 Timeline, §5.5*

**Proof**

Unit, backend:
- `test_activities.py`
  - logged from a deal: linked to the deal and its main contact
  - logged from a contact: linked to the contact only (R51)
  - an activity needs a contact or a deal, a type and a description (R23)
  - notes, calls and emails can be edited and deleted; system entries return 409 (R53)
  - `PATCH done` toggles and untoggles (R54)
  - a follow-up date is refused on system entries
- `test_timelines.py`
  - contact timeline: their own activities, stage changes of deals where they're the main contact, and their status changes
  - deal timeline: its own entries
  - organization timeline: entries from its contacts and its deals merged, with an entry linked to both counted once
  - newest first, ties broken by id (R52)

Unit, frontend:
- `lib/format.test.ts`
  - relative follow-up wording: "Due today", "Due tomorrow", "3 days overdue"
- `components/Timeline.test.tsx`
  - entries are shown in the order given
  - system entries are quieter, with no edit or delete
  - a follow-up shows "Follow up 14 Mar" with a checkbox; an overdue one also shows "Overdue" (R53, R54)
  - the empty state offers "Log the first one"
- `components/ActivityForm.test.tsx`
  - type and description are required
  - occurred-at defaults to now
  - the follow-up date is optional

End to end:
- `activities.spec.ts`
  - log a call with a follow-up on a contact; it appears at the top of their timeline
  - log a note on a deal; it appears on the deal's and the main contact's timelines and on the organization's
  - edit it and delete it
  - mark the follow-up done and then undo (R50–R54, success criterion 5)
  - change a deal's stage with the deal-page selector; "Moved from X to Y" appears on the deal's and the contact's timelines
  - win a deal whose contact is a lead; the contact becomes Customer, with a status entry (R31)

### Phase 5: Pipeline board

**Work**
- `POST /api/deals/{id}/move`; new deals at position 0; deletes keep positions dense. *Spec: R31, R72, R74, §3 Ordering*
- The board with dnd-kit (mouse and keyboard sensors), column and board totals, an optimistic update with rollback, and "Add deal" per column. *Spec: R70–R75, R35, §5.5 Pipeline*

**Proof**

Unit, backend:
- `test_move.py`
  - a move within a column reorders it, with positions dense from 0
  - a move across columns closes the gap in the old column and opens a slot in the new one
  - an index beyond the end is placed last
  - dropping a card where it already is changes nothing and writes no entry
  - a move across columns applies the stage rule (R31, R72)
  - a new deal goes to the top of its stage (R74)
  - deleting a deal closes its gap

Unit, frontend:
- `lib/board.test.ts`
  - `applyMove` gives the same order as the backend for moves within and across columns
  - column count, total and expected revenue (expected only for open stages)
  - board totals count open deals only (R73)
- `pages/pipeline/useMoveDeal.test.tsx`
  - totals change at once after a move
  - when the save fails, the board rolls back and an error toast is shown (R73)
- `pages/pipeline/Card.test.tsx`
  - name, organization, value with USD, probability, close date and initials are shown
  - a late deal shows "Late · N days" (R71)

End to end:
- `pipeline.spec.ts`
  - six columns, New to Lost (R70)
  - drag a card to another column with the mouse; its stage and probability change, the column and board totals change at once, and the Deals table shows the new stage and probability (R72, R73, success criterion 4)
  - drag a card up within its column; reload; it stays where it was dropped
  - move a card with the keyboard (Space, arrows, Space) (R75)
  - add a deal in the Proposal column; it starts at Proposal, at the top
  - drag a deal to Won; its close date becomes today
  - late cards are marked
  - clicking a card opens the deal

### Phase 6: Dashboard

**Work**
- `GET /api/dashboard`. *Spec: R60–R66, §4 Dashboard*
- The dashboard screen: the pipeline strip, the KPI and revenue panel, follow-ups, recent activity, the funnel, and won/lost by month. *Spec: R54, R60–R66, §5.5 Dashboard*
- Query invalidation, so the dashboard reflects every change. *Spec: R67, §4*

**Proof**

Unit, backend (`test_dashboard.py`, with `today` frozen and a small hand-made dataset):
- open pipeline value and count, and expected revenue (R60)
- won this month and last month, with the date frozen on the 1st and on the 31st
- win rate over the last 12 months only
- monthly data: exactly 12 months, ending with the current one, with zeros for empty months; a deal closed 13 months ago is left out (R61, R62)
- funnel: each band counts deals at that stage or later, open deals plus those won in the last 12 months, never lost ones, with counts (R63)
- stage breakdown: count, total and expected revenue per open stage (R64)
- follow-ups:
  - yesterday is overdue; today and today + 7 are coming up; today + 8 is left out
  - done follow-ups are left out
  - soonest first (R65)
- recent activity: the 10 latest entries of any kind (R66)

Unit, frontend:
- `pages/dashboard/*.test.tsx`, rendered from a fixture response:
  - every KPI shows its figure with USD
  - the strip shows six stage cards and a "6 late" badge
  - the follow-up checkbox calls the done endpoint
  - each chart has an accessible title
  - links go to the right records (spec §5.5, §5.6)

End to end:
- `dashboard.spec.ts`
  - every section shows data (success criterion 1)
  - open pipeline and expected revenue match totals computed from `GET /api/deals` in the test (success criterion 6)
  - winning a deal from its page raises "Won this month" and adds an entry to recent activity (R67)
  - a follow-up due tomorrow, added on a contact, appears under Coming up; marking it done removes it (R65, R67)
  - a strip card, a funnel band and a follow-up link go to the right pages

### Phase 7: Journey, manual pass and polish

**Work**
- One end-to-end journey through every success criterion. *Spec: §7; intent success criteria 1–6*
- Visual polish: skeleton loading states, focus rings, reduced motion, empty states, the layout at 1024 px and up. *Spec: R5, §5.2, §5.6*
- A manual pass in Chrome, the way a salesperson would use it. *Spec: R6, §7; intent success criteria 7–8*
- `docs/STATUS.md` with how to install, run, seed and test. *Spec: R1, R4, §1 Commands*

**Proof**

Unit, backend:
- `test_seed_command.py`
  - running the seed command on a database with changes brings back exactly the sample data (R4)

End to end:
- `journey.spec.ts`, one test as a salesperson:
  1. land on the dashboard
  2. add an organization, a lead contact and a deal
  3. log a call with a follow-up
  4. move the deal across the board to Won
  5. check that the contact is now a customer, the timelines show each step, and the dashboard figures changed
  6. reload and check that everything is still there (success criteria 1–6)
- `layout.spec.ts`
  - at 1280 px and 1024 px wide every page fits with no horizontal page scroll (the board scrolls inside itself); below 860 px the rail becomes a top row (R5, R70, §5.3)
- `offline.spec.ts`
  - every page loads with requests outside localhost blocked, and the fonts are the brand fonts (R3)
- All specs pass with the console fixture, so there are no errors or warnings anywhere (R6).

Manual (success criterion 8, recorded in `docs/STATUS.md`):
- Every section and every action is used in Chrome, and each screen is checked by eye against spec §5 and mockup B, with the console open and empty.
- `npm run seed` is run, and the sample data is back.
- The app is stopped and started again, and the changes are still there.

---

## 5. Requirement coverage

Every requirement in the spec, the phase that builds it, and the tests that prove it. A requirement with no test here is a gap in the plan.

| Spec ID | Requirement | Phase | Proof |
|---|---|---|---|
| R1 | One command starts the app; lands on the Dashboard | 1, 7 | `smoke.spec.ts`, `journey.spec.ts` |
| R2 | Changes kept after refresh and restart | 2, 3 | `test_persistence.py`, `organizations/contacts/deals.spec.ts`, `journey.spec.ts` |
| R3 | Works offline | 1, 7 | e2e fixture (no requests leave localhost), `offline.spec.ts` |
| R4 | `npm run seed` resets the data | 2, 7 | `test_seed.py`, `test_seed_command.py`, manual pass |
| R5 | Light mode, 1280 px and up, usable at 1024 px | 1, 7 | `layout.spec.ts` |
| R6 | No console errors or warnings | 1–7 | e2e console fixture on every spec, manual pass |
| R10 | Table search | 3 | `DataTable.test.tsx`, records e2e specs |
| R11 | Three-way column sort | 3 | `DataTable.test.tsx`, records e2e specs |
| R12 | "Add" button opens a form dialog | 3 | records e2e specs |
| R13 | Row Edit and Delete; row click opens the record | 3 | records e2e specs |
| R14 | Delete asks first | 3 | `ConfirmDialog.test.tsx`, records e2e specs |
| R15 | Paging at 25 with total count | 3 | `DataTable.test.tsx` |
| R16 | Contacts status filter with counts | 3 | `test_contacts.py`, `contacts.spec.ts` |
| R17 | Late deals marked in the Deals table | 3 | `LateMarker.test.tsx`, `deals.spec.ts` |
| R20–R22 | Organization, contact and deal fields | 3 | `test_organizations/contacts/deals.py`, `schemas.test.ts` |
| R23 | Activity fields | 2, 4 | `test_db.py` (check), `test_activities.py`, `ActivityForm.test.tsx` |
| R24 | Validation, inline errors, 422 | 3 | `test_organizations/contacts/deals.py`, `schemas.test.ts` |
| R25 | Deal form narrows contacts and fills organization | 3 | `DealForm.test.tsx` |
| R30 | Stages and usual probabilities | 1 | `test_meta.py`, `stages.test.ts` |
| R31 | Stage rule (probability, entry, close date, promotion) | 3, 4, 5 | `test_stage_rule.py`, `test_move.py`, `activities.spec.ts`, `pipeline.spec.ts` |
| R32 | Hand-set probability kept until the stage changes | 3 | `test_stage_rule.py` |
| R33 | Close date editable after closing | 3 | `test_stage_rule.py` |
| R34 | Status never lowered | 3 | `test_stage_rule.py` |
| R35 | Late deal definition | 3, 5 | `test_deals.py`, `Card.test.tsx`, `pipeline.spec.ts` |
| R40 | Organization delete | 3 | `test_deletes.py`, `organizations.spec.ts` |
| R41 | Contact delete | 3 | `test_deletes.py`, `contacts.spec.ts` |
| R42 | Deal delete | 3 | `test_deletes.py`, `deals.spec.ts` |
| R43 | Delete dialog states the effect with counts | 3 | `test_deletes.py`, `ConfirmDialog.test.tsx`, records e2e specs |
| R50 | Log activity with optional follow-up | 4 | `ActivityForm.test.tsx`, `activities.spec.ts` |
| R51 | Activity links (deal adds its main contact) | 4 | `test_activities.py`, `activities.spec.ts` |
| R52 | Timelines, newest first; organization merged | 4 | `test_timelines.py`, `Timeline.test.tsx`, `activities.spec.ts` |
| R53 | Edit and delete user entries; system entries locked | 4 | `test_activities.py`, `Timeline.test.tsx`, `activities.spec.ts` |
| R54 | Tasks marked done and undone | 4, 6 | `test_activities.py`, `Timeline.test.tsx`, dashboard tests |
| R60 | KPI figures | 6 | `test_dashboard.py`, dashboard unit tests, `dashboard.spec.ts` |
| R61 | Revenue line chart, 12 months | 6 | `test_dashboard.py`, dashboard unit tests |
| R62 | Won and lost bar chart | 6 | `test_dashboard.py`, dashboard unit tests |
| R63 | Funnel | 6 | `test_dashboard.py` |
| R64 | Stage breakdown | 6 | `test_dashboard.py`, dashboard unit tests (pipeline strip) |
| R65 | Overdue and coming-up follow-ups | 6 | `test_dashboard.py`, `dashboard.spec.ts` |
| R66 | Recent activity | 6 | `test_dashboard.py`, `dashboard.spec.ts` |
| R67 | Dashboard reflects changes at once | 6 | `dashboard.spec.ts`, `journey.spec.ts` |
| R70 | Six columns, scroll sideways | 5 | `pipeline.spec.ts`, `layout.spec.ts` |
| R71 | Card contents, late marker, opens the deal | 5 | `Card.test.tsx`, `pipeline.spec.ts` |
| R72 | Drag between and within columns; order kept | 5 | `test_move.py`, `board.test.ts`, `pipeline.spec.ts` |
| R73 | Board and column totals, optimistic with rollback | 5 | `board.test.ts`, `useMoveDeal.test.tsx`, `pipeline.spec.ts` |
| R74 | "Add deal" per column, at the top | 5 | `test_move.py`, `pipeline.spec.ts` |
| R75 | Keyboard dragging | 5 | `pipeline.spec.ts` |

Spec sections without requirement numbers:

| Spec section | Phase | Proof |
|---|---|---|
| §1 Architecture, libraries and commands | 1 | `npm test` runs all three suites; manual pass |
| §3 Data model | 2 | `test_db.py`, `test_money.py` |
| §4 API | 1–6 | backend tests per router |
| §5.1 Brand foundations | 1, 7 | `stages.test.ts`, `contrast.test.ts`, manual check against mockup B |
| §5.2 Tone and formatting | 1, 4 | `format.test.ts` |
| §5.3 Layout and navigation | 1, 3, 7 | `Rail.test.tsx`, `DataTable.test.tsx` (URL state), `layout.spec.ts` |
| §5.4 Shared components | 3, 4 | component unit tests |
| §5.5 Screens | 3–6 | page unit tests, e2e specs, manual check |
| §5.6 Accessibility and polish | 3–7 | `LateMarker.test.tsx`, `Timeline.test.tsx`, chart titles in dashboard tests, `pipeline.spec.ts` (keyboard), manual pass |
| §6 Sample data | 2 | `test_seed.py` |
| §7 Testing | 1–7 | the whole suite; intent success criterion 8 by the manual pass |
