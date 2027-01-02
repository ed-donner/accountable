# Plan: build the Accountable MVP

How we build what `docs/spec.md` describes. The spec says how everything behaves, so this plan points to it instead of repeating it. The look is `docs/mockups/mockup-4-combined.html`. There's no app code yet, so almost every file is new.

IDs: SC is a success criterion in `docs/intent.md`, D a decision and R a requirement in `docs/spec.md`, and K a risk in this plan.

## Files that change

**Repo root (new)**

- `package.json`, `package-lock.json`: the npm workspace and the commands `dev`, `seed`, `clear` and `test`.
- `pyproject.toml`, `uv.lock`, `.python-version`: Python 3.12 and the backend's libraries.
- `scripts/setup.mjs`: plain Node, no libraries. Installs whatever is missing or out of date, and does nothing when all is in place, so later starts work offline. Every command runs it first. If uv is missing, it says how to get it.

**`backend/` (new)**

- `manage.py`: the `seed` and `clear` commands, with the question, the record counts and `--yes`.
- `app/main.py`: the app, its `/api` addresses, field errors, and refusal of any host except `localhost` and `127.0.0.1`.
- `app/config.py`, `app/clock.py`: the database path and the one "today" function. Tests set them through `ACCOUNTABLE_DB` and `ACCOUNTABLE_TODAY`.
- `app/db.py`: connections, the shared list of tables that each area adds its own to, and one database transaction per request, so a change is saved completely or not at all.
- `app/sample_data.py`: the sample data, dated around today.
- `app/organizations/`, `contacts/`, `deals/`, `activities/`, `pipeline/`, `dashboard/`: one folder per area, with only the files it needs:
  - `routes.py`: its addresses, and nothing else.
  - `schemas.py`: what can be sent and returned, with the field checks.
  - `service.py`: makes its changes.
  - `queries.py`: reads.
  - `tables.py`: its own table.
  - `rules.py`, in `deals/` only: everything in R2, with no database or web code. The form and the board both go through it.
- `pipeline/` and `dashboard/` only read, so they have no `service.py` or `tables.py`. Moving a card belongs to `deals/`.
- `migrations/`: Alembic, with one first migration. It loads every area's `tables.py`.
- `tests/`: pytest, plus `large_data.py`, which builds the 2,000-contact database for the speed check.

**How the areas use each other:** an area can read any table, but only changes its own. To change another area's records, it calls that area's `service.py`. Winning a deal, for example, calls `contacts/service.py` to make the contact a customer, and `activities/service.py` to add the timeline entry. There are two exceptions: the database clears or deletes linked records itself when something is deleted, and `sample_data.py` and `manage.py` fill and empty every table.

**`frontend/` (new)**

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`.
- `src/styles/`: the color and font variables from `docs/mockups/shared/brand.css`, already named by purpose.
- `src/api/`: one client and the record types.
- `src/lib/`: money, dates, and the stages with their names, order, colors and usual probabilities.
- `src/components/`: navigation, table, record dialog, delete dialog, record picker, stage dot, Late tag, messages, and empty and error states.
- `src/features/`: `dashboard`, `organizations`, `contacts`, `deals`, `activities`, `pipeline`. Unit tests sit beside the code.

**`e2e/` (new)**: `playwright.config.ts`, helpers (including one that drags a card), and one test file per area.

**Existing files that change**

- `docs/STATUS.md`: how to run the app, and what's done.
- `docs/TECH_STACK.md`: one line for `npm run clear`.
- `AGENTS.md`: point to `docs/spec.md` and `docs/plan.md`.

`README.md`, `docs/intent.md`, the mockups and the brand skill stay as they are. `.gitignore` already covers the database and build files.

## Order of work

Each phase ends with something that runs and its tests passing. Don't start the next one until they do.

Every screen is built with its empty, loading and error states, and works with the keyboard, in the phase that adds it. Phase 7 only checks them.

"Covers" gives the requirements each phase builds. "Meets" gives the success criteria that are fully met for the first time once it's done. R8 is built with every screen, in Phases 3 to 6.

**Phase 1: Foundations**

- Covers: R9 (`npm run dev` and `npm test`), R10 (private, and fonts that work offline), and the brand colors and navigation under Design.
- Meets: none yet. It starts SC1 and SC7.

1. Root commands, setup script, an empty backend and an empty frontend. `npm run dev` starts both and prints one address, `http://localhost:5173`. The backend listens on `127.0.0.1:8321`, and Vite passes `/api` to it.
2. Brand variables, fonts and the navigation, with five empty pages.
3. The three test tools, one small test each, all run by `npm test`. The browser tests start their own copy of the app on ports 5174 and 8322 with their own database.
4. A throwaway check that `@hello-pangea/dnd` can drag a card between scrolling columns of 500 cards on the installed React. If it can't, choose another library now, before anything depends on it.

