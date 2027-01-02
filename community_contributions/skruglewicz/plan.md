# Plan: building the Accountable MVP

The requirements (R numbers) are in `docs/spec.md`, the layout is `docs/mockups/chosen.html`, and the look follows the `brand` skill.

## Files that change

All new, except where marked.

- **Root:** `package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`, `playwright.config.ts`
- **`scripts/`:** the setup check that runs before `npm run dev`
- **`backend/app/`:** `main`, `config` (database file, ports, today's date), `db` (tables), `schemas`, `rules` (stage rules), `timeline`, `dashboard` (figures), `seed` (reset), `sample_data` (the records), and `routes/` for organizations, contacts, deals, activities and the dashboard
- **`backend/tests/`:** the pytest files listed under Proof, and the test-only set of 1,000 of each kind of record
- **`frontend/`:** Vite, TypeScript and Vitest settings, and `src/` with `pages`, `components` (grouped into `ui`, `board`, `dashboard` and `records`), `api` and `lib`; unit tests sit beside the code they test
- **`e2e/`:** the browser tests listed under Proof
- **`docs/`:** `STATUS.md` after each phase, and tick boxes in `plan.md` (both edited)
- **Not touched:** `README.md`, `.gitignore` (it already covers the database and build output), `course/`, `community_contributions/`, `docs/intent.md` and `docs/mockups/`. `docs/spec.md` changes only if you agree a correction.

## Order of work

Seven phases, each ending with something that works and can be checked. Phase 2 comes first after setup because every screen relies on its rules. The board comes before the tables because it carries the most technical risk. The dashboard comes late because it needs deals, stage changes and follow-ups.

### How each phase runs

- Build one phase per fresh session. Start by reading this plan, `docs/spec.md`, `docs/TECH_STACK.md` and `docs/STATUS.md`. For a phase with screens, also read the `brand` skill and look at the chosen mockup.
- Write the tests along with the code they cover, starting with the test for any rule or figure.
- Check the current documentation before first using a library, especially TanStack Table 9, React Router 8 and TypeScript 7.
- If something in the spec turns out to be wrong or unworkable, stop and ask. Don't quietly build something else.

**A phase is done when:**

1. Every box in the phase is ticked, here in this file.
2. `npm test` passes in full.
3. Its screens have been used and looked at in a real browser, with no errors in the console.
4. `docs/STATUS.md` says what now works and anything left open.

Then stop, so the work can be looked at and committed as "Build: phase 1", "Build: phase 2" and so on.

### Phase 1: Foundations

**Goal:** a fresh clone starts with one command and shows the empty shell of the app. Covers R45, R46, R48 and the menu in R1.

- [x] Root `package.json` with the npm workspace and the `dev`, `test` and `seed` scripts; `pyproject.toml` and `uv.lock`, with the backend run as an app, not an installable package
- [x] A setup check that runs before `npm run dev`, using only Node itself: installs what's missing, and says plainly if Node.js is too old, uv is missing or a port is taken. It can't report a missing Node.js, because it needs Node.js to run.
- [x] The backend, listening only on `127.0.0.1` and refusing other host names, with a setting for the database file, the ports and the date treated as today
- [x] All five tables with their limits and links, including `PRAGMA foreign_keys=ON` on each connection
- [x] A new database is created and filled at startup, and an existing one is left alone. A handful of placeholder records is enough until phase 2.
- [x] The frontend with the brand's colors, darker text shades and stored fonts, the top menu, and an empty page at each section's address
- [x] Shared parts: money and date formatting, loading, error and empty states, and messages
- [x] pytest, Vitest and Playwright running from `npm test`, on temporary databases and their own ports, each looking only in its own folders. The two unit suites run side by side, then the browser tests.

**Check:** clone into a new folder and run `npm run dev`. Every menu item opens, the fonts load with the network off, and changes to the database survive a restart.

### Phase 2: Rules, data and API

**Goal:** everything the app knows and decides, working and tested before any screen depends on it. Covers R6 to R11, R20 to R26, R37 (what counts as overdue), R41 to R44 and R47.

- [x] Read, add, change and delete for organizations, contacts and deals, with a message for each invalid field
- [x] The stage rules in one place, used by adding, editing and moving a deal: probability, timeline entry, close date, reopening, main contact becomes a customer, and furthest stage
- [x] `POST /deals/{id}/move`, with card order saved in the same transaction as the stage change
- [x] Activities and follow-ups, and the timelines for contacts and deals
- [x] Counts for the delete messages, and deletions that match the table in the spec
- [x] Late deals and overdue follow-ups, tested the day before, on and after the date
- [x] The full sample data, with stage histories that agree with each deal
- [x] `npm run seed`, which also works while the app is running
- [x] A test-only data set with 1,000 of each kind of record, in `backend/tests/`

**Check:** each stage rule is tested through every route that can trigger it. A move that fails halfway leaves nothing changed. The sample data passes tests for R42 to R44.

### Phase 3: Pipeline board

**Goal:** the riskiest screen, built early. Covers R5 for the board, R26 to R31 and the board part of R49.

- [x] **First, a bare board with 1,000 cards**, drawing only the cards in view, with dragging measured in the browser. If it stutters, stop and decide what to do before going further.
- [x] The board as in the chosen mockup: solid stage headers, cards with a probability bar, "Late" badges, and totals for each column and the board
- [x] Dragging to any place in any column, by mouse and by keyboard, including to cards not yet in view
- [x] Totals that change as the card lands, and a card that goes back with a message if the save fails
- [x] The question that asks for a new expected close date when a deal is reopened
- [x] The shared deal form, opened from the menu's "Add deal" and from each column at that stage

**Check:** browser tests for moving up, down, across, to Won, to Lost and back to open, each followed by a refresh. The bare board's measurements are written in `docs/STATUS.md`.

### Phase 4: Tables and forms

**Goal:** every organization, contact and deal can be found, added, changed and deleted. Covers R2 to R4, R7 to R10 in the forms, R12 to R15 and R41.

- [x] One shared table: search, sorting, 50 rows to a page, and all of it kept in the address
- [x] Organizations, Contacts and Deals tables with the columns in the spec
- [x] The contact status filter with its counts, working together with search
- [x] Organization and contact forms, and editing with the deal form from phase 3
- [x] The delete question, with the record's name and real counts

**Check:** for each table, a browser test adds, finds, sorts, edits and deletes a record, and the result is still there after a refresh. Blanks sort last, and stages sort in pipeline order.

### Phase 5: Record pages and timelines

**Goal:** open any record and see everything about it. Covers R1 and R16 to R20.

- [x] Pages for an organization, a contact and a deal, with their linked records, edit and delete
- [x] The timeline, newest first, with stage changes that can't be edited
- [x] Logging, editing and deleting a note, call or email, with an optional follow-up date
- [x] Marking a follow-up done and not done
- [x] A clear page for a record that doesn't exist, and links to records from the tables and the board

**Check:** a contact's timeline shows activities and stage changes from the deals where they're the main contact, each naming its deal. Back returns to the same search and page of the table.

### Phase 6: Dashboard

**Goal:** the landing page, correct first and then beautiful. Covers R32 to R40.

- [x] `GET /dashboard`, with every figure tested against a small set of deals worked out by hand
- [x] The opening sentence, with wording for none, one and several follow-ups, overdue or due today
- [x] The headline figures, the revenue line chart, the deals won bar chart, open pipeline by stage and the sales funnel, as in the chosen mockup
- [x] Follow-ups with "Show all" and "Recently done", which can be marked done and not done
- [x] Recent activity
- [x] Figures that refresh when the page is opened or the window regains focus, and sensible charts when there's no data

**Check:** in the browser, winning a deal changes the figures and charts, and adding a follow-up changes the list. The board and the dashboard show the same open pipeline and expected revenue.

### Phase 7: Finish and prove it

**Goal:** all eight success criteria in `docs/intent.md` met, with evidence. Covers R5 and R49 everywhere.

- [x] Speed measured on every page with 1,000 of each kind of record
- [x] Every action done by keyboard alone, and motion off when the computer asks for less
- [x] A review with the `web-design-guidelines` skill, with the findings fixed
- [x] Every screen compared with the chosen mockup and the `brand` skill at 1280, 1440 and 1920 pixels wide
- [x] A full walkthrough in a real browser as a salesperson: every section and every action, with a clean console
- [x] A start from a fresh clone, then use with the network off
- [x] `docs/STATUS.md` with how to install Node.js and uv first, how to start, reset and test the app, and a warning that resetting and deleting are permanent

**Check:** go through the success criteria table at the end of `docs/spec.md` line by line, and note in `docs/STATUS.md` how each one was shown to be met.

## Risks

- **Dragging stutters with 1,000 cards.** Drawing only the cards in view also makes it harder to drop onto a card not yet drawn. *Response:* measure the bare board first in phase 3, and stop for your decision if it fails.
- **Stage rules drift apart** between the board, the form and adding a deal. *Response:* one set of rules in the backend, with each rule tested through every route.
- **Dashboard figures are wrong but look right.** *Response:* test them against a small set of deals worked out by hand before drawing any chart.
- **Dates break around midnight, month ends and time zones.** *Response:* the tests set "today" themselves, and cover the days either side.
- **Recent major versions** (TanStack Table 9, React Router 8, TypeScript 7) differ from older examples. *Response:* read their current documentation before first use.
- **Tests damage your real data.** *Response:* tests use temporary databases and their own ports, and one test proves the real file is unchanged.
- **Mac and Linux can't be tested on this computer.** *Response:* use only commands that work on all three, and record this as unproven until someone tries it.
- **Later changes to the tables could stop existing data opening,** because there is no migration tool yet. *Response:* accepted for the MVP; add Alembic before the first such change.

## Proof

`npm test` runs everything below and fails if any test fails.

**Backend unit tests (pytest)**

- `test_startup`: a new database is filled, an existing one is left alone, changes survive a restart, other host names are refused, and running the tests leaves the real database file unchanged
- `test_records`: add, read, change and delete; blank names, bad emails and websites, number limits, and an activity with both or neither of contact and deal; names trimmed and allowed to repeat; `https://` added to a website; won and lost deals fixed at 100% and 0%, with no future close date (R6 to R8)
- `test_stage_rules`: probability, timeline entry, close date, reopening, contact becomes customer, and furthest stage, each when adding, editing and moving a deal; no entry when a deal is created; a probability set by hand kept until the stage changes; Won straight to Lost; a closing date edited afterwards; a past date refused on reopening; a new main contact on a won deal; a contact's status kept after reopening (R21 to R25)
- `test_move`: top, middle and bottom of a column, across columns, and a move that fails halfway and changes nothing; new deals, and deals whose stage changed in a form, go to the top (R31)
- `test_activities`: follow-ups done and not done, no activity in the future, timeline order, and history following a changed main contact; removing the follow-up date clears "done"; a contact's timeline names the deal for each of its deals' entries (R11, R17)
- `test_dates`: late deals and overdue follow-ups the day before, on and after the date
- `test_delete`: what stays, what goes, and the counts in the message, for each kind of record
- `test_dashboard`: every figure against the hand-worked deals, including months with no wins, lost and reopened deals in the funnel, and no data at all; a deal created as Lost counts only in New; follow-ups in order, overdue first; the last ten done; the ten latest activities and stage changes together (R36 to R39)
- `test_seed`: the sample data meets R42 to R44, and a reset works while the app is running, and with it stopped (R47)

**Frontend unit tests (Vitest)**

- Money and date formatting, and "Late by 5 days" wording
- Form checks for each kind of record; choosing a main contact fills in an empty organization and leaves a filled one alone; choosing a stage fills in its probability, which can still be changed (R10, R21)
- Search, status filter and sorting, with blanks last and stages in pipeline order; search ignores case; the filter works together with search and shows its counts (R13, R14)
- Board totals after a move, and after a failed save puts the card back
- The dashboard's opening sentence for none, one and several follow-ups
- The setup check in `scripts/`: names a port that's taken, and says so if uv is missing or Node.js is too old (R45)

**End-to-end tests (Playwright, in Chrome, failing on any console error)**

- `start`: the app opens on the dashboard, and every section shows sample data; the menu opens every section, and no page asks for anything from the internet (R1, R48)
- `tables`: add, find, sort, edit and delete an organization, a contact and a deal, with a refresh after each change; Back returns to the same view; 50 rows to a page, the columns and first sort order in the spec, and search, filter, sort and page each kept in the address; the delete question names the record and gives its counts (R12, R15, R41)
- `forms`: required fields are marked, errors show beside their fields, a failed save keeps the form open with what was typed, industry suggests those already in use, and the probability filled in for each of the six stages matches the backend's (R2, R3, R9, R21)
- `states`: every page while loading, after an error with "Try again", and when empty with its next step (R4)
- `keyboard`: add, edit and delete a record, and mark a follow-up done, without the mouse (R5)
- `records`: linked records, contact status filter, and a missing record's page; refreshing a record's page and opening its address directly (R1)
- `pipeline`: drag up, down, across, to Won, to Lost and back to open, with a refresh after each; add a deal in a column; move a card by keyboard; a failed save; what a card shows, and clicking it to open the deal; canceling a reopen leaves the deal where it was; the "Late" badge on the card, in the table and on the deal's page (R24, R26, R27)
- `timeline`: log, edit and delete an activity, mark a follow-up done and not done, and see stage changes that can't be edited
- `dashboard`: winning a deal changes the figures, a new follow-up appears, and the open pipeline matches the board; the first eight follow-ups and "Show all"; one marked done stays crossed out until you leave, then can be undone from "Recently done"; recent activity shows a new stage change; figures refresh when the window regains focus (R37 to R40)
- `speed`: R49 with 1,000 of each kind of record

**By hand, in phase 7**

- A start from a fresh clone, then use with the network off
- Every screen by eye at 1280, 1440 and 1920 pixels wide, against the chosen mockup and the brand
- A `web-design-guidelines` review, and every action by keyboard alone
- A full walkthrough as a salesperson, then the eight success criteria ticked off one by one in `docs/STATUS.md`
