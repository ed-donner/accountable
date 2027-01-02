# Plan: the Accountable MVP

This is how to build what `docs/spec.md` describes. Read `docs/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md` and the brand skill (`.claude/skills/brand/SKILL.md`) first. IDs such as PIPE-3 are requirements in the spec, and the spec wins if this plan disagrees with it.

There is no code yet, so almost every file is new.

## Files that change

### Existing files

| File | Change |
|---|---|
| `.gitignore` | Add `data/` |
| `AGENTS.md` | The look line points to `docs/BRAND.md`, which doesn't exist. Point it to `.claude/skills/brand/SKILL.md` |
| `docs/STATUS.md` | How to set up, run, test, reset, clear and put a copy back, and what's done. Updated at the end of every phase |

`README.md`, `course/`, `community_contributions/`, `docs/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md` and `docs/mockups/` stay as they are.

### Root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | The npm scripts, the `frontend` workspace, and Playwright Test, TypeScript and concurrently |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12 and its packages. `package = false`, and pytest finds the code in `backend/` |

| Script | Runs |
|---|---|
| `setup` | `npm ci`, then `uv sync --locked` |
| `dev` | `dev:api` and `dev:web` through `concurrently --kill-others`, so if one stops, both stop |
| `test` | `test:types`, `test:web` and `test:api` side by side, then `test:e2e`. Fails if any fails |
| `seed`, `clear` | `python -m accountable seed` and `python -m accountable clear` |

Python scripts run through `uv run --no-sync --directory backend`, so nothing after setup needs the internet.

### `backend/accountable/`

| File | Responsible for |
|---|---|
| `__main__.py` | The commands `serve`, `seed` and `clear`, and their messages |
| `settings.py` | The database's location, both ports and the test date, from `ACCOUNTABLE_DB`, `ACCOUNTABLE_API_PORT`, `ACCOUNTABLE_WEB_PORT` and `ACCOUNTABLE_TODAY` |
| `tables.py` | The six tables, their links, checks and indexes |
| `db.py` | Opening the database, with one way to read and one way to write |
| `store.py` | First start, dated copies, seed and clear |
| `sample_data.py` | Builds the sample records for a given day |
| `rules.py` | Stages, probabilities, late, overdue, follow-up groups and expected revenue. No database access |
| `schemas.py` | What the API accepts and returns, with the limits on each field |
| `errors.py` | Turns every failure into a plain message, with one for each field |
| `main.py` | Puts the app together |
| `organizations.py`, `contacts.py`, `activities.py`, `timeline.py` | Endpoints and queries for each |
| `deals.py` | Listing, adding, editing and deleting deals |
| `pipeline.py` | The only code that changes a deal's stage, place, timeline entries for stages or a contact's status after a win. Used by `deals.py`, move and undo |
| `dashboard.py` | Works out every dashboard figure |

Tests are in `backend/tests/`, with `conftest.py`, `big_data.py` (the 1,000-record generator) and `expected_revenue_cases.json`, which the frontend's tests read too.

### `frontend/`

`package.json`, `tsconfig.json`, `vite.config.ts` and `index.html`, then in `src/`:

| File or folder | Responsible for |
|---|---|
| `main.tsx`, `routes.tsx` | Starting the app, and an address for each page |
| `theme.css` | Every color, font and size as a named token. No other file contains a color code |
| `api/client.ts`, `api/types.ts`, `api/hooks.ts` | Calling the API, its types, and the hooks every screen uses to load and save |
| `lib/format.ts`, `lib/money.ts`, `lib/search.ts` | Dates and money on screen, reading typed amounts and expected revenue, matching a search |
| `lib/secondPress.ts` | Ignoring the second half of a double click, or of a key pressed twice, once the page has changed under it. A click that only closed a calendar isn't a first half |
| `components/` | `Shell`, `Button`, `Panel`, `FormDialog`, `ConfirmDelete`, `DataTable`, `EmptyState`, `LoadError`, `labels` (stage, status, late), `fields` (text, money, date) and `RecordPicker` |
| `features/organizations/`, `features/contacts/`, `features/deals/` | A list page, a record page and a form in each |
| `features/pipeline/` | `PipelinePage`, `Board` (the only file that imports the drag library), `DealCard`, `board.ts` (moves and totals, no React) and `useBoardMoves.ts` |
| `features/activities/` | `ActivityForm`, `Timeline` |
| `features/dashboard/` | `DashboardPage`, `FollowUps`, `RecentActivity`, `Figures`, `RevenueChart`, `DealsWonChart`, `StageBars`, `Funnel` and `sentence.ts` |

