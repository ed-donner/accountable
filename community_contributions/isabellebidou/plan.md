# Plan: the Accountable MVP

How to build what `docs/intent.md` asks for and `docs/spec.md` designs. No code exists yet, so every file below is new unless marked changed. `README.md` and `course/` are not touched.

## Files that change

**Repo root**
- `package.json`: npm workspaces (`frontend`, `e2e`) and the scripts `dev`, `test`, `seed`.
- `pyproject.toml`, `uv.lock`: Python 3.12, FastAPI, SQLAlchemy, pytest, httpx.
- `.gitignore` (changed): `node_modules/`, `.venv/`, `data/`, `test-results/`, `playwright-report/`.
- `docs/STATUS.md` (changed): updated at the end of every phase.
- `docs/spec.md` (changed once): add the timeline endpoint noted in phase 5.

**Backend, `backend/`**
- `main.py`: the FastAPI app, router wiring, and seeding when the database file is new.
- `db.py`: table definitions, engine, foreign keys switched on for every connection, database path from `ACCOUNTABLE_DB`.
- `schemas.py`: request and response models with the validation rules.
- `rules.py`: stage probabilities, open, late, needs-contact, close date on Won and Lost, the stage-change entry text. Takes `today` as an argument so tests can fix it.
- `seed.py`: sample data relative to today, and the reset entry point for `npm run seed`.
- `routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py`: one file per record type. `deals.py` holds `move`.
- `tests/`: `conftest.py`, `test_db.py`, `test_rules.py`, `test_crud.py`, `test_delete.py`, `test_move.py`, `test_activities.py`, `test_dashboard.py`, `test_seed.py`.

**Frontend, `frontend/`**
- `package.json`, `vite.config.ts` (proxy `/api`, Vitest), `tsconfig.json`, `index.html`, a favicon.
- `src/main.tsx`, `src/App.tsx` (router and shell), `src/styles/tokens.css` (brand colors, type, fonts from `@fontsource`).
- `src/api/client.ts`, `src/api/hooks.ts`, `src/types.ts`.
- `src/lib/format.ts` (money, compact money, dates), `totals.ts` (open totals, expected revenue), `funnel.ts`, `reorder.ts` (move a card between or within columns), `flags.ts` (late, needs contact).
- `src/components/`: `Rail`, `PageHeader`, `DataTable`, `SidePanel`, `ConfirmDelete`, `Badge`, `Tag`, `Money`, `Timeline`, `ActivityForm`, `EmptyState`.
- `src/forms/`: `OrganizationForm`, `ContactForm`, `DealForm`.
- `src/pages/`: `Dashboard`, `Organizations`, `OrganizationDetail`, `Contacts`, `ContactDetail`, `Deals`, `DealDetail`, `Pipeline`.
- `src/charts/`: `RevenueLine`, `DealsBar`, `PipelineDonut`, `Funnel` (all Recharts).
- `src/**/*.test.ts(x)`: Vitest files beside the code they test.

**End to end, `e2e/`**
- `package.json`, `playwright.config.ts` (installed Chrome, starts the app on its own port with its own database file, fixed `ACCOUNTABLE_TODAY`).
- `helpers.ts` (reset the test database, console and network watchers), `tests/01-start.spec.ts` to `tests/08-reset-restart.spec.ts`.

## Order of work

Each phase ends with `npm test` passing, a look at the result in Chrome, and a `docs/STATUS.md` update. The next phase does not start until then.

**Phase 1: skeleton.**
- Root `package.json`, workspaces, `uv` project, FastAPI with `GET /api/health`, a Vite page that calls it, `concurrently` for `npm run dev`.
- One trivial test per layer (pytest, Vitest, Playwright) so `npm test` runs all three.
- Check that `npm run dev` works from a clean clone, and that Playwright finds Chrome.
- Done when: `npm run dev` shows the page with the health result, and `npm test` is green.

**Phase 2: data model, rules, seed.**
- Tables with foreign keys, delete behavior and the one-parent check on activities. `rules.py`. `seed.py` with a fixed random seed, `npm run seed`, and seeding on first start only.
- Done when: the rules, database and seed tests pass, and `npm run seed` twice gives the same shape.

