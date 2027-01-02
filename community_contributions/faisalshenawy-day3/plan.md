# Plan: the Accountable MVP

How to build what `docs/spec.md` describes. Ids such as S5 and P2 refer to its requirements. If this plan and the spec disagree, the spec wins.

## Files that change

Everything is new unless marked otherwise.

### Repo root

| File | Purpose |
| --- | --- |
| `package.json`, `package-lock.json` | `frontend` workspace, and the scripts `dev`, `test`, `test:backend`, `test:frontend`, `test:e2e`, `seed`, `empty` |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12. FastAPI, Uvicorn and SQLAlchemy, with pytest and HTTPX for tests |
| `scripts/dev.mjs` | Installs what's missing, starts both servers, opens the browser |
| `playwright.config.ts` | Installed Chrome, test ports, temporary database |
| `.gitignore` (changed) | Add `data/` |
| `docs/STATUS.md` (changed) | How to run the app, and progress after each phase |

`README.md`, `docs/intent.md`, `docs/TECH_STACK.md` and `docs/mockups/` stay as they are.

### Backend: `backend/`

| File | Purpose |
| --- | --- |
| `app/main.py` | App setup, start-up, `Host` check, error responses, `/api/health` |
| `app/config.py` | Database path, and the only place that reads today's date and the time |
| `app/db.py` | Tables, checks, indexes, connections, first start |
| `app/schemas.py` | Request and response models, validation |
| `app/stages.py` | Stage names, usual probabilities, expected revenue, late rule |
| `app/routes/` | `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` |
| `app/services/deals.py` | Every stage change and card move (S1 to S6, P2, P5) |
| `app/services/deletion.py` | Counts for the confirmation, and the delete itself |
| `app/services/dashboard.py` | Dashboard figures and lists |
| `app/sample_data.py` | Sample records, dated relative to today |
| `app/manage.py` | `seed` and `empty`, with the backup |
| `tests/` | `conftest.py` and the test files listed under Proof |

### Frontend: `frontend/`

