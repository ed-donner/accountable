# Plan: building the Accountable MVP

How to build what `docs/spec.md` describes. R1 to R41 are its requirements, and success criteria 1 to 9 are those in `docs/intent.md`. The look is mockup 3, `docs/mockups/3-color.html`. Use the brand skill for all screen work.

No application code exists yet. The spec wins if this plan disagrees with it, except for the choices listed here.

**Choices the spec leaves open**

| Question | Choice |
|---|---|
| Main button color: the spec says Sea Green, but the mockup's "Add deal" is Midnight | Midnight everywhere, as in the chosen mockup. Sea Green would disappear beside the navigation and the New column. Phase 1 updates the spec's color table |
| Forms | Add React Hook Form. It tracks which fields changed, which the forms need for saving and for the unsaved-changes rule |
| "The last 12 months" in the funnel (R30) | The same 12 calendar months as the charts, so the funnel's Won figure equals the revenue chart's total |
| Choosing an organization or contact in a form | A standard drop-down list, sorted by name. Typing jumps to a name |
| Stage names, order and usual probabilities, needed by both sides | One file, `shared/stages.json`, read by both |

## Files that change

### Existing files

| File | Change |
|---|---|
| `docs/STATUS.md` | How to start, reset, find, back up and restore; progress after each phase |
| `docs/spec.md` | Main button color; React Hook Form added to the library table |
| `AGENTS.md` | The commands, and a line pointing to the spec and this plan |

`README.md`, `course/`, `community_contributions/` and `docs/mockups/` stay as they are. `.gitignore` already covers the database, builds and test output.

### New files at the root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | npm workspace and the scripts `dev`, `test`, `seed`, `test:types`, `test:frontend`, `test:backend`, `test:e2e`, `test:speed` |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12. FastAPI, Uvicorn and SQLAlchemy; pytest and FastAPI's test client for development. pytest looks only in `backend/tests` |
| `scripts/dev.mjs` | Checks for uv, installs npm packages if missing or out of date, starts both servers, waits until both answer, then prints the address. Uses only what comes with Node until the packages are installed |
| `shared/stages.json` | Stage names, order, usual probability, and whether open |

### Backend: `backend/`

| File | Purpose |
|---|---|
| `main.py` | The app: startup, request checks, one format for errors, routers |
| `database.py` | Tables, constraints, engine, and the read and write transactions |
| `clock.py` | The only place that asks for today's date or the time, so tests can set it |
| `rules.py` | Pure functions: probability, closing and reopening, late, expected revenue, funnel stage reached |
| `schemas.py` | Checks on incoming data, and the shape of answers |
| `organizations.py`, `contacts.py`, `deals.py`, `activities.py` | Endpoints and queries for each record; `deals.py` includes moving and positions, `activities.py` the timelines |
| `deleting.py` | Delete rules, the counts for confirmations, and clearing the sample data |
| `dashboard.py` | Every dashboard figure and list |
| `sample_data.py` | The sample records, with dates relative to a given day |
| `seed.py` | The `npm run seed` command and its question |
| `tests/` | See Proof |

### Frontend: `frontend/`

| File | Purpose |
|---|---|
| `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json` | Setup, with the `/api` proxy, fixed ports and Vitest |
| `src/main.tsx`, `src/App.tsx`, `src/index.css` | Start, routes, and the brand colors and fonts as Tailwind tokens |
| `src/api/` | `client.ts` (requests and errors), `types.ts`, `queries.ts` (loading, saving and what to refresh) |
| `src/shared/` | Parts any section can use: navigation, buttons, form dialog, delete confirmation, messages, table, labels, empty, loading and error states, the not-found page, `format.ts` (money, dates) and `search.ts` |
| `src/sections/dashboard/` | The page, and one file for each panel |
| `src/sections/organizations/` | Table page, record page and form |
| `src/sections/contacts/` | Table page, record page, form and status label |
| `src/sections/deals/` | Table page, record page, form, stage label, late mark, and `stages.ts` (colors for the root `shared/stages.json`) |
| `src/sections/activities/` | Form and timeline, used on the contact and deal pages |
| `src/sections/pipeline/` | Board, column, card, and `board.ts` (moving a card and adding up) |
| `*.test.ts(x)` | Vitest tests, beside the code they test |

The folders follow the app's sections, with the same names as the backend files. A new section is a new folder, a route and a navigation link.

