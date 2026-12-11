# Plan: building the Accountable MVP

How to build what `docs/changes/mvp/intent.md` asks for and `docs/spec.md` describes, with the stack in `docs/TECH_STACK.md` and the look of mockup C (`docs/mockups/c-command.html`). The spec is the authority on behavior. This plan says where things go, in what order, what could go wrong, and how we prove it works.

## Files that change

Nothing exists yet apart from `docs/`, so almost every file is new.

### Root

| File | What it is |
| --- | --- |
| `package.json` | npm workspace with `frontend/`. Scripts: `dev`, `test`, `test:backend`, `test:frontend`, `test:e2e`, `seed`. Dev dependencies: `concurrently`, `@playwright/test` |
| `package-lock.json` | Lock file |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: `fastapi`, `uvicorn`, `sqlalchemy`; dev group: `pytest`, `httpx2` (which Starlette's test client needs) |
| `playwright.config.ts` | End-to-end config: installed Chrome (`channel: 'chrome'`), one worker, two `webServer` entries on test ports with a test database |
| `AGENTS.md` | Add the three commands |
| `docs/STATUS.md` | How to install and run, and what's done |

The database file goes in `data/`, which `.gitignore` already covers through `*.db`.

### Backend (`backend/`)

| File | What it does |
| --- | --- |
| `__init__.py` | Marks the package |
| `main.py` | FastAPI app. On startup, creates the tables and seeds if the database is new. Includes the routers. Turns `RuleError` into 400 and `ConflictError` into 409, each with a JSON `detail` |
| `db.py` | Engine from `ACCOUNTABLE_DB` (default `data/accountable.db`, folder created if missing), the `MetaData` and the five `Table` definitions, the foreign-key setting on connect, and `create_all` |
| `schemas.py` | Pydantic models for every request and response |
| `rules.py` | Pure functions with no database: `STAGES`, `OPEN_STAGES`, `DEFAULT_PROBABILITY`, `is_late(deal, today)`, `follow_up_state(activity, today)`, `stage_change_effects(old_stage, new_stage, today)` |
| `repo/organizations.py` | Organization queries: list with counts and open value, get with contacts and deals, create, update, delete (refuses if it has deals, unlinks contacts) |
| `repo/contacts.py` | The same for contacts. Delete removes the contact's own activities and clears `contact_id` on their deals |
| `repo/deals.py` | The same for deals, plus `move(deal_id, stage, position, today)`. Stage changes go through one function, `change_stage`, used by both update and move: it records the stage change, resets probability, sets the close date on Won and Lost, and makes the main contact a customer on Won |
| `repo/activities.py` | Create, update, delete. Checks there's exactly one of `contact_id` and `deal_id` |
| `timeline.py` | Deal timeline and contact timeline, merged and sorted newest first |
| `dashboard.py` | Every dashboard figure, series and list, given a connection and `today` |
| `routes/organizations.py`, `routes/contacts.py`, `routes/deals.py`, `routes/activities.py`, `routes/dashboard.py` | Thin routers: read the request, call the repo, return the schema. They pass `date.today()` and `datetime.now()` in, so nothing below the routes reads the clock |
| `seed.py` | `build_sample_data(today)` returns the records, `reset(engine, today)` wipes and inserts them. Running `uv run python -m backend.seed` resets the database |
| `tests/conftest.py` | A fresh SQLite file per test in `tmp_path`, a FastAPI `TestClient`, and small factories (`make_org`, `make_contact`, `make_deal`, `make_activity`) |
| `tests/test_*.py` | Listed under Proof |

### Frontend (`frontend/`)

| File | What it does |
| --- | --- |
| `package.json` | React, React DOM, React Router, TanStack Query, TanStack Table, Recharts, dnd-kit (`core`, `sortable`), Radix (`dialog`, `alert-dialog`, `dropdown-menu`, `popover`), `cmdk` for type-to-search pickers, `sonner` for confirmations, `lucide-react`, Fontsource (`instrument-sans`, `instrument-serif`, `jetbrains-mono`). Dev: Vite, TypeScript, Vitest, Testing Library, jsdom |
| `vite.config.ts` | Proxies `/api` to `http://localhost:${API_PORT ?? 8000}`, so the end-to-end run can use another port. Vitest config with jsdom |
| `tsconfig.json`, `index.html` | Standard Vite React TypeScript setup |
| `src/main.tsx` | Fonts, global CSS, `QueryClientProvider`, router, and `sonner`'s `Toaster` at top-center, styled from `tokens.css` |
| `src/App.tsx` | Layout (rail and content) and the routes `/`, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline` |
| `src/styles/tokens.css` | Brand colors, stage and status colors, radii, spacing, fonts as CSS variables |
| `src/styles/global.css` | Page background, type, buttons, chips, panels, Midnight band |
| `src/api/client.ts` | `fetch` wrapper that throws with the backend's `detail` |
| `src/api/types.ts` | TypeScript types matching `backend/schemas.py` |
| `src/api/queries.ts` | One TanStack Query hook per endpoint, and the mutations, which invalidate what they change |
| `src/lib/format.ts` | `money`, `moneyCompact`, `formatDate`, `formatDateTime`, `daysLate`. Dates are parsed from `YYYY-MM-DD` by hand, never with `new Date('YYYY-MM-DD')` |
| `src/lib/stages.ts` | Stage order, colors, text colors, usual probabilities, open or closed |
| `src/components/Rail.tsx` | The 76 px icon rail |
| `src/components/PageHeader.tsx` | Title, optional subtitle, actions |
| `src/components/StageChip.tsx`, `StatusChip.tsx` | Chips |
| `src/components/DataTable.tsx` | TanStack Table with global search, sortable headings with arrows, row click, actions menu, both empty states |
| `src/components/ConfirmDialog.tsx` | Radix alert dialog. Shows the delete message, or only Close when the delete is refused |
| `src/components/FormDialog.tsx` | Radix dialog shell for every form. A failed save shows its message inside the form, never as a toast |
| `src/components/Picker.tsx` | Type-to-search select (Radix popover and `cmdk`) for organizations and contacts. The popover renders inside the dialog, not in a portal, so its list scrolls. Each option's value is the record's id, with the name as the searchable keyword, so two people with the same name stay apart. Optional pickers start with a "No organization" or "No contact" choice that clears the field |
| `src/components/Timeline.tsx` | Timeline entries, done checkbox, Edit and Delete on activities |
| `src/components/ProbabilityRing.tsx` | Small SVG ring with the percentage inside |
| `src/forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | Controlled forms with field errors |
| `src/forms/deleteMessages.ts` | Builds each delete message from counts, using "their" for contacts |
| `src/pages/Organizations.tsx`, `OrganizationDetail.tsx`, `Contacts.tsx`, `ContactDetail.tsx`, `Deals.tsx`, `DealDetail.tsx` | Tables and detail pages |
| `src/pages/Dashboard.tsx` | Lays out the dashboard grid |
| `src/dashboard/SummaryBand.tsx`, `RevenueChart.tsx`, `WonLostChart.tsx`, `Funnel.tsx`, `FollowUps.tsx`, `RecentActivity.tsx` | The dashboard's parts. Revenue and won/lost use Recharts. The funnel is a small SVG component, since it needs mockup C's centered bands and tapers. It measures its panel with a `ResizeObserver` and redraws, has a hover tooltip for each band, and has an `aria-label` and a visually hidden table of the figures |
| `src/dashboard/funnelGeometry.ts` | Pure function: band widths, taper points and "share kept" from the funnel figures and a width. A $0 first stage gives zero-width bands, and "share kept" after a $0 stage shows "–", never `NaN` or `Infinity` |
| `src/pages/Pipeline.tsx` | Board page: header totals, stage strip, columns |
| `src/pipeline/boardMath.ts` | Pure functions: `moveCard(board, id, toStage, toIndex)`, `columnTotals(deals)`, `boardTotals(board)` |
| `src/pipeline/Column.tsx`, `DealCard.tsx` | dnd-kit sortable column and card |
| `src/**/*.test.ts(x)` | Listed under Proof |

### End-to-end (`e2e/`)

| File | What it does |
| --- | --- |
| `fixtures.ts` | Extends Playwright's `test` so any console error or page error fails the test |
| `helpers.ts` | `uniqueName(prefix)`, `dragCard(page, card, target)` with stepped mouse moves for dnd-kit |
| `*.spec.ts` | Listed under Proof |

## Order of work

Each phase ends with its tests passing before the next one starts.

### Phase 1: Skeleton that runs

1. Root `package.json` with the workspace and scripts. `pyproject.toml` via `uv init` and `uv add`. `frontend/` from the Vite React TypeScript template.
2. `backend/main.py` with `GET /api/health`, and `vite.config.ts` proxying `/api`.
3. Scripts, all cross-platform with no shell-specific syntax:
   - `dev`: `concurrently` runs `uv run uvicorn backend.main:app --reload --port 8000` and `npm run dev -w frontend`
   - `seed`: `uv run python -m backend.seed`
   - `test`: `npm run test:backend && npm run test:frontend && npm run test:e2e`
4. One trivial test in each runner, and `playwright.config.ts` starting both servers.

Done when `npm run dev` shows a page that has fetched `/api/health`, and `npm test` passes.

### Phase 2: Data, rules and sample data

1. `db.py` tables:
   - `organizations`: `id`, `name`, `website`, `industry`, `notes`, `created_at`
   - `contacts`: `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (nullable), `status`, `created_at`
   - `deals`: `id`, `name`, `organization_id` (not null), `contact_id` (nullable), `stage`, `value`, `probability`, `close_date`, `position`, `created_at`
   - `activities`: `id`, `type`, `contact_id` (nullable), `deal_id` (nullable), `description`, `happened_at`, `follow_up_date` (nullable), `done`
   - `stage_changes`: `id`, `deal_id`, `from_stage`, `to_stage`, `changed_at`
2. `rules.py` and its tests.
3. `seed.py`: fixed, invented names with deals, activities and stage histories laid out relative to `today`. It must hit the spec's sample data numbers. The first start seeds only when `organizations` is empty.

Done when the rules and seed tests pass, and `npm run seed` creates a database that matches the spec's numbers.

### Phase 3: API

1. Repos and routes for organizations, contacts, deals and activities, including every delete rule and `move`.
2. `timeline.py`, then `dashboard.py` with every figure from the spec:
   - **Revenue and won/lost series:** 12 months ending with the current month, months with nothing included as 0.
   - **Funnel:** from stage history.
   - **Follow-ups:** overdue, then the next 7 days.
   - **Recent activity:** the 10 newest entries.

Done when the API tests pass and the dashboard tests' figures match hand-worked numbers.

### Phase 4: Frontend shell and tables

1. Tokens, fonts, global CSS, the rail, routing and `PageHeader`.
2. `format.ts`, `stages.ts`, the API client and the query hooks.
3. `DataTable`, `FormDialog`, `ConfirmDialog`, `Picker`, the chips and the toasts.
4. Organizations, Contacts (with the status filter in `?status=`) and Deals: tables, forms, delete messages.
5. Detail pages, `Timeline`, and `ActivityForm`, including follow-ups and marking them done.

Done when the formatting and table unit tests pass, and the tables, filter and delete end-to-end tests pass.

### Phase 5: Pipeline

1. `boardMath.ts` and its tests first.
2. The board with dnd-kit `SortableContext` per column and `DragOverlay`, using pointer and keyboard sensors.
3. On drop:
   - update the query cache with `moveCard` at once, so the totals change straight away
   - call `POST /api/deals/{id}/move`
   - on error, roll back and show a toast
   - on success, refresh the deals and the dashboard queries
4. The "+" button in each stage's header opens `DealForm` with that stage set.
5. Late cards show the tint, the chip and the Raspberry date.

Done when the board math unit tests and the pipeline end-to-end tests pass.

### Phase 6: Dashboard

1. `SummaryBand`, `RevenueChart` and `WonLostChart`, with tooltips on hover. Then `Funnel`, `FollowUps` (marking done uses the activity update) and `RecentActivity`.
2. Lay them out on the grid as in mockup C.

Done when the dashboard end-to-end tests pass.

### Phase 7: Finish and check

1. Compare each page with `docs/mockups/c-command.png` using Playwright screenshots, and fix differences in spacing, type and color.
2. Add empty states, check focus rings, and make the keyboard reach the dialogs and the board.
3. Update `docs/STATUS.md` with the install and run steps (`npm install`, `uv sync`, then `npm run dev`; no Playwright browser download is needed, since the tests use the installed Chrome) and `AGENTS.md` with the commands.
4. Run `npm test`, then use every section by hand in Chrome with the console open (success criterion 8).

## Risks

| Risk | What could go wrong | How we handle it |
| --- | --- | --- |
| Drag and drop | dnd-kit across six sortable columns is the most fiddly part: a card dropped into an empty column, a drop on the column rather than a card, a move within the same column, and the order surviving a refresh | All the moving logic is in `boardMath.moveCard` and the backend's `move`, both unit tested for every case. Each column is a droppable area as well as a sortable list. The backend renumbers positions from 0 in a single transaction |
| Dragging in end-to-end tests | Playwright's `dragTo` can be too quick for dnd-kit's pointer sensor, which makes the tests flaky | `dragCard` uses `page.mouse` with `down`, several stepped moves and `up`. The sensor's activation distance is set to a few pixels. After a drop, the tests wait for the `move` response |
| Dates off by one | `new Date('2026-12-09')` is midnight UTC, which shows as Dec 8 west of Greenwich. Late and overdue could disagree between screens | The backend works out every late, overdue and upcoming flag. The frontend never parses a date-only string with `Date`. `format.ts` has tests for it |
| Tests depending on today | The sample data and figures move with the date, so fixed numbers in tests would break | Backend logic takes `today` as an argument, and the tests use a fixed day with their own data. End-to-end tests compare before and after, or look for records they created, never fixed totals |
| Tests sharing a database | End-to-end tests change data, and parallel or repeated runs could clash | The tests use their own database (`ACCOUNTABLE_DB=data/e2e.db`), reseeded when their backend starts. Ports are 8001 and 5174, so a running `npm run dev` doesn't get in the way. One worker. Each test makes records with unique names |
| Foreign keys and "no raw SQL" | SQLite ignores foreign keys unless a pragma is set on each connection, and setting it is a driver-level statement | One `connect` event listener turns the setting on. It's a connection setting, not a query, and it's the only one. Every delete rule is also carried out in code inside a transaction, so the behavior doesn't depend on cascades |
| Windows | Setting environment variables inline (`FOO=1 cmd`) and `rm -rf` don't work in npm scripts on Windows | No environment variables in scripts. Defaults live in code, and Playwright passes them through `webServer.env`. File handling is in Python |
| Offline | Fonts or any other asset loaded from a CDN would break with no internet connection | Fontsource packages are bundled by Vite. There are no external URLs |
| Funnel from history | If the seeded stage histories don't fit the current stages, the funnel and timelines look wrong | `seed.py` builds each deal's history from a stage path, and a test checks every deal's history ends at its current stage |
| Stage-change rules in two places | Dragging and editing could drift apart | Both go through `repo.deals.change_stage`. The frontend shows what the backend returns, apart from the optimistic move, which is replaced by the server's data straight after |
| Picker inside a dialog (`cmdk`) | The dialog's scroll lock stops the picker's list scrolling. Two contacts with the same name collide, because `cmdk` tells options apart by their value. An optional field can't be cleared. Tests can't find options drawn outside the dialog | The popover renders inside the dialog. Option values are ids, and names are search keywords. Optional pickers have a "No …" choice. Tests find options by role (`option`) on the page. `Picker.test.tsx` covers duplicate names and clearing |
| Toasts (`sonner`) | While a Radix dialog is open, the rest of the page can't be clicked and is hidden from screen readers, so a toast shown then can't be dismissed or read. A toast in a corner can cover a row's actions menu and make Playwright's clicks fail. The default look doesn't match the brand | Toasts are only for successes after a dialog closes, and for the pipeline's "couldn't move" error. Save errors show inside the form. The `Toaster` sits at top-center, away from tables and buttons. Tests never wait on a toast still being there. Styled from `tokens.css` |
| Custom SVG funnel | A $0 first stage (every deal deleted) gives `NaN` widths and a React console error, which would fail every end-to-end test. A fixed-size SVG doesn't fit its panel when the window changes size. Unlike Recharts it has no tooltip or screen-reader text of its own | The maths is in `funnelGeometry.ts` and is safe with $0. It's unit tested, and a component test renders the dashboard with no data and fails on any console error. The component redraws through a `ResizeObserver` and has its own tooltip, `aria-label` and hidden table |
| Look drifting from mockup C | Recharts defaults (fonts, grid, colors) and Radix defaults don't look like the mockup | Charts are styled from `tokens.css` values. Phase 7 compares screenshots with the mockup |

**Decided against:**
- **An ORM:** ruled out by the stack.
- **A client state library:** TanStack Query's cache is enough.
- **Test-only API endpoints:** the end-to-end database is reset by reseeding when its server starts.
- **Pagination:** the tables hold dozens of rows.
- **Recharts' built-in funnel:** it can't draw mockup C's separated bands.
- **A combobox library other than `cmdk`:** it pairs with the Radix popover that's already in use.

## Proof

### Backend unit tests (pytest, `backend/tests/`)

**`test_rules.py`**
- usual probability for each of the six stages
- `is_late`:
  - true for an open deal whose close date is yesterday
  - false when the close date is today
  - false for Won and Lost, whatever the date
- `follow_up_state`:
  - overdue (before today)
  - upcoming (today, and today + 7)
  - neither (today + 8)
  - neither when done, or when there's no follow-up date

**`test_deals.py`**
- creating a deal:
  - without an organization is refused with 400
  - without a main contact works
  - takes the stage's usual probability when none is given
  - goes to the top of its column
- changing stage by `PUT`:
  - records a stage change
  - resets a hand-set probability
  - sets the close date to today on Won and on Lost
  - makes the main contact a customer on Won
- a hand-set probability with no stage change is kept
- reopening a won deal: the new stage's probability, the close date kept, the contact still a customer
- `move`:
  - to another column, at the top, middle and end, renumbers both columns
  - within the same column, up and down
  - into an empty column
  - the order survives a fresh read
- the list includes expected revenue and the late flag
- deleting a deal removes its activities and stage changes

**`test_organizations.py`**
- the list counts contacts and open deals and sums open value
- get includes contacts and deals
- deleting an organization with deals is refused with 409 and the message from the spec, and nothing changes
- deleting one with no deals keeps its contacts, with no organization

**`test_contacts.py`**
- the list filters by status, and its counts are right
- get includes the counts used in the delete message
- deleting a contact:
  - removes their own activities
  - keeps activities on their deals
  - keeps their deals with no main contact

**`test_activities.py`**
- create on a contact and on a deal
- refused with neither, and with both
- edit
- mark done
- delete

**`test_timeline.py`**
- deal timeline: its activities and stage changes, newest first
- contact timeline: its own activities, plus the activities and stage changes of deals where they're the main contact
- changing a deal's main contact moves its entries to the new contact's timeline

**`test_dashboard.py`** (fixed `today` and hand-built data)
- revenue won this month and last month
- open pipeline value and count
- expected revenue
- win rate over 12 months
- the 12 monthly revenue and won/lost values, including empty months and nothing from 13 months ago
- the funnel, including a lost deal counted up to its furthest stage
- open stage totals
- follow-ups: overdue (oldest first), then upcoming (soonest first); done and later ones left out
- recent activity: 10 newest, activities and stage changes mixed
- winning a deal changes the figures

**`test_persistence.py`**
- data written through one engine is all there through a new engine on the same file (a restart)
- startup seeds a new database and leaves an existing one alone

**`test_seed.py`**
- counts within the spec's ranges:
  - 12 organizations, at least 6 industries
  - 40 contacts at every status, some with no organization
  - 30 deals at every stage, 3 or 4 late
  - 80 activities: some overdue and some upcoming follow-ups, some done
- every deal's stage history ends at its current stage
- reset replaces changed data

### Frontend unit tests (Vitest, `frontend/src/`)

**`lib/format.test.ts`**
- `money(48500)` is "$48,500"
- compact money: "$1.2M", "$614K"
- `formatDate('2026-03-04')` is "Mar 4, 2026" in any time zone (run with `TZ` set west of UTC)
- date and time format

**`pipeline/boardMath.test.ts`**
- `moveCard`: to another column at an index, within a column up and down, into an empty column
- `columnTotals` and `boardTotals` after a move, with only open deals in the board totals
- Won expected revenue equals its value, and Lost's is $0

**`components/DataTable.test.tsx`**
- search matches any text column, ignoring case
- clicking a heading sorts ascending, then descending, with the arrow
- "no records" and "no matches" empty states

**`forms/deleteMessages.test.ts`**
- each delete message, including the refused organization and "their" for contacts

**`components/Picker.test.tsx`**
- typing filters the options by name
- with two contacts both called "Sam Lee", choosing the second sets the second's id, and only one option is highlighted at a time
- the "No contact" choice clears the field
- the list is rendered inside the dialog

**`components/FormDialog.test.tsx`**
- a failed save shows the backend's message inside the form, keeps the dialog open, and shows no toast

**`dashboard/funnelGeometry.test.ts`**
- band widths are in proportion to the values, the first band is the full width, and the bands are centered
- "share kept" for each stage after the first
- all stages $0: every width is 0 and nothing is `NaN` or `Infinity`
- a $0 stage followed by a non-zero one: "share kept" is "–"

**`dashboard/Dashboard.test.tsx`**
- renders the whole dashboard with no deals, no activities and every figure $0, with `console.error` watched: no errors, and the funnel shows $0 for each stage

### End-to-end tests (Playwright Test, `e2e/`, installed Chrome)

Every test uses the console-error fixture. Each maps to the intent's success criteria (SC).

**`dashboard.spec.ts`** (SC 1, 6, 7)
- `/` opens the dashboard
- the summary band shows four figures
- a line chart, a bar chart and the funnel are visible
- hovering a funnel band shows its tooltip
- the funnel still fits its panel after the window is resized
- follow-ups show overdue and upcoming items
- recent activity has entries

**`organizations.spec.ts`** (SC 2, 3)
- add an organization, find it by searching, sort by name both ways, edit it, and see the change after reload
- open it and see its contacts and deals
- delete one with no deals: the message says its contacts will be kept, and it's gone after reload
- try to delete one with deals: refused with the message

**`contacts.spec.ts`** (SC 2, 3)
- add a lead, a qualified contact and a customer
- the status filter shows only that status and survives reload
- search, sort, edit
- in the form, choose an organization by typing into the picker, scrolling its list to a later option, then clearing it with "No organization"; the saved contact has no organization
- the detail page links to the organization
- delete: the message gives the counts, and the contact is gone after reload

**`deals.spec.ts`** (SC 2, 3, 4)
- add a deal, search, sort by value and by close date, edit its stage and see the probability change
- a late deal shows "Late"
- the detail page links to the organization and the contact
- delete with its message

**`pipeline.spec.ts`** (SC 4)
- drag a card from Qualified to Proposal:
  - the column and board totals change at once
  - the card shows 50%
  - after reload it's still in Proposal at the same place
  - the deals table shows Proposal and 50%
- drag a card to Won: it leaves the board totals and gets today's close date
- drag within a column, up and down, and reload: the order is kept
- drop into an empty column
- "+" on Negotiation adds a deal in Negotiation at 75%
- late cards show "Late"

**`activities.spec.ts`** (SC 5, 6)
- log a call with a follow-up on a contact: it's at the top of their timeline, and the follow-up is on the dashboard
- mark it done on the dashboard: it leaves the list, and the timeline shows it done
- log a note on a deal: it shows in the deal's timeline and its main contact's
- a stage change made by dragging appears as "Moved from … to …" in the deal's timeline and in recent activity
- edit and delete an activity

**`win.spec.ts`** (SC 6)
- read the dashboard figures, drag a deal to Won, go back to the dashboard:
  - revenue won this month is up by the deal's value
  - the open pipeline is down by it
  - the deal's main contact is now a customer

### Checks that aren't tests

- `npm run seed` brings back the sample data after changes (SC 2), checked by hand.
- Stop and restart `npm run dev`: every change is still there (SC 2), checked by hand. `test_persistence.py` covers it too.
- Playwright screenshots of every page compared with mockup C (SC 7).
- A full manual run as a salesperson in Chrome, with the console open, through every section and action (SC 8).