Unit tests sit beside the file they test, as `*.test.ts` or `*.test.tsx`.

### `e2e/`

`playwright.config.ts`, `tsconfig.json`, `app.ts` (starts, stops and resets the app for each test worker) and the `*.spec.ts` files listed in Proof.

## Order of work

Six phases. Each ends with an app that runs and `npm test` passing. The board comes second because it's the riskiest part.

**Working rules**

- Write each step's tests from Proof first, see them fail, then write the code.
- Tick each box when it's done, so that a new session can carry on from there.
- Leave the commits to the user.
- Look at every new screen in Chrome at 1280 and 1440 pixels wide before ticking it.

**Decisions that hold in every phase**

- **Saving.** Each endpoint opens `with db.write() as conn:` inside its own function, so the change is committed before the reply is sent. Don't commit from a FastAPI `yield` dependency: checked on version 0.170.8, it commits after the reply, which breaks GEN-3.
- **Connections.** Open SQLite with `autocommit=False` and turn links on with `setconfig`. Checked on Python 3.12: without `autocommit=False`, a failed first start leaves empty tables behind. `db.write()` also takes a lock, so two changes never collide.
- **Record numbers are never reused** (`sqlite_autoincrement=True`), so an old address can't open somebody else's record.
- **Values are the words on screen:** stages `New`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`; statuses `Lead`, `Qualified`, `Customer`; types `Note`, `Call`, `Email`.
- **"Today" comes only from the backend,** through `rules.today()` and `GET /api/meta`. The frontend never asks the browser for the date.
- **The backend does the checking.** Forms show the messages it returns. The frontend checks only what it must turn into a number or a date.
- **Errors** are `{message, fields}`, where `fields` has a message for each field: 422 for invalid input, 404 for a missing record, 409 when something changed first.
- **Limits:** names 200 characters; notes and descriptions 5,000; other text 300; value from 0 to 999,999,999; dates from 2000 to 2100. Text is trimmed, and a name of only spaces counts as empty.
- **No internet.** TanStack Query is set to `networkMode: 'always'`. Its default stops loading and saving when the computer is offline. FastAPI's `/docs` pages are turned off because they load from another site.
- **After any change,** drop the saved dashboard and refresh every other list on screen, so no old figure is shown.

### Phase 1: Foundations

Ends with: the app starts with one command, shows its navigation, and its data can be reset, cleared and copied.

- [x] **Project files.** Create the root files, `frontend/` and `backend/`. These versions installed together and passed a type check on December 31, 2026: React 19.3.1, Vite 8.4.6, TypeScript 6.0.3, React Router 8.5.5, TanStack Query 5.109.0, Table 9.3.8 and Virtual 3.15.6, Recharts 3.11.3, `@hello-pangea/dnd` 18.0.1, React Aria Components 1.23.0, React Hook Form 7.94.0, Sonner 2.0.8, Lucide 1.98.0, Tailwind CSS 4.3.5, Vitest 5.1.2, Playwright Test 1.66.1, concurrently 10.1.0; FastAPI 0.170.8, Uvicorn 0.58.0, SQLAlchemy 2.1.10, Pydantic 2.14.4, pytest 9.2.0, httpx 0.29.0.
- [x] **Tables.** All six from the spec, with `ON DELETE` rules (REC-7), checks for stages, statuses, types, probability, value and one-of contact or deal, and indexes on every link and on stage with position. `deals.position` is a decimal number, and lower is higher on the board. `stage_changes` keeps `prev_probability`, `prev_close_date`, `prev_position`, `set_position`, `contact_id` and `prev_contact_status`.
- [x] **Database access.** `Database(path)` with `read()`, `write()` and `close()`.
- [x] **Rules.** `STAGES` in order, each with its name, probability and whether it's open; `is_late(stage, close_date, today)`; `is_overdue(follow_up_on, today)`; `expected_revenue(pairs)`, which returns `(sum of value × probability + 50) // 100`.
- [x] **Sample data.** `build_sample(today)` returns the same records every time for the same day, meeting DATA-4. No date that must be in the past falls after `today`, even on the 1st of a month. Lost deals have the stage change that lost them. Websites and emails use `.example`, and phone numbers use 555-01xx, so nothing points to a real business.
- [x] **First start, seed and clear.** `prepare(db, today)` creates the tables, the sample data and the `app_info` row in one transaction, only if that row is missing. `back_up(db)` uses SQLite's backup function, and adds `-2` to the name rather than replace a copy. `seed` and `clear` copy first, then replace everything in one transaction, so they're safe while the app is open. A database that can't be read, or was made by a different version, stops the command with its location and changes nothing.
- [x] **Serving.** `python -m accountable serve` checks its port, prepares the database and listens on `127.0.0.1`. `dev:api` adds `--reload`. Only the host names `127.0.0.1` and `localhost` are accepted, so another website can't reach the data (DATA-5). `GET /api/meta` returns `{today, stages}`.
- [x] **App shell.** Theme tokens from the spec's color table, bundled fonts, the narrow navigation from the mockup, a page for each section with its own title and address, and a "Page not found" page. Vite uses `strictPort`, `127.0.0.1` and a proxy for `/api`.
- [x] **Loading and saving.** `request(method, path, body)` throws `ApiError {status, message, fields}`. A reply that isn't JSON, or none at all, becomes the spec's "wasn't saved" message, or "Accountable isn't answering" when loading. Loading retries for about 3 seconds, which covers the backend starting after Vite. Saving never retries by itself.
- [x] **Browser test setup.** `app.ts` gives each worker its own ports, database, copies folder and Vite cache in a temporary folder. It offers `reset('sample' | 'empty' | 'big')`, `stopApi()`, `startApi()` and `restart()`, and stops every process it started. Four workers at most. Tests run on Thursday, October 15, 2026, set with `ACCOUNTABLE_TODAY`. Any browser console error fails the test unless the test expects it.

