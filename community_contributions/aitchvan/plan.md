# Plan: the Accountable MVP

How to build what `docs/spec.md` describes, using the stack in `docs/TECH_STACK.md`. Codes such as D3 are requirements in the spec, and SC numbers are success criteria in `docs/intent.md`.

The plan assumes **mockup B, Current** (`docs/mockups/b-current.html`), which the spec now records. Choosing A or C changes only the sidebar in phase 1, the board's look in phase 6 and the dashboard's layout in phase 7.

## Files that change

There's no app code yet, so nearly everything is new. Tests are listed under Proof.

### Repo root and scripts

| File | What it's for |
| --- | --- |
| `package.json`, `package-lock.json` | npm scripts `dev`, `test`, `seed` and `seed:empty`, with `frontend/` as a workspace |
| `pyproject.toml`, `uv.lock`, `.python-version` | Backend packages, Python 3.12 and pytest settings |
| `playwright.config.ts` | End-to-end settings: installed Chrome, 1280 by 800, parallel workers |
| `scripts/dev.mjs` | Checks for Node.js, uv and free ports, installs missing packages, starts both servers and stops both (C1) |
| `scripts/test.mjs` | Runs pytest and Vitest at the same time, then Playwright, and fails if any of them fails |

### Backend

| File | What it's for |
| --- | --- |
| `backend/main.py` | Creates the app, sets up a new database, and turns errors into 404 and 422 answers |
| `backend/config.py` | Database path and port, which tests can override |
| `backend/clock.py` | The only source of "today" and "now", so tests can set them |
| `backend/db/schema.py`, `connection.py` | The six tables with their checks and links, and connections with foreign keys turned on |
| `backend/db/queries.py` | All database access, written with SQLAlchemy Core |
| `backend/schemas.py` | The shape of each request and response, and checks on input |
| `backend/services/stages.py` | Every rule about stages: probability, close date, customer status, timeline entry and card positions |
| `backend/services/records.py`, `activities.py`, `dashboard.py` | Records and deleting, activities and timelines, dashboard figures |
| `backend/routes/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | The API in the spec |
| `backend/sample_data.py`, `seed.py` | The sample data, and the two seed commands |

### Frontend

| File or folder | What it's for |
| --- | --- |
| `frontend/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | Setup, including passing `/api` to the backend |
| `frontend/src/main.tsx`, `App.tsx`, `styles/theme.css` | Startup, addresses, fonts and design tokens |
| `frontend/src/api/` | API calls, types, and which data to refetch after each change |
| `frontend/src/lib/` | Formats for money and dates, late days, and totals |
| `frontend/src/components/` | Shared parts: page frame, table, side panel form, delete dialog, searchable picker, labels, messages, and the loading, empty and error states |
| `frontend/src/features/` | A folder each for `dashboard`, `organizations`, `contacts`, `deals`, `pipeline` and `activities` |

### Documents

| File | Change |
| --- | --- |
| `docs/spec.md` | Record the chosen mockup and its dashboard order, and the answers to the questions under Risks |
| `docs/TECH_STACK.md` | Add `npm run seed:empty` to the list of commands |
| `docs/STATUS.md` | How to run the app, a warning that both seed commands erase everything, and progress after each phase |
| `docs/plan.md` | Mark each phase done |

`README.md`, `docs/intent.md` and the mockups stay as they are. `.gitignore` already covers the database, packages and test output.

## Order of work

Eight phases, each meant to fit in one session and ending with a working app. Do them in order. A phase is done when its tests and all earlier ones pass with `npm test`, its screens have been checked by eye in Chrome, and `docs/STATUS.md` is up to date. Then mark it done here and commit it.

The table and record pages come before the pipeline and dashboard because both need the deal form and somewhere to link to. If time gets tight, simplify phases 4 and 5 and protect 6 and 7.

### Phase 1: Foundations

**Status:** done

1. Before any code, record the chosen mockup and the answers under Risks in the spec.
2. Set up the packages, `npm run dev` and `npm test`.
3. Create the database tables, with foreign keys turned on for every connection.
4. Build the page frame: sidebar, header, brand tokens, fonts from the packages, the five sections as placeholders, and the "not found" page.
5. Set up all three kinds of test, with one passing test in each.

**Done when:** a fresh copy of the repo starts with `npm run dev` and shows the sidebar in the brand's fonts and colors, a missing tool or busy port gives a plain message, and stopping it stops both servers.

### Phase 2: Records and rules in the backend

**Status:** done

1. Add, list, open, edit and delete organizations, contacts and deals, with input checks and the counts for the delete dialog.
2. Put the stage rules, D1 to D9, in `stages.py`. The deal form and the board's move both use it, each in one transaction.
3. Add activities and timelines, including a contact's timeline with their deals (A3).

**Done when:** every rule under "Deals and stages" and "Deleting" has a passing test.

### Phase 3: Sample data and dashboard figures

**Status:** done

1. Write the sample data (C4), dated relative to today.
2. Fill a new database once, using the `app_meta` marker, and add both seed commands (C2, C3).
3. Build `/api/dashboard` with every figure the dashboard needs.