**Phase 2: Data and rules**

- Covers: R1, R2, R3 (what happens to linked records), R9 (sample data, `seed` and `clear`), and Room to grow under Design.
- Meets: SC10. It starts SC2, SC4 and SC5.

1. The four tables, each in its own area, their links and the first migration.
2. The deal rules, written test first.
3. Organizations, contacts, deals and activities through the API, including timelines and moving a card.
4. Sample data, the first start, `seed` and `clear`.

**Phase 3: Records on screen**

- Covers: R3 (the messages), R4, R5 except timelines, and the dialogs under Design.
- Meets: SC2 and SC3.

1. The shared pieces: table, record dialog, delete dialog, record picker, messages.
2. Organizations from end to end, to prove the pattern: table, add, edit, delete, record page.
3. Contacts, with the status filter. Then Deals, with the Late tag.
4. Search, filter, sort and page kept in the address, so going back restores them.

**Phase 4: Activities**

- Covers: R5 (timelines and logging an activity).
- Meets: SC9, and SC5 except for the dashboard.

1. The timeline on contact and deal pages, including the entries from a contact's deals.
2. The logging box, then edit, delete and mark done.

**Phase 5: Pipeline**

- Covers: R6.
- Meets: SC4.

1. The board as in the mockup, with its figures worked out from its cards.
2. Dragging, saving, and putting the card back if the save fails.
3. Add deal in a column, and moving cards with the keyboard.

**Phase 6: Dashboard**

- Covers: R7.
- Meets: SC1, SC5, SC6, SC7 and SC8.

1. The figures in the backend, each with a test against a small set of records worked out by hand.
2. Headline figures and follow-ups, with Undo.
3. The three charts in Recharts. Open pipeline and the funnel are plain HTML and CSS, as in the mockup.
4. Recent activity.

**Phase 7: Finish**

- Covers: R10, and a check of R8.
- Meets: SC11. It checks SC1, SC7, SC8, SC9 and SC10 again.

1. Go through every empty, loading and error state in R8, and every screen with the keyboard alone. Fix what's missing.
2. Speed check with the large database, offline check and contrast check.
3. Each screen compared with the mockup at 1280 and 1440 pixels wide.
4. `docs/STATUS.md`, `docs/TECH_STACK.md` and `AGENTS.md`, then the walk-through at the end of Proof.

## Risks

**Riskiest first**

- **K1. The board (Phase 5).** Three things can go wrong:
  - *The card jumps back for a moment after a drop.* Update the cards on screen in the drop itself, before anything waits for the server.
  - *Two quick drops overwrite each other.* Save moves one at a time, and reload the board only after the last one.
  - *Hidden older deals in Won and Lost upset the order.* The move names the card below it, and the backend shifts the rest of the column in the same save.
- **K2. The drag library is quiet.** `@hello-pangea/dnd` was last published in February 2025. It accepts React 19, and the Phase 1 check tells us early if that isn't enough.
- **K3. A large board may be slow,** since `npm run dev` runs React's slower development version. Redraw only the cards that changed. If that isn't enough, draw only the cards in view, which the library supports.
- **K4. Dates near midnight.** Close and follow-up dates are plain local dates, and only times are stored in UTC. "Today" is never worked out from a UTC time.
- **K5. Losing the salesperson's data.** A new database is built in a separate file and renamed once complete, so an interrupted first start can't leave a half-filled one. `seed` and `clear` do all their work in one save. Tests refuse to run on `data/accountable.db`.
- **K6. Dashboard figures that look right but aren't.** Check them against hand-worked totals, and check that they agree with each other: funnel Won = the 12 months' revenue, and the line's last point = Won this month.
- **K7. Very new library versions.** React Table 9, Vite 8, Vitest 5 and TypeScript 7 are recent major versions, so older examples may be wrong. Use the documentation for the installed version, and commit the lock files.
- **K8. SQLite ignores links between tables unless told otherwise.** Each connection switches them on with `PRAGMA foreign_keys`. That setting is the only exception to "no raw SQL".
- **K9. Mac and Windows can't be tested here.** This computer runs Linux under Windows. Keep every script in Node or Python, with no shell-only syntax, and say in `docs/STATUS.md` what wasn't tested.

**Settled here, because the spec doesn't say**