### Phase 2: Pipeline board

Ends with: cards can be dragged anywhere, everything a move changes is saved together, and it's quick with 1,000 deals.

- [x] **Big database.** `big_data.py` makes 1,000 organizations, contacts and deals and 5,000 activities, with more than half of the deals in Won and Lost, as in real use.
- [x] **List of deals.** `GET /deals` returns rows of `{id, name, organization_id, organization_name, main_contact_id, main_contact_name, stage, value, probability, close_date, position, late}`. Every other endpoint that returns a deal uses the same row.
- [x] **Changing stage.** `change_stage(conn, deal_id, to_stage, today, before_id=None, at_top=False, probability=None, close_date=None)` in `pipeline.py` applies DEAL-1 to DEAL-6 and PIPE-5. A place is halfway between its two neighbors. If they're closer than 0.000001, the column is renumbered first.
- [x] **Move.** `POST /deals/{id}/move` takes `{stage, before_id}` and returns `{deal, stage_change_id, new_customer}`. A move within a column adds no timeline entry. If the card it should go before has left that column, it replies 409 and nothing moves.
- [x] **Undo.** `POST /deals/{id}/undo-move` takes `{stage_change_id}`. It refuses with 409 unless that is the deal's latest change, into Won or Lost, and the stage, place, close date, probability and contact status are still what the move set. If the contact has won another deal since, they stay a customer and the rest is undone.
- [x] **Board logic.** `applyMove(deals, move, stages, today)`, `columns(deals)` and `totals(deals)` in `board.ts`, with the same rules as the backend.
- [x] **Saving moves.** `useBoardMoves` keeps moves that aren't saved yet in React state, and shows the saved list with those moves applied. Query's own cache updates a moment later, which would make a dropped card flash back to its old place. Moves are sent one at a time, in order. A failed move is removed from the list, which puts the card and totals back (PIPE-4).
- [x] **Board.** Six columns from the mockup, each a virtual list from the start: `mode="virtual"`, `renderClone`, TanStack Virtual with at least 3 extra cards above and below, and an extra blank row while a card is over the column. The list on screen doesn't change while a card is being dragged, even if new data arrives.
- [x] **Cards.** The whole card is the handle. Space lifts it, arrows move it, and a click or Enter opens the deal. Spoken instructions are in the app's own words.
- [x] **Totals and messages.** Board and column figures (PIPE-3), and the won and lost messages with Undo for 10 seconds (PIPE-7).
- [x] **Measure it.** Run the board's speed tests from Proof with the big database. Don't start Phase 3 until they pass. If they don't, see the first risk.