**Phase 3: organizations end to end.** This sets the pattern.
- API: list, create, read, update, delete, impact counts.
- Frontend: shell and rail, tokens and fonts, API client, `DataTable` (search, sort), `SidePanel` form, `ConfirmDelete` with counts, detail page.
- Done when: organizations can be added, found, sorted, edited and deleted in Chrome, and the first end-to-end spec passes.

**Phase 4: contacts, then deals.**
- Same pattern for contacts (status filter, detail page with linked records) and deals (stage, value, probability, close date, main contact from the chosen organization).
- Late marking and the "Needs contact" flag in the deals table. Rule code shared by the form and by `move`.
- Contact delete: deals keep going without a contact.
- Done when: success criteria 2 and 3 hold for all three tables, except the flag on the board and dashboard.

**Phase 5: activities and timelines.**
- Activities API, `ActivityForm`, `Timeline` on contact and deal pages, follow-up done toggle, stage-change entries created by deal updates.
- Add `GET /api/contacts/{id}/timeline` and `GET /api/deals/{id}/timeline` to `docs/spec.md`, since the spec does not name them. The contact timeline includes activities on the deals where they are the main contact.
- Done when: success criterion 5 holds apart from the dashboard list.

**Phase 6: pipeline.**
- `POST /api/deals/{id}/move`, positions, `Pipeline` page with dnd-kit, optimistic move and rollback on failure, totals from `totals.ts`, "Add deal" in a column, late and "Needs contact" tags.
- Done when: success criterion 4 holds, and the board matches `mockup-3-pipeline.png` in layout.

**Phase 7: dashboard.**
- `GET /api/dashboard`, the four tiles, four Recharts charts, follow-ups with "Mark done", recent activity, needs-contact panel.
- Done when: success criteria 5 and 6 hold, and the page matches `mockup-3-dashboard.png` in layout.

**Phase 8: polish and sign-off.**
- Brand pass on every screen (colors, type, contrast, empty states, wording). Console sweep. All eight end-to-end specs. The by-hand run from criterion 8. Write the run commands and prerequisites into `docs/STATUS.md`.
- Done when: every success criterion passes and the by-hand checklist in Proof is ticked.

**Phase 9: small screens (added after the first by-hand look).**
- Found by hand: on a phone in portrait the dashboard does not fit. The page is wider than the screen (390px screen, 483px page), the side rail keeps its width, the chart panels stay in rows of two and three and are squeezed until text wraps one word per line, and the charts collapse. A second find, on the same screen: the tooltip on the Open pipeline donut was drawn under the centre label and its text was Marigold on white.
- Below 720px wide: the side rail becomes a bar fixed to the bottom of the screen with the same five icons; the page uses one column with smaller side padding; the tiles, chart panels, follow-ups, recent activity and needs-contact panel stack one under the other, each full width; the page header wraps. Charts keep a readable height and their labels do not overlap. Tables and the pipeline board scroll sideways inside their own panel, never the page.
- Chart tooltips share one style: above everything else on the page, Midnight text.
- Done when: `09-small-screen.spec.ts` passes, and the dashboard at 390px wide has been checked by eye against the screenshot.

## Risks