- `src/shared/` and `src/api/` never import from `src/sections/`. `App.tsx` brings the sections together.
- Sections may use each other's forms and labels. For example, the pipeline opens the deal form from `deals/`.
- Something moves to `src/shared/` only when a second section needs it and it isn't about one kind of record.

### End to end: `e2e/`

`playwright.config.ts`, `app.ts` (starts and restarts the backend, and fails a test on console errors or outside requests), and one test file for each journey in Proof.

## Order of work

The backend comes first because it owns the rules. The board and dashboard come after the simpler screens, so that their parts are ready and there is time to polish them. Each phase ends with its tests passing, the work so far still running, and `docs/STATUS.md` updated. The project owner makes the commits; each phase is a good place for one.

### Phase 1: One command that runs

1. Root files, `scripts/dev.mjs`, and a backend and frontend that talk to each other.
2. Colors, fonts, the navigation from the mockup, routes with empty pages, and the not-found page.
3. All three test tools running with one real test each, under `npm test`. It runs types, Vitest and pytest side by side, then Playwright, and fails if any fails.
4. The first Playwright test: the app opens, all three fonts load, and nothing is requested from outside.

*Done when:* `npm run dev` works from a fresh clone, and Ctrl+C leaves nothing running.

### Phase 2: Records and rules

1. Tables and transactions, then `rules.py` with its tests before the endpoints that use it.
2. Create, read, change and list for all four records.
3. Moving deals: probability, dates, stage-change entries and positions in one transaction.
4. Timelines, deleting and the counts for confirmations.

*Done when:* the pytest lists below for records, stages, moving, timelines and deleting pass.

### Phase 3: Sample data and dashboard figures

1. The sample data, loaded together with its marker in one transaction, only when the marker is absent.
2. `npm run seed`, with its question. Clearing, built on the delete rules.
3. The dashboard endpoint, checked against a small set of records worked out by hand.

*Done when:* a new database fills itself once, and clearing survives a restart. The backend is then complete.

### Phase 4: Tables, records and forms

1. Shared parts: table, form dialog, confirmation, messages, and empty, loading and error states.
2. Organizations from end to end, as the pattern. Look at it in the browser before copying it.
3. Contacts, with the status filter. Deals, with stage and late labels.
4. Record pages, each with Edit and Delete; deleting goes back to that record's table. Timelines, logging activities, and marking follow-ups done and not done.
5. "Clear sample data" in the navigation, shown only while sample records remain.

*Done when:* the owner could use it in place of a spreadsheet, without the board or dashboard.

### Phase 5: Pipeline

1. `board.ts` and its tests: moving a card and adding up, with no screen involved.
2. The board as in the mockup, with cards that open their deal, then dragging by mouse and by keyboard.
3. Instant totals, saving in order, and going back when saving fails.
4. Add at a stage.

*Done when:* a real drag in Chrome is kept after a refresh and a restart.

### Phase 6: Dashboard

1. Headline figures and the open pipeline band.
2. Revenue line, deals won bars, and the centered funnel, using Recharts.
3. Follow-ups with "Mark done" and "Show all", and recent activity.
4. Fresh figures each time the dashboard is opened or the window regains focus.
5. The empty and nearly empty versions.

*Done when:* it matches the mockup side by side at 1440 and 1280 pixels wide, and every figure equals the backend's.

### Phase 7: Finish

1. Keyboard use and visible focus on every screen. Speed with 500 of each record.
2. The remaining end-to-end journeys, and `docs/STATUS.md` in full.
3. A start from a fresh clone, then every section and action used by hand in Chrome, with sample data and empty, checking each screen by eye against the mockup and the brand.

*Done when:* all nine success criteria have been checked, and the results are in `docs/STATUS.md`.

## Risks

The riskiest step is dragging on the board in Phase 5: it combines a library, instant figures, saving in order and undoing. The most costly mistake would be losing the owner's data.

### Losing or corrupting data

| Risk | What we do |
|---|---|
| Tests or the seed command touch the owner's database | Tests always set `ACCOUNTABLE_DB` to a temporary file and refuse to run without it. The seed command shows which file it will erase |
| The app stops while filling a new database | The records and the marker are saved in one transaction, so it is all or nothing |
| Two changes at once give two cards the same position | One write at a time, using a lock around each write transaction. Every move renumbers the column |
| Clearing in the wrong order loses the owner's notes | Delete the sample activities first, then deals (which moves the owner's notes to the main contact), contacts and organizations. All in one transaction |
| Another website open in the browser changes the data | The backend refuses any POST or PATCH that isn't sent as JSON, and any unknown host name. FastAPI alone isn't enough: a trial on 2026-12-27 showed that it accepts a POST with no body, such as "clear sample data", whatever its type |
| A later version needs different tables | `app_meta` holds a version number from the start. No table changes after real use without a migration |