### Phase 3: Organizations, contacts and deals

Ends with: every record can be added, found, sorted, opened, edited and deleted.

- [x] **API.** The list, add, open, edit, delete and `delete-preview` endpoints for all three. Lists return each row with the counts and names its table shows. Opening an organization also returns its `contacts` and `deals`, and opening a contact returns their `deals`. Adding or editing a deal returns the same shape as a move, so forms can say who became a customer.
- [x] **Editing a deal.** When the stage changes, `deals.py` calls `change_stage`. A date or probability sent in the same request is kept. For Won and Lost, any probability except 100 or 0 is refused, and so is a missing or future close date (DEAL-3).
- [x] **Adding a name inside a form (REC-6).** Contacts and deals accept `new_organization`, and deals accept `new_main_contact`. The new record is created in the same transaction as the form, so cancelling leaves nothing behind. A contact added this way gets the deal's organization.
- [x] **Table.** One `DataTable` for all three: search, sorting, 50 rows to a page, Edit and Delete on each row, and its state in the page's address. Every word typed must be found somewhere in the searched columns, ignoring case and accents. Tables start sorted by name. Blank cells sort last both ways, and stages sort in pipeline order. Read the guidance that ships in `node_modules/@tanstack/react-table/skills/`, because version 9 differs from version 8.
- [x] **Forms.** `FormDialog` puts the cursor in the first field, saves on Enter, ignores a second press while saving, keeps what was typed if saving fails, and asks before losing changes, half-typed dates included, also on the browser's Back button. An edit sends only what changed, and always sends stage, probability and close date together when the stage changes.
- [x] **Amounts.** The value field accepts `48000`, `48,000` and `$48,000`, and explains why it refuses cents.
- [x] **Deleting.** `ConfirmDelete` shows the counts from `delete-preview` in the spec's wording, with "1 deal" and "2 deals" both right. Deleting from a record's own page returns to its table.
- [x] **Record pages.** Details, linked records and the buttons to add one already linked. A deal's page can change the stage directly. A record that no longer exists gets a page that says so.
- [x] **Board's Add buttons.** Each column opens the deal form at its stage (PIPE-5).

### Phase 4: Activities and follow-ups

Ends with: a call and its follow-up can be logged in a few seconds, and every timeline is right.

- [x] **API.** Add, edit, mark done and delete activities. Removing a follow-up date also clears the next step and done. Timelines return `{kind, id, on, type, description, follow_up_on, next_step, done, overdue, from_stage, to_stage, deal_id, deal_name}`, newest first by date, then by when each was logged. `deal_name` is filled in only on a contact's timeline.
- [x] **Form.** Open at the top of each timeline, with Call, Note and Email as one-click choices. Tomorrow, In 3 days and Next week (7 days from today) set the date, and Next step appears once there is one. Leaving the page with text typed asks first.
- [x] **Timeline.** Entries, follow-ups with a box to mark them done, editing and deleting. Stage changes have neither.
- [x] **Last activity column** on the Contacts table: the latest note, call or email on the contact or on a deal where they're the main contact, leaving out stage changes.

### Phase 5: Dashboard

Ends with: the Day sheet dashboard, with every figure matching the records.

- [x] **Figures.** `figures(deals, stage_changes, today)` in `dashboard.py` works from plain rows, with no queries inside it. Follow the spec's definitions exactly. Percentages round halves up. With nothing closed, the win rate is empty instead of 0%.
- [x] **Funnel.** As the spec defines it. A deal lost from Won counts up to Negotiation.
- [x] **Endpoint.** `GET /dashboard` returns the figures, 12 months, 4 open stages, 5 funnel stages, every open follow-up with its group, and the latest 10 entries. Weeks run Monday to Sunday.
- [x] **Layout.** The mockup's: the sentence in Instrument Serif, follow-ups and recent activity on the left, figures and charts on the right. The sentence has wording for one, for several, for only one of the two kinds, and for nothing late.
- [x] **Charts.** Load the dataviz skill first. Recharts for the line and bar charts, with exact figures on hover and by keyboard. The stage bars and funnel are plain HTML, as in the mockup. Each has its figures in a table for screen readers.
- [x] **Follow-ups.** Marking one done removes it and offers Undo in the message for 10 seconds (ACT-5). Show 8, with a button for the rest.
- [x] **Links.** Every deal, contact and follow-up opens its page.