1. **Dragging is easy to get wrong and hard to test.** Between-column drops, within-column drops, empty columns and the rollback on failure all need to work. Mitigation: keep the reorder logic in `reorder.ts` with unit tests, give dnd-kit a pointer activation distance and a keyboard sensor, and drive the end-to-end test with step-by-step mouse moves.
2. **"Today" differs between server, browser and tests.** Late deals, overdue follow-ups, the 6-month window and the close date on Won all depend on it. Mitigation: `rules.py` and the dashboard take `today` as a parameter, `ACCOUNTABLE_TODAY` fixes it for the end-to-end run, and the frontend never works out lateness itself, it reads it from the API.
3. **Two places compute totals.** The board adds up in the browser for instant updates, and the dashboard uses the server. Mitigation: both are tested against the same small data set and must give the same open value and expected revenue.
4. **SQLite does not enforce foreign keys unless asked.** Without the pragma on every connection, deletes leave orphans and the delete rules silently fail. Mitigation: a `test_db.py` test that fails when the pragma is missing, and deletes done in one transaction.
5. **Tests touching real data.** Mitigation: the database path comes only from `ACCOUNTABLE_DB`, tests and e2e set their own file, and a test fails if the path is the default one.
6. **Windows and Linux for `npm run dev`.** Environment variables and process handling differ. Mitigation: use `concurrently`, set environment variables in `playwright.config.ts` and Python rather than in npm scripts, and keep paths relative. I can only run it on this Mac, so Windows and Linux are untested.
7. **Offline use.** A stray CDN link or a font from Google would work here and fail offline. Mitigation: fonts from `@fontsource`, and an end-to-end check that fails on any request outside localhost.
8. **Spec gaps found while writing this plan.** The timeline endpoints are missing (fixed in phase 5). The meaning of "restart" for persistence needs a test that reopens the database file. Both are covered below.
9. **Charts drifting from the mockup.** Recharts defaults look different from the mockup, especially the donut and the funnel. Mitigation: style them in the chart components and compare to the mockup screenshots by eye at the end of phase 7.
10. **Size.** This is eight phases of work with a lot of screens. Mitigation: phase 3 fixes the patterns once, and later tables reuse them. If time runs short, phases 1 to 6 already give a working CRM with a pipeline, and the dashboard is the last piece.
11. **Console errors that hide in the details.** A missing favicon, a React key warning or a failed request counts as an error under criterion 8. Mitigation: the console watcher in `helpers.ts` fails any test that sees one, from phase 3 on.
12. **Layouts only tried at desktop width.** Every screen was checked at 1440px and 1024px, so a phone width was never seen until a person tried it. Mitigation: phase 9, and a test that opens every screen at 390px and fails on sideways scrolling or text that overflows its panel.

## Proof

`npm test` runs all of the following and fails if any test fails. The Playwright tests use their own database and never touch `data/`.

### Backend unit tests (pytest)

- `test_db.py`: foreign keys are on; an activity with both parents, or none, is rejected; a deal with an unknown stage is rejected.
- `test_rules.py`: probability for each of the six stages; open and not open; late (open and before today, not late on today, not late without a date, not late when Won or Lost); needs contact; close date is today when the stage becomes Won or Lost; a hand-set probability survives an edit that keeps the stage and is replaced when the stage changes; value below zero and probability outside 0 to 100 are rejected.
- `test_crud.py`: create, read, update and delete for each record type; missing required fields give 422, unknown ids give 404; a bad email gives 422; a deal without an organization is rejected on create and on edit; a main contact from another organization is rejected; changing a deal's organization clears a main contact that no longer fits.
- `test_delete.py`: deleting an organization keeps its contacts and deals with no organization and leaves activities alone; deleting a contact deletes its activities and keeps its deals with no main contact; deleting a deal deletes its activities; each `impact` count is right; a failure part-way leaves nothing changed.
- `test_move.py`: moving between columns changes stage and probability, sets the close date for Won and Lost, renumbers positions with no gaps in both columns, and logs "Moved from X to Y"; moving within a column changes only the order and logs nothing; moving into an empty column; an invalid stage or position gives 422; a new deal in a column goes to the end; a stage change through the edit form does the same as a move.
- `test_activities.py`: an activity belongs to exactly one parent; `stage_change` entries cannot be created, edited or deleted by hand; a follow-up can be marked done and undone; deal and contact timelines come back newest first; a contact's timeline includes activities on deals where they are the main contact, labelled with the deal.
- `test_dashboard.py`, on a small known data set: monthly revenue and counts use the close date and the 6-month window, including a deal on the first and last day of a month and one just outside the window; open pipeline value and expected revenue; value by stage; the funnel counts each deal toward every stage up to its own and leaves Lost out; follow-ups are overdue first, then upcoming, and done ones are left out; recent activity is the latest 10 and includes stage changes; the needs-contact list includes open and closed deals.
- `test_seed.py`: counts are in the ranges in the spec; every stage has at least 3 deals; at least 3 are late; at least 1 has no main contact; there are overdue and upcoming follow-ups; Negotiation, Won and Lost deals have stage-change entries; two runs give the same shape; reset replaces edits; a new database is seeded on first start and an existing one is not seeded again; after the app is closed and opened again on the same file, every change is still there.