### Rules that are easy to get wrong

| Risk | What we do |
|---|---|
| A form sends the old close date with "Won", so the backend takes it as chosen | The form shows the new date and probability as soon as the stage changes, and sends only fields that changed or were filled in that way |
| Lost after passing through Won: which stage was it lost from? | Record the last open stage on leaving the open stages, for Won as well as Lost. Use it only while the deal is Lost |
| Reopening a deal that never had an expected date | Leave the date empty; don't keep the closing date |
| "Today" and month ends | Only `clock.py` gives the date. Test January 1, February 29, March 31 and December 31, and late evening when the UTC date differs |
| Sample dates in the wrong month early in a month | "Won this month" dates are never after today. Test the sample data for several start days |

### Screens

| Risk | What we do |
|---|---|
| A dropped card jumps back for a moment | Update the board's own copy straight away in the drop handler, not through TanStack Query, whose updates arrive slightly later |
| Two quick drags save out of order, or an old answer overwrites the new board | Save moves one after another, and refresh only after the last. If one fails, show the message and load the board again |
| The whole card must be both draggable and a link | The card takes the focus: Space picks it up, Enter opens it. The deal's name inside is a normal link that can't be dragged by itself |
| Small or zero values in the funnel and band | The band has a minimum width, and funnel labels move beside narrow stages. Test with $0, one deal, and one stage far larger than the rest |
| The blue focus outline is hard to see on the green navigation | Use a Midnight outline there |
| Long names and large amounts at 1280 pixels | Check with 60-letter names and $9,999,999 |

### Tools

| Risk | What we do |
|---|---|
| TanStack Table 9, TypeScript 7 and Recharts 3 are recent, and examples online show older versions | Read the current documentation before using them. The latest versions agree on React 19 (checked 2026-12-27); pin them in the lock file |
| Older Node 24 releases | The current jsdom needs 24.15 or later. State this in `package.json` and `docs/STATUS.md` |
| Foreign keys are off by default in SQLite, and the usual switch is raw SQL | Use the setting on Python's SQLite connection (tried: it works on 3.12) |
| Stopping on Windows leaves Python running and its port taken | Stop the whole process tree, and test it. If a port is in use, say so instead of choosing another |
| End-to-end tests become slow or unreliable | A new backend and database for each test, copied from a ready-filled file; one test at a time. Tests use their own ports, so they run while the app is open |

### Decided against

- **Automatic reload of the backend in `npm run dev`.** It leaves stray processes on Windows, and the owner doesn't need it. Developers restart after a backend change; the frontend still updates by itself.
- **Folders or extra layers for future ERP sections.** We don't know yet what they need. When a second business area arrives, group the backend files into folders such as `crm/`.
- **Working out the dashboard in the frontend.** The rules would exist twice and could differ.
- **Loading lists in pages.** Not needed for 500 records, and search and sort would get slower.
- **A copy of each deal's entries in the contact's timeline.** It would be wrong as soon as the main contact changed.

## Proof

`npm test` runs everything below except the checks by hand.

### Backend unit tests (pytest)

**Records**
- Names are trimmed and blank ones refused; other required fields are enforced.
- Bad emails, websites and links such as `javascript:` are refused; `example.com` becomes `https://example.com`.
- Negative values and probabilities outside 0 to 100 are refused. Money is exact to the cent.
- Choosing a main contact fills an empty organization, and never replaces one.
- An activity needs exactly one contact or deal. A follow-up can be marked done and not done again. Removing its date clears "done".
- A missing record gives 404. Errors name the field.
- The organizations list gives the right number of contacts and open deals, and the right open value, leaving out won and lost deals.

**Stages**
- Each stage gives its usual probability. One set by hand lasts until the next stage change; one sent with the stage change is kept. Won is always 100 and Lost always 0.
- Closing sets today, or the date given in the same change. A closed deal can't lose its date.
- Reopening restores the expected date, or leaves it empty. Won to Lost and back keeps the original.
- A deal created as Won or Lost uses the given date, or today.
- The stage it was lost from: direct, through Won, created as Lost, and cleared on reopening.
- Late: yesterday yes, today no, closed never, no date never.