### Phase 6: Finish

Ends with: everything in Proof passes, and someone else could start the app from `docs/STATUS.md`.

- [x] **Empty screens.** Every section with no records, using the spec's words and an Add button. Charts keep their shape with zeros.
- [x] **Keyboard and contrast.** Go through every action without a mouse. Reduced motion turns off lifting, settling and dialog movement.
- [x] **Speed.** Run every speed test with the big database, and fix what misses.
- [x] **Look.** Compare the dashboard and pipeline with the chosen mockup at 1280 and 1440 wide, and check the other screens against the brand.
- [x] **Use it as a salesperson would,** in Chrome, through every success criterion in `docs/intent.md`.
- [x] **Documents.** Finish `docs/STATUS.md`, including the steps for putting a copy back: stop the app, copy the file from `data/backups/` over `data/accountable.db`, start it again. Follow those steps once to prove they work.

If time runs short, drop what the spec's decision 7 lists, in that order: the win rate, the Last activity column, then adding a name inside a form.

## Risks

The riskiest step is the board in Phase 2. It combines the hardest speed target, a drag library with few recent releases, and moves that must look instant and still be saved correctly.

| Risk | What it would break | What the plan does |
|---|---|---|
| The board is slow with 1,000 cards | PERF-3, one of the four things that must be excellent | Built second and measured before anything depends on it. Columns are virtual lists, which the library recommends above 500 cards. If it still misses, first stop cards redrawing when they haven't changed. If that isn't enough, stop and show the user the measurements before changing the library or showing fewer closed deals |
| A drag library bug with React 19 or virtual lists | Dragging | It installs with React 19, but nobody has tried it here with TanStack Virtual. Only `Board.tsx` uses it, so replacing it means rewriting one file |
| A move looks saved and isn't | Trust in the data | Commits happen before replies. Tests stop the backend mid-use, and restart it to check that everything is still there |
| Undo restores the wrong thing | Deal dates, revenue and contact status | It checks every value first and refuses if anything changed. Each case has a unit test |
| The board and dashboard disagree | DASH-2 | Expected revenue is worked out in both Python and TypeScript, so both are tested with the same file of cases, and a browser test compares the two screens |
| Reset or clear destroys real records | The user's own data | Copy first, stop if that fails, then one transaction. Tests make each step fail and check the old records |
| Tests touch the user's database | The user's own data | Every test sets its own database, and the test setup refuses to start with the default location |
| Dates go wrong around midnight, month ends or on the 1st | Late, overdue and monthly figures | The date is always passed in. Tests cover February 29, month ends, year end and the 1st. An app left open overnight gets the new day when its window is used again |
| `npm run dev` runs React in its slower development mode | PERF-1 to PERF-3 | Speed is measured this way, because it's how the app is used. The charts load separately from the other pages |
| Speed tests fail on a busy or slower computer | `npm test` can't be relied on | They run last, on their own. On an automated build server, where `CI` is set, the limits are three times higher |
| Table 9 is new, and most examples are for version 8 | Phase 3 takes longer | Use the guidance that ships with the package |
| The build is long and may be interrupted | Half-finished work | Every phase ends in a working app, and the ticked boxes show where to carry on |

### Decided against

- **TypeScript 7.** `typescript-eslint` doesn't support it yet, and the course adds that tool on Day 4.
- **Showing every card at once in a column.** Simpler, but the drag library advises against it above 500 cards, and Won and Lost only grow.
- **Saving a card's row number.** Every move would rewrite a column, and Undo couldn't restore the exact place.
- **Updating the saved list of deals directly when a card is dropped.** It's the usual way, but the card would flash back for a moment.
- **Working out dashboard figures in database queries.** 1,000 deals are quick to add up in Python, and plain functions are easier to test.
- **Generating the frontend's types from the API.** The usual tool, `openapi-typescript`, needs TypeScript 5. The types are written by hand and the browser tests catch differences.
- **Playwright's built-in way of starting servers.** Tests need to stop and restart the backend, and each worker needs its own.
- **A database migration tool.** There's one version so far. The version number in `app_info` leaves room for one.

## Proof

`npm test` runs everything here except the last part, and fails if anything fails.

### Backend unit tests, with pytest