### Frontend unit tests (Vitest)

- `format.test.ts`: "$48,000 USD", the compact "$48k", zero, large values, dates such as "31 Jan 2027".
- `totals.test.ts`: open value and expected revenue count only New to Negotiation; the totals change after a card moves; empty columns give zero.
- `reorder.test.ts`: move to another column at the top, middle and bottom; within a column up and down; into an empty column; dropping where it already is changes nothing.
- `funnel.test.ts`: cumulative values in the right order, Lost left out.
- `flags.test.ts`: late and needs-contact follow the API's flags.
- `DataTable.test.tsx`: search matches any text column, case-insensitive; sort by text, number and date in both directions; an empty result shows the empty message.
- `ConfirmDelete.test.tsx`: the message names the counts from the impact response, and singular and plural read correctly.
- `forms.test.tsx`: required fields block saving and show a message; the deal form lists only the chosen organization's contacts and clears the contact when the organization changes.

### End-to-end tests (Playwright, Chrome)

Every spec fails on any console error or any request outside localhost.

| Spec | Success criterion | What it does |
| --- | --- | --- |
| `01-start.spec.ts` | 1 | Opens the app, lands on the dashboard, visits every section and finds sample data on each. |
| `02-records.spec.ts` | 2 | For organizations, contacts and deals: add, search, sort by a heading, edit, delete after the confirmation, reload and check each change is still there. Cancel on the confirmation changes nothing. |
| `03-links-and-flag.spec.ts` | 3 | Filters contacts by status. Detail pages show linked records. Deletes the main contact of a deal and finds "Needs contact" on the deals table, the pipeline card and the dashboard. Assigns a new contact and the flag goes in all three places. The confirmation for an organization names the counts. |
| `04-pipeline.spec.ts` | 4 | Drags a card to another column, then checks the stage and probability in the deals table. Drops a card higher and lower in its own column and checks the order after a reload. Checks the board and column totals change at once. Adds a deal in a column and checks its stage. Checks late deals stand out. |
| `05-activities.spec.ts` | 5 | Logs a note, call and email with follow-ups on a contact and a deal. Checks the timeline order, edits and deletes an entry, checks the stage-change entry after a drag, and that a stage-change entry cannot be edited. |
| `06-dashboard.spec.ts` | 6 | Compares the tiles and chart labels with the API's figures. Marks a deal Won and checks revenue and deals won change. Adds a follow-up and sees it as upcoming, then overdue by date, then marks it done and it leaves the list. |
| `07-look.spec.ts` | 7 | Visits every screen at 1440px and 1024px and checks there is no console error, no sideways scrolling on the page itself, fonts load from the app, and the dashboard has a line chart, a bar chart and a donut. Saves a screenshot of each screen for the by-eye check. |
| `09-small-screen.spec.ts` | 7 | At 390px wide, portrait: every screen has no sideways page scroll; the navigation is a bar at the bottom with all five links working; on the dashboard the tiles, charts, follow-ups, recent activity and needs-contact panel are each full width and stacked, and no text overflows its panel. Hovering the donut shows a tooltip above the centre label. Saves screenshots. |
| `08-reset-restart.spec.ts` | 2 | Makes changes, runs the reset command and checks the sample data is back. Restarts the app on the same database file and checks the changes made before the restart are still there. |

### By hand in Chrome (criterion 8)

Done once, near the end of phase 8, with `npm run seed` first and the console open:
- Start with the one documented command and open the app.
- Use every section and every action in `intent.md` the way a salesperson would.
- Compare every screen with the mockup and the brand by eye: colors, type, spacing, wording, money always with USD.
- Confirm there are no errors in the console on any screen.
- Record the result in `docs/STATUS.md`.