**Moving**
- To the top, middle and end of another column and of its own; into an empty column; dropped where it was.
- Positions have no gaps or repeats after many moves, and after two at once.
- A stage change adds exactly one entry; creating or reordering adds none.
- New deals, and stage changes from a form, go to the top.
- Moving before a deal that has gone or is in another column is refused, and nothing changes.

**Timelines**
- Newest first. A contact's includes the entries of deals where they are the main contact, labelled, and follows a change of main contact.
- Stage-change entries can't be edited or deleted (409).

**Deleting and clearing**
- Every row of the spec's delete table, including a deal with and without a main contact. The counts shown match what happens.
- Clearing keeps and unlinks the owner's records, removes edited sample records, moves or removes the owner's notes as decided, and reports the right number.
- After clearing and restarting, nothing comes back. The sample count reaches zero after clearing, and also when the last sample record is deleted by hand.

**Dashboard**, from about 12 records worked out by hand
- Open value, expected revenue, won this month and last month, and overdue follow-ups.
- Value and expected revenue for each of the four open stages, adding up to the headline figures.
- Twelve months in order, with zeros, across a year end. The first and last day of the window count; the day before doesn't.
- The funnel for open, won and lost deals, including one created as Lost. A deal with no value counts as $0.
- Follow-ups: overdue first, due today not overdue, done ones absent. Recent activity: latest 10, none in the future.
- An empty database gives zeros and no errors.

**Sample data and safety**
- The counts and coverage in R34, for several start days including those listed in Risks. The same names and amounts each time.
- A database is filled once only. An interrupted fill leaves nothing behind.
- `npm run seed`: runs straight away with only sample data; otherwise gives the number and needs "yes"; any other answer changes nothing.
- Requests that aren't JSON, including one with no body, and unknown host names are refused.

### Frontend unit tests (Vitest)

- **Formats:** `$48,000`, `$48,000.50`, "No value", dates near midnight and a year end, "Due today", "1 day overdue", "2 days overdue".
- **Board:** a card moved to every kind of place; column and board totals after each move, with open deals only in the board's; Won and Lost expected revenue; the original unchanged so it can go back.
- **Tables:** search ignores case and finds linked names; stages sort in pipeline order, money and dates by value, empty last both ways; status filter together with search.
- **Forms:** required and server errors beside the field; changing the stage updates probability and date; only changed fields are sent; clicking outside doesn't lose changes; the cursor starts in the first field.
- **Delete confirmation:** the wording for no, one and several linked records.
- **Dashboard:** more, less or the same as last month; funnel and band shapes for zero, tiny and lopsided values; labels inside or beside.
- **Navigation:** "Clear sample data" shows only while the sample count is above zero.
- **States:** empty, loading, and failed with "Try again", for the table, board and dashboard.

### End-to-end tests (Playwright, in Chrome at 1280 × 720)

Every test fails on a console error or an outside request.

| Test file | Journey | Criteria |
|---|---|---|
| `start` | Opens on the dashboard with sample data on every screen; fonts load; an unknown address has a way back | 1 |
| `organizations`, `contacts`, `deals` | Add, find, sort, edit, delete with the right message, refresh, restart the backend, still correct | 2 |
| `records` | Filter contacts by status; go from organization to contact to deal and back; edit and delete from each kind of record page, landing on its table | 2, 3 |
| `pipeline` | Real mouse drags to another column and within one; the same by keyboard; totals change at once; the table shows the new stage and probability; order kept after refresh and restart; add in a column; late mark; clicking a card, or Enter on it, opens its deal | 4 |
| `pipeline-failure` | Saving fails: the card and figures go back, with a message. Two quick drags both stay | 4 |
| `activities` | Log a call with a follow-up on a deal; see it on the deal, its contact and the dashboard; edit, mark done and not done, delete; a stage change appears by itself | 5 |
| `dashboard` | Win a deal: headline figures, both charts and the funnel change by the right amounts; tooltips; "Show all"; "Mark done"; a change made in a second tab appears when the first regains focus | 6 |
| `clear-sample` | Add own records, clear, check the numbers; the button is gone; own records stay after a restart; every empty screen, and adding the first record from one | 9 |
| `seed` | Reset brings the sample data back; the question protects own records | 2 |
| `keyboard` | Add, edit and delete a deal without the mouse, with visible focus | 7 |

### Where each requirement is built and tested

pytest and Vitest are followed by the list above that covers the requirement; end-to-end tests are given by file name.