| File | Proves |
|---|---|
| `test_rules.py` | Late and overdue start the day after the date, not on it, and never apply to closed deals or done follow-ups (DEAL-7, ACT-5). Expected revenue matches every case in `expected_revenue_cases.json`: none, no value, exactly half a dollar, many small deals and very large ones. Follow-up groups on a Monday, a Thursday and a Sunday |
| `test_tables.py` | The database itself refuses a bad stage, status or type, a probability of 101, a negative value, and an activity with both a contact and a deal or neither. Links are on for every connection. A deleted record's number isn't used again |
| `test_store.py` | First start adds sample data once, and a restart adds nothing (DATA-1). Clear stays empty after a restart (DATA-2). A copy opens and has every record. Two copies in the same second both survive. A failed copy changes nothing, and a failure partway keeps the old records (DATA-3). No database, an unreadable one and one from another version each give a clear message. Seeding works while the app is open |
| `test_sample_data.py` | Every count in DATA-4, for today's date, the 1st of a month, February 29 and December 31. No past event is dated in the future. Won deals' main contacts are customers |
| `test_organizations.py`, `test_contacts.py`, `test_deals.py` | Add, list, open, edit and delete. Only the fields sent change. Required fields, limits, trimming, websites with and without `https://`, and `javascript:` refused (REC-1, REC-2, REC-3). Deleting keeps and unlinks the right records, and the preview's counts match what is deleted (TAB-3, REC-7). New names inside a form are saved with it or not at all (REC-6). Last activity counts activities on the contact and their current deals, but not stage changes. A missing record gives 404 |
| `test_pipeline.py` | For every pair of stages: probability, close date and timeline entry (DEAL-1, DEAL-2, DEAL-5, DEAL-6). A probability set by hand lasts until the stage changes. Won and Lost need a close date that isn't in the future (DEAL-3). A win makes the main contact a customer, from the board, a form, the deal's page and a new deal (DEAL-4). Drops at the top, middle, end and into an empty column, 60 drops into the same gap, and a neighbor that has gone (PIPE-2). New deals and stage changes made elsewhere go to the top (PIPE-5) |
| `test_undo.py` | Undo restores the stage, exact place, date, probability and status, and removes the entry. It refuses after each of those has changed, after a later move, and for a move that wasn't into Won or Lost. A second win keeps the contact a customer (PIPE-7) |
| `test_activities.py` | One contact or one deal, never both. No future dates. Removing a follow-up date clears the next step. Mark done and not done (ACT-1, ACT-2, ACT-5, ACT-6) |
| `test_timeline.py` | Newest first, with same-day entries in the order logged. A contact's timeline has their current deals' entries, labeled, and loses them when the main contact changes (ACT-3, ACT-4) |
| `test_dashboard.py` | Every definition in the spec, each from a few records with the answer worked out by hand (DASH-1). The first and last day of the 12 months, and the day either side. Months with nothing. Funnel: open, won, lost from each stage, added as lost, and won by mistake then lost. No records at all |
| `test_api.py` | A change is in the database before its reply arrives (GEN-3). If one part of a move to Won fails, none of it is saved. Error messages have the right shape. Requests for another host name are refused, and `/docs` is off (DATA-5) |

### Frontend unit tests, with Vitest

| File | Proves |
|---|---|
| `format.test.ts`, `money.test.ts` | `$48,000` and `Dec 31, 2026` whatever the computer's time zone (GEN-4). Typed amounts with a dollar sign, commas, spaces, cents, letters and nothing. The same expected revenue cases as the backend |
| `search.test.ts` | Ignores case and accents. Several words. Symbols such as `(` and `*` are plain text |
| `board.test.ts` | Moves within and between columns, to the top and the end, and onto the same place. Probability, date and late after a move. Totals count only open deals (PIPE-3) |
| `useBoardMoves.test.tsx` | The card moves at once, stays put when the save succeeds, and goes back when it fails. Three quick moves are sent in order, and one failure in the middle undoes only that one (PIPE-4) |
| `client.test.ts` | Field messages, no reply, and a reply that isn't JSON. Loading and saving still work when the browser says it's offline |
| `DataTable.test.tsx` | Search, sorting each way, blanks last, stage order, pages, counts in the status filter, and state in the address (TAB-1, TAB-2) |
| `FormDialog.test.tsx` | Cursor in the first field. Enter saves once, even if pressed twice. A failed save keeps the text and shows each message beside its field. Closing with changes asks first |
| `DealForm.test.tsx` | Choosing a stage fills in the probability and date, which can then be changed. Choosing a main contact fills in only an empty organization (DEAL-2, REC-6) |
| `ActivityForm.test.tsx` | The three date buttons across a month end. Next step appears and disappears with the date |
| `ConfirmDelete.test.tsx`, `sentence.test.ts` | Wording for none, one and several |