**Done when:** the dashboard's figures match a set worked out by hand, restarting changes nothing, and both seed commands work while the app is running.

### Phase 4: Tables and forms

**Status:** done

1. Build the shared table, side panel form, delete dialog, picker, messages, and loading, empty and error states.
2. Use them for Organizations first, then Contacts with its status filter, then Deals.
3. Keep search, sort and filter in the address, so they survive a refresh (T4).

**Done when:** all three kinds of record can be added, found, sorted, edited and deleted, and every change survives a refresh.

### Phase 5: Record pages and activities

**Status:** done

1. Build the organization, contact and deal pages, with their links and buttons.
2. Add the timeline, and the form to log, edit and delete activities and set follow-ups.
3. Allow the stage to be changed on the deal's page.

**Done when:** an activity logged on a deal shows on the deal and on its main contact, and a stage change adds its own entry.

### Phase 6: Pipeline

**Status:** done

1. Build the six columns, cards and totals to match the mockup.
2. Add dragging with a mouse and a keyboard, with screen reader announcements (L7).
3. Update the card and figures immediately, save moves one at a time, and put them back if saving fails (L4).
4. Add a deal straight into a column (L5).

**Done when:** a card stays where it was dropped after a refresh, the totals change on the drop, and six columns fit at 1280 pixels without sideways scrolling.

### Phase 7: Dashboard

**Status:** done

1. Build the headline figures, the band showing the open pipeline, the line and bar charts, and the funnel to match the mockup.
2. Add follow-ups that can be marked done, and recent activity.
3. Add exact figures on hover and the same figures as text for screen readers (B9).

**Done when:** every figure matches the data, winning a deal or adding a follow-up elsewhere shows up on the dashboard, and the revenue chart is visible at 1280 by 800 without scrolling.

### Phase 8: Finish and check

**Status:** done, apart from the unticked checks by hand under Proof

1. Go through every screen with an empty database and with 500 of each record.
2. Go through every screen with a keyboard only, and check contrast.
3. Compare the dashboard and pipeline with the mockup at 1280 and 1920 pixels, and fix the differences.
4. Use the whole app the way a salesperson would, with the browser console open.
5. Check a fresh copy of the repo: start it, disconnect from the internet, and use it.

**Done when:** success criteria 1 to 10 are met and the checks by hand under Proof are done, apart from the two that need another person.

## Risks

### Questions to settle before phase 1

The build uses the suggested answer unless you say otherwise.

| Question | Suggested answer |
| --- | --- |
| Which mockup? | B, Current |
| Are the decisions in concerns 1 to 6 of the spec confirmed? | Yes, as written |
| Should the Won and Lost columns show every deal? They only ever grow, and the sample data already has about 28 wins. | Yes, every deal, with each column scrolling by itself. The spec asks for this, and hiding old deals would need a rule about where a dropped card goes. |
| Which stage did a deal reach if it was added as Lost, with no history? | New only, so the funnel doesn't claim more than is known |
| When someone sets a stage and types a close date or probability in the same save, which wins? | What they typed, except that Won stays 100%, Lost stays 0% and a closed deal's date can't be in the future |

### What could go wrong

| Risk | What we'll do |
| --- | --- |
| **Dragging is the hardest part to get right.** Dropping between cards, quick moves and failed saves can leave the board different from the database. | Test the move rules in the backend first (phase 2). Send moves one at a time, and compare the board with a fresh load in the end-to-end tests. |
| **The board or tables are slow with 500 deals.** | Measure in phase 6, not just phase 8. If dragging lags, render only the cards in view. |
| **Rules drift apart between the frontend and backend.** Previews in forms and totals after a drop repeat the backend's rules. | Keep the frontend's copy in one file, and always replace it with the server's answer. |
| **Dates break at month ends, year ends and midnight.** On the 1st of a month, sample data must still include a win this month without a date in the future. | Take every date from `clock.py`, and test the sample data and dashboard on several awkward dates. |
| **SQLite ignores foreign keys by default**, which would leave activities behind after a delete. | Turn them on in `connection.py`, with a test that fails if they're off. |
| **The database is locked** when a seed command runs beside the app. | Keep transactions short, set a wait time on connections, and test seeding while the app runs. |
| **Seed commands erase real data** without asking, as the intent describes. | Say so clearly in `docs/STATUS.md`. A backup copy first is worth adding before the week of real use. |
| **Windows starts and stops programs differently** from Mac and Linux, so servers can be left running. | Build and test `dev.mjs` on Windows in phase 1. Mac and Linux need a separate check, because this computer can't cover them. |
| **End-to-end tests become slow or unreliable.** | Give each worker its own servers, ports and temporary database. Wait for something to appear, never for a fixed time. |
| **The app drifts from the mockup**, which uses hand-drawn charts while the app uses Recharts. | Compare screenshots at the end of phases 6 and 7. Draw the band and funnel as plain shapes if Recharts can't match them. |
| **Changing the tables later loses data**, because there are no migrations. | Settle the tables in phase 1. After release, add Alembic with the first change. |

## Proof