- If a form changes the stage and the probability or close date together, the stage applies first, then what was typed.
- "Last 90 days" and "next 7 days" both include today and the last day.
- Moving a deal between Won and Lost sets the close date to today and adds a timeline entry.
- Removing a follow-up date also clears its done mark. So does changing it to another day, because there's something to do again, unless it's marked done in the same change.
- Picking from 2,000 contacts needs a search box, which Radix doesn't have. Add `cmdk`, shown in a Radix popover, for the organization and main contact fields.

**Decided against**

- Building the dashboard first: it needs real records and rules behind it.
- Searching and sorting in the backend: the browser is quick enough at these sizes, and the spec asks for it there.
- A reset button or address for the tests: it could delete real data, so they use the `seed` and `clear` commands instead.
- One shared file for all the tables: it would keep growing as ERP areas arrive.
- A swappable wrapper around the database: SQLAlchemy already covers the move to PostgreSQL.
- Running the built version for daily use: `npm run dev` is what the stack document names. Revisit only if the speed check fails.

## Proof

`npm test` runs all three sets below and fails if any test fails. The tests use a fixed "today", so results don't depend on the date.

**Backend unit tests (pytest)**

- Deal rules (R2): every row of the table, for a move and for an edit. Includes reopening, Won to Lost, no main contact, and added straight into Won.
- Late (R2): yesterday, today, no date, and closed deals.
- Card order (R6): top, middle, end, the same column, an empty column, and a column with hidden older deals.
- Data checks (R1): value, probability, email, website (only web addresses), no future "when it happened", and exactly one of contact or deal.
- Deleting (R3): linked records stay and lose the link, activities go, past revenue doesn't change.
- Timelines (R5): newest first, a contact's deals included, and stage entries can't be edited or deleted.
- Dashboard (R7): each figure against hand-worked totals, the 12-month and 90-day edges, a year that crosses January, lost deals in the funnel, and no data at all.
- Sample data (R9): every promise in the spec, created on several dates, including the 1st of a month and February 29.
- Commands (R9): the first start, `yes`, any other answer, `--yes`, no terminal, and no sample data coming back after `clear`.
- A move to Won that fails halfway leaves the deal, its contact and its timeline as they were (R2, R6).
- Requests from an unknown host are refused (R10).

**Frontend unit tests (Vitest)**

- Money (R1): reading `12500`, `12,500` and `$12,500.50`, and showing cents only when there are some.
- Dates (R5, R7): "3 days overdue", "Today", "Sat, Jan 2", the year of a follow-up in another one, and the Tomorrow, In 3 days and In a week buttons.
- Tables (R4): search, stage and status order, empty values last, and paging.
- Board (R6): column and board figures before and after a move, and the card going back after a failed save.
- Month so far (R7): the running total, two deals on one day, and nothing won yet.
- Forms (R8): errors beside the field, nothing typed is lost, and a question before closing. The box that logs an activity (R5) asks too.

**End-to-end tests (Playwright, installed Chrome)**

Every test also fails if the browser's console shows an error. Each names the success criterion or requirement it proves.

- Start: opens on the dashboard with sample data on all five sections (SC1).
- Organizations, contacts and deals: add, search, sort, edit, delete with the right message, still there after a refresh and after a restart (SC2).
- Contacts: filter by status, open linked records, and go back to the same table view (SC3).
- Pipeline: drag to another column, drag within a column, refresh, Won and Lost, add in a column, a late card, the keyboard, and a failed save (SC4).
- Activities: log a call with a follow-up, see it on the deal, the contact and the dashboard, mark it done, undo (SC5).
- Dashboard: win a deal and see every affected figure change (SC6).
- Empty: after `clear`, every section makes sense and can add its first record (SC2).
- Offline: no request goes anywhere except this computer (R10).

**Checked by hand, with the results in `docs/STATUS.md`**

- Speed with the large database, against the spec's 1 second and 0.2 seconds. It's not in `npm test`, because timings vary between computers.
- Every screen beside the mockup, and an unused `git clone` started with `npm run dev` alone (SC1, SC7).
- A full walk-through in Chrome as a salesperson: every section and every action, no console errors, and a call with a follow-up logged in under 30 seconds (SC9, SC11).
- Clear at a glance: you ask someone who hasn't seen Accountable to open the dashboard and say, within a minute, how sales are going and what needs doing today. The coding agent can't stand in for this (SC8).
- A solid base: read the code against "Room to grow" in the spec. Every read and write goes through the backend, nothing relies on SQLite alone except the setting in K8, each area has its own folder in the backend and the frontend, and no area changes another's records except through its `service.py` (SC10).