### End-to-end tests, with Playwright in Chrome

Each test starts from fresh sample data unless it says otherwise.

| File | Proves |
|---|---|
| `start.spec.ts` | A first start with no database opens on the dashboard with sample data. The five sections are one click away, and refresh, back and forward work on every page (GEN-1, GEN-2). Nothing is requested from outside the computer. A second copy on the same port stops with a message naming the port |
| `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` | For each: add, find by search, sort, edit, delete, refresh, restart the app, and see every change still there (GEN-3, TAB-1, REC-5). Opening a record and going back keeps the search, sorting, filter and page. The delete message's counts are right and linked records remain (TAB-3, REC-7). Contacts: the status filter (TAB-2), and linked records on each page (REC-2 to REC-4). Deals: late ones are marked (DEAL-7), and the stage can be changed on the page |
| `pipeline.spec.ts` | Drag with the mouse to another column, within a column and into the middle of one, then refresh (PIPE-2). Totals change before the save finishes (PIPE-3). A win sets the date and makes the contact a customer, and Undo puts everything back (PIPE-7). Adding in a column (PIPE-5). All six columns fit at 1280 wide, and each scrolls alone (PIPE-1, PIPE-6). A long column scrolls while dragging |
| `activities.spec.ts` | Log each type on a contact and on a deal, with a follow-up and next step. Edit, delete, mark done and not done. A deal's entries appear on its main contact's page. Adding a contact takes one click, typing and Enter, and logging a call with a follow-up takes no more than three clicks (PERF-4) |
| `dashboard.spec.ts` | Every panel is there and its links work (DASH-1). After a win, an edit, a deletion and a new follow-up, the figures change to the expected amounts (DASH-2). Open pipeline and expected revenue equal the board's. Show all, marking one done, and undoing that (ACT-5) |
| `commands.spec.ts` | `seed` and `clear` while the app is open: the copy exists, its location is printed, and the screen is right after a refresh and a restart (DATA-2, DATA-3) |
| `empty.spec.ts` | With no records, every screen has its message and button, and the first record of each kind can be added from there (GEN-5) |
| `failures.spec.ts` | With the backend stopped: saving a form keeps the text and says what to do, a dropped card goes back (PIPE-4), and both work once it's running again. Two tabs: editing a record deleted in the other one gives a clear message |
| `keyboard.spec.ts` | Add a contact, move a card, undo it, log a call, and delete a deal without a mouse (GEN-6). Focus is always visible |
| `awkward.spec.ts` | Names with quotes, `<b>`, emoji, accents and 200 characters show correctly in the table, on a card, in a message and on the dashboard. Two records with the same name can be told apart when choosing one. A double click on Save adds one record |
| `screens.spec.ts` | Saves a screenshot of every screen at 1280 and 1440 wide, with sample data and empty. No page scrolls sideways, the three brand fonts are loaded, and there are no console errors |

### Speed tests, in `speed.spec.ts`

These run last, one at a time, with 1,000 organizations, contacts and deals and 5,000 activities.

| Action | Limit |
|---|---|
| Search, sort or filter each table, from the key or click to the new rows (PERF-1) | 100 milliseconds |
| Open any page by clicking to it, until its records show (PERF-2) | 500 milliseconds |
| Drag a card across the board for 2 seconds (PERF-3) | 95% of frames within 25 milliseconds, none over 100 |
| Drop a card, until it's in place with new totals (PERF-3) | 100 milliseconds |

### Checked by eye, not by `npm test`

- The dashboard and pipeline beside the chosen mockup, and every other screen against the brand skill.
- Every success criterion in `docs/intent.md`, by using the app in Chrome.
- `data/accountable.db` is unchanged after running `npm test`.
- Setup and start by following only `docs/STATUS.md`, in a fresh copy of the project, then again with the internet turned off.
- Windows and Linux aren't tested. The commands avoid anything that works only on a Mac, but nobody has run them there.