`npm test` runs everything in the first three lists. Nothing else needs to be running, and it never touches `data/accountable.db`.

### Backend unit tests (pytest, `backend/tests/`)

| File | What it proves | Phase |
| --- | --- | --- |
| `test_schema.py` | Foreign keys are on. The database refuses an unknown stage, a probability over 100, and an activity with both or neither of a contact and a deal. | 1 |
| `test_records.py` | Each record can be added, opened, edited and deleted. Blank names, bad emails, unsafe website links and negative values are refused with a message for that field. A missing record returns 404. (R1 to R5) | 2 |
| `test_stages.py` | Each rule from D1 to D9, through both the form and the board: usual and hand-set probabilities, close dates, a win making a customer, reopening, timeline entries, late days and exact expected revenue. If one step fails, nothing is saved. | 2 |
| `test_positions.py` | A card moves to the top, middle and bottom, within a column and to another. New deals and deals changed elsewhere go to the top. (L2, L5, L6) | 2 |
| `test_activities.py` | Activities can be logged, edited, marked done and deleted, and can't be in the future. Timelines run newest first and include a contact's deals. (A1 to A4) | 2 |
| `test_deleting.py` | Each row of the "Deleting" table, and that the counts in the dialog are right | 2 |
| `test_dashboard.py` | Every figure against a small set of records worked out by hand, including empty months, a year end, lost deals in the funnel and no records at all (B1 to B7) | 3 |
| `test_sample_data.py` | The amounts in C4, and that every rule is obeyed, on several dates including the 1st, 29 February and 31 December | 3 |
| `test_startup.py` | A new database is filled once. A restart neither changes a used database nor refills an empty one. Both seed commands do what they say. (C2, C3) | 3 |

### Frontend unit tests (Vitest, beside the code)

| Area | What it proves | Phase |
| --- | --- | --- |
| Formats | Money with and without cents, short amounts, dates and late days | 1 |
| Table | Search in any column ignoring case, sorting by stage and status order, blanks last, and search, sort and filter together (T1 to T4) | 4 |
| Forms | Required names, emails, values and dates. A stage change fills in the usual probability. The server's messages appear beside their fields. Closing with unsaved changes asks first. | 4 |
| States | Loading, empty, no matches, and error with a retry (G4) | 4 |
| Timeline | Activities and stage changes are mixed in order, and stage changes have no edit or delete | 5 |
| Board | Totals after a move, going back after a failed save, and moves sent in order | 6 |
| Dashboard | Labels for overdue, today and upcoming, and the text version of each chart | 7 |

### End-to-end tests (Playwright in Chrome, `e2e/`)

Every test also fails on any error in the browser's console.

| File | What it proves | Criteria | Phase |
| --- | --- | --- | --- |
| `navigation.spec.ts` | The app opens on the dashboard, every section loads, back and refresh work, and an unknown address shows "not found". Nothing is requested from another address. | SC1 | 1 |
| `records.spec.ts` | Each kind of record is added, searched for, sorted, edited and deleted, with a refresh after each change. Cancel in the delete dialog keeps the record. | SC2 | 4 |
| `contacts.spec.ts` | The status filter and its counts work and survive a refresh. Record pages show and open their linked records. | SC3 | 4, 5 |
| `activities.spec.ts` | An activity and follow-up are logged on a contact and on a deal, appear newest first, and can be edited and deleted | SC5 | 5 |
| `rules.spec.ts` | Winning a deal dates it, makes a customer and adds the entry. Deleting an organization keeps its contacts and deals. | SC9 | 5 |
| `pipeline.spec.ts` | Dragging to another column and within one, by mouse and by keyboard, then a refresh. Totals change on the drop. A failed save puts the card back. A deal added in a column gets that stage, and late cards are labeled. | SC4 | 6 |
| `dashboard.spec.ts` | Figures match the records. Winning a deal and adding a follow-up change them. Marking a follow-up done removes it. | SC5, SC6 | 7 |
| `persistence.spec.ts` | Changes survive a restart. Reset brings back the sample data. The empty start stays empty after a restart, and each empty screen leads to a first record. | SC2, SC10 | 8 |
| `accessibility.spec.ts` | Automatic checks of every screen for contrast and labels, using axe, and a deal added with only a keyboard | G5 | 8 |
| `speed.spec.ts` | With 500 of each record, every screen is usable within 1 second (G7). It runs on its own after the others, so they can't slow it down. | G7 | 8 |

### Checks by hand

These need judgment, so passing tests isn't enough.

- [x] Every section and action used in a real browser, the way a salesperson would, with no console errors (SC8)
- [x] Every screen checked by eye at 1280 and 1920 pixels, and against the brand and the mockup (SC7)
- [ ] A fresh copy starts with one command, then works offline (SC1, G8). Checked on Windows with downloads blocked and no requests leaving the computer, but not yet with the internet disconnected.
- [ ] Someone seeing it for the first time takes it for a polished commercial product (SC11, needs another person)
- [ ] A new user adds a contact, a deal and a follow-up without instructions (SC12, needs another person)

Criterion 13, a week of real use, comes after release.