| ID | Requirement | Phases | Tests |
|---|---|---|---|
| R1 | Checks on entered data | 2, 4 | pytest Records; Vitest Forms |
| R2 | Deals with no value | 2, 3, 4, 5 | pytest Dashboard; Vitest Formats |
| R3 | Main contact fills in the organization | 2, 4 | pytest Records |
| R4 | "Done" needs a follow-up date | 2, 4 | pytest Records |
| R5 | Stages and their order | 2 | pytest Stages; Vitest Tables |
| R6 | Probability follows the stage | 2, 4, 5 | pytest Stages; Vitest Forms; `pipeline` |
| R7 | Close dates on closing and reopening | 2, 4 | pytest Stages; Vitest Forms |
| R8 | Deals created as Won or Lost | 2 | pytest Stages |
| R9 | Stage-change entries | 2 | pytest Moving, Timelines; `activities` |
| R10 | Late deals | 2, 4, 5 | pytest Stages; `pipeline` |
| R11 | Expected revenue and totals | 2, 3, 5 | pytest Dashboard; Vitest Board |
| R12 | Delete rules and confirmation | 2, 4 | pytest Deleting; Vitest Delete confirmation; `organizations`, `contacts`, `deals` |
| R13 | Tables and their actions | 4 | pytest Records; `organizations`, `contacts`, `deals` |
| R14 | Search | 4 | Vitest Tables; `organizations`, `contacts`, `deals` |
| R15 | Sorting | 4 | Vitest Tables; `organizations`, `contacts`, `deals` |
| R16 | Contact status filter | 4 | Vitest Tables; `records` |
| R17 | Organization page | 4 | `records` |
| R18 | Contact page and timeline | 2, 4 | pytest Timelines; `records`, `activities` |
| R19 | Deal page | 4 | `records`, `activities` |
| R20 | Timelines and activities | 2, 4 | pytest Records, Timelines; `activities` |
| R21 | Edit and Delete on record pages | 4 | `records` |
| R22 | Board columns and cards | 5 | `pipeline` |
| R23 | Dragging, and places kept | 2, 5 | pytest Moving; Vitest Board; `pipeline` |
| R24 | Instant totals, undo on failure | 5 | Vitest Board; `pipeline`, `pipeline-failure` |
| R25 | Add deal in a column | 2, 5 | pytest Moving; `pipeline` |
| R26 | Headline figures | 3, 6 | pytest and Vitest Dashboard; `dashboard` |
| R27 | Revenue won chart | 3, 6 | pytest Dashboard; `dashboard` |
| R28 | Deals won chart | 3, 6 | pytest Dashboard; `dashboard` |
| R29 | Open pipeline by stage | 3, 6 | pytest and Vitest Dashboard |
| R30 | Sales funnel | 3, 6 | pytest and Vitest Dashboard; `dashboard` |
| R31 | Follow-ups | 3, 6 | pytest Dashboard; `activities`, `dashboard` |
| R32 | Recent activity | 3, 6 | pytest Dashboard; `activities` |
| R33 | Tooltips, and staying up to date | 6 | `dashboard` |
| R34 | Sample data | 3 | pytest Sample data; `start` |
| R35 | Clear sample data | 3, 4 | pytest Deleting and clearing; Vitest Navigation; `clear-sample` |
| R36 | Reset command | 3 | pytest Sample data; `seed` |
| R37 | Empty states | 4, 5, 6 | Vitest States; `clear-sample` |
| R38 | Instructions in `docs/STATUS.md` | 1, 7 | By hand: follow them from a fresh clone |
| R39 | Speed with 500 records | 7 | `npm run test:speed` |
| R40 | Chrome, no errors, offline | 1, 7 | Every end-to-end test; the offline check |
| R41 | Keyboard use, color never alone | 1, 4, 5, 7 | `keyboard`, `pipeline`; by eye |

### Speed check and checks by hand

- **Speed:** `npm run test:speed` fills a temporary database with 500 of each record, opens every screen, and fails if one takes over 1 second. It is also part of `npm test`. A busy computer could fail it unfairly, so it can be rerun by itself.
- **Start and stop:** `npm run dev` from a fresh clone, then Ctrl+C with no process or port left in use. Run on Windows here; Mac and Linux aren't tested, and `docs/STATUS.md` will say so.
- **Offline:** start and use the app with the network off, after the first setup.
- **By eye:** screenshots of the dashboard and pipeline beside the mockup, and of every other screen, full and empty (criterion 7).
- **By hand:** every section and action in Chrome, the way the owner would, with the console open (criterion 8).