| File | Purpose |
| --- | --- |
| `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `components.json` | Setup, `/api` proxy, Vitest and shadcn/ui settings |
| `src/main.tsx`, `src/App.tsx` | Start-up, addresses, side menu |
| `src/theme.css` | Brand colors and fonts, as Tailwind theme values |
| `src/api/` | `client.ts`, `types.ts`, and one file of data hooks each for organizations, contacts, deals, activities and the dashboard |
| `src/lib/` | `money.ts`, `dates.ts`, `stages.ts`, `board.ts` (card moves and totals) |
| `src/components/ui/` | Components added by shadcn/ui, restyled to the brand |
| `src/components/` | `SideMenu`, `DataTable`, `FormPanel`, `ConfirmDelete`, `RecordPicker`, `StageLabel`, `StatusLabel`, `LateLabel`, `Timeline`, `ScreenState` (loading, empty, failed) |
| `src/components/forms/` | `OrganizationForm`, `ContactForm`, `DealForm`, `ActivityForm` |
| `src/components/pipeline/` | `Board`, `Column`, `DealCard` |
| `src/components/dashboard/` | `HeadlineFigure`, `RevenueChart`, `DealsWonChart`, `SalesFunnel`, `OpenPipelineChart`, `FollowUps`, `RecentActivity` |
| `src/pages/` | `Dashboard`, `Organizations`, `Organization`, `Contacts`, `Contact`, `Deals`, `Deal`, `Pipeline`, `NotFound` |
| `src/**/*.test.ts(x)` | Unit tests, beside the file they test |

### Shared and end-to-end

| File | Purpose |
| --- | --- |
| `shared/stage-examples.json` | One set of stage and expected revenue examples, read by both pytest and Vitest |
| `e2e/*.spec.ts` | The tests listed under Proof |
| `e2e/helpers.ts` | Fixed date, reset between files, console error check, drag helper |

## Order of work

Each phase ends with something that runs. Write a phase's tests with its code, and don't start the next phase until its "Done when" is true and all earlier tests pass. Update `docs/STATUS.md` at the end of each phase. The owner makes the commits.

### Phase 1: Skeleton

1. Set up both projects with the libraries in the spec, and keep the lock files.
2. Write `scripts/dev.mjs` using only what comes with Node, because nothing is installed when it first runs. It:
   - gives a plain message and stops if uv is missing or a port is already in use
   - installs packages only if they're missing or older than the lock files, so later starts work offline
   - waits for `/api/health`, then opens the browser
   - stops both servers on Ctrl+C
3. Read these settings from the environment, so tests never touch real data: `ACCOUNTABLE_DB`, `ACCOUNTABLE_TODAY`, `ACCOUNTABLE_API_PORT`, `ACCOUNTABLE_WEB_PORT` and `ACCOUNTABLE_NO_BROWSER`. Backups go in a `backups/` folder beside whichever database is in use.
4. Add the brand theme, bundled fonts, side menu and five blank pages.
5. Set up all three test tools with one small test each. `npm test` runs pytest and Vitest side by side, then Playwright.

**Done when:** `npm run dev` opens the app with its side menu, `npm test` passes, and breaking any one of the three tests makes it fail.

### Phase 2: Data and rules

1. Create the tables, checks and indexes. Turn on foreign keys for every connection.
2. Write `stages.py` and `services/deals.py`, tests first. These hold the trickiest rules. Settle these cases as follows:
   - Expected revenue in cents is `(value_cents * probability + 50) // 100`, so half a cent rounds up. TypeScript uses the same whole-number sum.
   - Sending a deal's current stage isn't a stage change.
   - Moves use the card's place in the target column counted without the card itself. A place past the end means the end.
   - Moving a card within a column leaves its probability and dates alone.
   - Reopening a deal that never had an expected close date leaves the date blank.
   - Deleting a deal may leave a gap in the numbering. Order still holds, and the next move closes it.
3. Write the sample data, including the stage history of its deals. Every won deal's close date must be today or earlier, even on the first of a month.
4. Write first start, `seed` and `empty`, with backups named like `accountable-2027-03-17-143005.db`.

**Done when:** the rule, first start and data command tests pass, and a new database holds the amounts of sample data in C4.

### Phase 3: API

1. Add the organization, contact and deal requests: list, read, add, change, delete and delete counts.
2. Add moves, activities and the dashboard figures.
3. Validate as in R1, R2, S2, S4 and A1 to A6. Email uses the same simple pattern in Python and TypeScript. "Done" needs a follow-up date, and removing the date clears both the next step and "done".
4. Store times in UTC and always return them marked as UTC. Where two entries have the same time, the higher id is newer.
5. Accept only JSON request bodies and only local `Host` values, so another website open in the browser can't change the data.

**Done when:** every request in the spec's API table has passing tests for success, a missing record and invalid input.

### Phase 4: Tables and forms

1. Build `DataTable`, `FormPanel`, `ConfirmDelete`, `RecordPicker` and `ScreenState`.
2. Finish Organizations completely, end-to-end test included. It has the simplest form, so it settles the pattern.
3. Repeat it for Contacts, with the status filter, then Deals, with the stage, probability and close date rules in its form.

**Done when:** all three kinds of record can be added, found, sorted, edited and deleted in the browser, and the changes survive a refresh.

### Phase 5: Record pages and activities

1. Build the organization page with its linked contacts and deals.
2. Build the timeline and `ActivityForm`, then the contact and deal pages.
3. Add edit, delete and mark done to logged activities. Stage changes are read-only.

**Done when:** an activity with a follow-up and next step can be logged from a contact and from a deal, and a stage change shows in the deal's timeline.

### Phase 6: Pipeline

1. Write `lib/board.ts` first, with its tests: given the board and a move, return the new board and totals. It needs no browser.
2. Build the board to match mockup B, without dragging.
3. Add dragging with a mouse, then with the keyboard. Prove one real drag with Playwright before polishing.
4. Move the card at once, send moves one at a time, and put the card back with a message if saving fails. Don't refetch the board while moves are waiting.
5. Add "Add deal" in each column, late cards, and clicking through to a deal.

**Done when:** a card dropped in the middle of a column, at its top and in an empty column is still there after a refresh, by mouse and by keyboard, with the right totals.

### Phase 7: Dashboard

1. Lay out mockup A's panels, with the headline figures, follow-ups and recent activity.
2. Add the revenue line, deals won bars, funnel and open pipeline. Load the dataviz skill before writing chart code; the brand's colors take priority over its palette.
3. Add mark done with undo, and refetching when the dashboard is returned to.

**Done when:** each figure matches a total worked out separately in the tests, and winning a deal on the board changes the dashboard.

### Phase 8: Finish and prove

1. Go through every screen for loading, no records, no matches and failed requests (G5, G6).
2. Check keyboard use, focus and screen reader labels (G7).
3. Check speed with the G3 amounts of data.
4. Compare every screen with the mockups and the brand skill at 1440 by 900, and check that 1024 wide is usable.
5. Do the manual run-through under Proof, and fix what it finds.
6. Write the final run instructions in `docs/STATUS.md`.

**Done when:** everything under Proof is complete.

## Risks

Riskiest first.

| Risk | What we do about it |
| --- | --- |
| **Dragging is the hardest part.** The instant change, the saved order and a failed save can disagree, and drag tests can be unreliable. | Keep the move logic out of the components and test it alone. Send moves in order. Tests check the saved order after a refresh. |
| **Stage rules touch everything:** form, board, dashboard and timeline. A second copy of a rule would drift. | On the backend, only `services/deals.py` changes a stage. The few rules repeated in TypeScript are tested with the same `shared/stage-examples.json`. |
| **Tests, `seed` or `empty` could destroy real data.** | Tests use a temporary database, and the end-to-end setup refuses to run if its database is inside `data/`. Seed and empty stop without changing anything if the backup fails. |
| **Dates go wrong** at midnight, month ends and between UTC and local time. | One place reads the date in each language. Test month ends, a leap day and January. End-to-end tests fix the date on both the backend and the browser. |
| **New major versions.** TypeScript 7, React Router 8, TanStack Table 9 and Vitest 5 are current, and older examples may not match. `@dnd-kit/core` was last released in December 2024. | Phase 1 installs them all together and shows any clash early. Read each library's current documentation. If one doesn't work, use its previous major version and note it in `docs/STATUS.md`. |
| **Starting and stopping differs on Windows.** Starting `npm` from Node and stopping child processes both behave differently there. | Build on Windows, where the owner is, and avoid shell-only syntax in scripts. Mac and Linux can't be checked on this computer, so say so in `docs/STATUS.md` until someone has. |
| **The first start needs the internet.** uv also downloads Python 3.12 if it's missing, as it is on this computer. | Show what's being installed. Check that a second start works offline. |
| **The dashboard works but looks ordinary.** | Compare it with mockup A side by side in Phase 7, before the final phase. |

Decided against:

- **Building all of the backend's screens' data on made-up responses first.** Real sample data from Phase 2 means every screen is built against the real API.
- **Fractional card positions.** Renumbering a column is simpler and fast enough with 500 deals.
- **Searching and sorting on the backend.** The browser handles 500 records easily.
- **A migration tool now.** The first change to the tables after release must bring one.

One consequence of S6 to know about: stage changes appear in the deal's timeline and on the dashboard, but not in the main contact's timeline.

## Proof

`npm test` runs all of these and fails if any fails. Tests use a temporary database, and most use the fixed date March 17, 2027.

### Unit tests: backend (pytest)

| File | Checks |
| --- | --- |
| `test_stages.py` | Shared examples: usual probabilities and expected revenue, half cents and the largest value included. Late yesterday, not late today, never late when closed or undated |
| `test_deal_changes.py` | Every stage change takes the usual probability. A probability set by hand stays until then. Won and Lost set today's date. Reopening restores the expected date. `lost_from` for each route into Lost. One timeline entry per change, none on creation |
| `test_deal_order.py` | Moves to the top, middle, end and an empty column, up and down within a column. New and edited arrivals go to the top. Order holds after a delete |
| `test_records.py` | Add, read, list, change and delete for each kind of record. Counts and open value per organization. 404 for missing records |
| `test_validation.py` | Required names, email, website, value and probability limits, close dates of closed deals. Each error names its field |
| `test_activities.py` | Links to a contact, a deal or both, never neither. No future times. Newest first, ties included. Follow-up, next step and done rules. 409 for changing or deleting a stage change |
| `test_deletion.py` | For each kind of record: the counts match what then happens, and linked records are kept. A failure halfway changes nothing |
| `test_dashboard.py` | Headline figures. Twelve months including empty ones and across a new year. Funnel with open, won and lost deals. Follow-up order, overdue and due today. Ten latest activities. All zeros with no records |
| `test_first_start.py` | A new database gets sample data once. An emptied one stays empty after a restart. Changes survive a restart |
| `test_data_commands.py` | Seed and empty results. The backup opens and holds the old data. A failed backup changes nothing. Both work while the app is running |
| `test_sample_data.py` | The amounts and variety in C4. No future wins, on the first and last days of a month and on a leap day |
| `test_safety.py` | An unknown `Host` and a non-JSON body are refused. An unexpected error returns a plain message without details |

### Unit tests: frontend (Vitest)

| File | Checks |
| --- | --- |
| `lib/money.test.ts`, `lib/dates.test.ts` | Cents only when needed, shortened figures, typed amounts. "Today", "Tomorrow", "3 days overdue" and month ends |
| `lib/stages.test.ts` | The same shared examples as the backend |
| `lib/board.test.ts` | Every kind of move, column and board totals, and undoing a failed move |
| `components/DataTable.test.tsx` | Search ignores case. Sorting both ways with blanks last. Stage and status order. 50 a page and the count. Status filter with search |
| `components/FormPanel.test.tsx` | Errors beside fields. Enter saves, except in notes. Escape asks when there are changes. A failed save keeps what was typed |
| `components/forms/DealForm.test.tsx` | Choosing a stage fills in probability and close date. Choosing a contact fills in a blank organization only |
| `components/forms/ActivityForm.test.tsx` | Next step appears with a follow-up date and is cleared with it. The deal's contact is filled in and can be cleared |
| `components/ConfirmDelete.test.tsx` | Right wording for one, several and zero linked records |
| `components/ScreenState.test.tsx` | Loading, no records, no matches, and failed with "Try again" |
| `components/dashboard/FollowUps.test.tsx` | Overdue first, description when there's no next step, mark done and undo |

### End-to-end tests (Playwright)

Tests run one at a time against ports 5174 and 8001. Each file starts from fresh sample data. Any browser console error or request to another site fails the test, except the failed requests that `errors.spec.ts` causes on purpose.

| File | Checks |
| --- | --- |
| `navigation.spec.ts` | The app opens on the dashboard, every section is reachable, an unknown address has a way back |
| `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` | Add, find, sort, open, edit and delete, with a refresh after each change. The delete message has the right counts. Contacts filter by status. Record pages show and open linked records |
| `activities.spec.ts` | Log from a contact and a deal, edit, delete, mark done. Order is right. A deal's stage change appears by itself |
| `pipeline.spec.ts` | Drag to another column, within a column and into an empty one, then refresh. Totals, probability and the deals table agree. Add in a column. Late cards stand out. Clicking opens a deal. Move a card by keyboard |
| `dashboard.spec.ts` | Figures match the sample data. Winning a deal and adding a follow-up change them. Mark done and undo |
| `empty.spec.ts` | After emptying, every screen looks right and the first record of each kind can be added |
| `errors.spec.ts` | A failed load offers "Try again", a failed save keeps the form, a failed move puts the card back |
| `restart.spec.ts` | Starts its own copy with `scripts/dev.mjs` on ports 5175 and 8002, makes changes, restarts it and finds them. Emptied data stays empty after a restart |
| `speed.spec.ts` | With 500 of each record and 2,000 activities, each screen shows its data within 1 second, and search and drag respond promptly |

### Checked by hand

- [ ] From a fresh copy of the repo, `npm run dev` alone gets to the dashboard with sample data.
- [ ] With the internet off, a second start works and the fonts are right.
- [ ] `npm run seed` and `npm run empty` do what they say and print where the backup is.
- [ ] In a real browser with the console open, work as a salesperson would: add an organization, contact and deal, log a call with a next step, move the deal to Won, and find it on the dashboard. Then use every other action in the spec. There are no console errors.
- [ ] Every screen is looked at by eye, with sample data and with none, at 1440 by 900 and 1024 wide, against the mockups and the brand skill.
- [ ] Each of the eight success criteria in `docs/intent.md` is ticked off with what proved it.
