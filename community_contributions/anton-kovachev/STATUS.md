A project-scoped Playwright MCP server is configured in `.mcp.json`.

Brand guidelines are available as the project `brand` skill for UI work.

Repository-scoped Copilot CLI settings are in `.github/copilot/settings.json`.

The MVP intent has been clarified with the salesperson workflow, record fields, soft-retirement rules, deal actual values, responsive browser support, SQLite persistence, and configurable Won/Lost retention.

The MVP specification is now documented in `docs/spec.md`, covering implementation concerns, data model, API, frontend behavior, lifecycle rules, sample data, testing, and acceptance criteria.

The specification has been reviewed and revised: closing and reopening deals, stage history for the sales funnel, activity linking and locking, retirement rules, settings, narrow screens, and colour contrast. `docs/TECH_STACK.md` covers technology choices only. Restoring retired records and cancelled deals is confirmed.

The frontend framework is now Next.js instead of React with Vite, with FastAPI still the only backend. `docs/spec.md` and `docs/TECH_STACK.md` are updated.

Three design directions for the dashboard and pipeline (Ledger, Stages, Today) are in `docs/mockups/` as HTML files with screenshots. They share sample data from `data.js`.

The chosen design is the Ledger dashboard, the Today pipeline board, and an improved Stages sales funnel. It is in `docs/mockups/final-dashboard.html` and `final-pipeline.html`, and `docs/spec.md` describes it.

The implementation plan is in `docs/plan.md`, with the code laid out in clean architecture layers. Phase 0 is done: the gaps are settled and written into `docs/intent.md` and `docs/spec.md`. Deals are cancelled rather than retired, and contacts have a required unique email and never change organization.

## Running the app

Install Node.js 24 or later and uv first.

- `npm run dev` starts both servers. Open `http://localhost:3000`.
- `npm test` runs the backend, frontend, and browser tests.
- `npm run seed` restores the sample data after asking. `npm run seed -- --yes` skips the question.

## Phase 1: skeleton and commands (done)

The root commands, the FastAPI app with its `Origin` check, the Next.js shell with empty pages, and the three test setups are in place. BE-17, FE-10, and E2E-01 pass, and `npm run check` reports no errors. A clean copy of the files that git would include started with `npm run dev`. The frontend layer rules were checked by breaking them on purpose.

The font files are in `frontend/src/fonts/` with their licences.

## Phase 2: data, rules, and sample data (done)

All tables, the clock, the stage, money, and date rules, seeding, and reset are in place. BE-01 to BE-07 pass, with 67 backend tests and 92% line coverage. black, ruff, mypy strict, and the backend layer rules report no errors. There are no API endpoints for the data yet.

Run `npm run seed` after any later change to the tables, as there is no migration tool.

## Phase 3: organizations and contacts (done)

Both can be listed, searched, sorted, added, edited, retired, and restored, in the API and in the web app, with detail pages for each. Narrow screens show cards in place of tables. BE-08 to BE-11, FE-01 to FE-03, and E2E-02 to E2E-04 pass.

Both ways of starting the backend now pass `--timeout-keep-alive 75` to uvicorn. With the 5 second default, the Next.js proxy sometimes reused a connection the backend was closing, and the request failed.

Deal links open a placeholder until Phase 4. Timelines arrive in Phase 6.

## Phase 4: deals and settings (done)

Deals can be listed, searched, added, edited, moved between stages, closed as Won or Lost, reopened, cancelled, and restored, with a detail page showing the stage history. The settings page changes the salesperson's name and the two periods, and the header shows the name. BE-12 to BE-16, FE-04 to FE-06, and E2E-05 to E2E-07 pass.

Menus use `@radix-ui/react-dropdown-menu`.

## Phase 5: pipeline board (done)

The board has a column per stage with totals and cards. Cards can be dragged between and within columns, by mouse, touch, or keyboard, and every card also has Move to or Reopen. Dropping on Won or Lost, or dragging a closed card back, asks first. BE-18, BE-19, FE-07, and E2E-08 to E2E-11 pass. Touch dragging has not been tried by hand.

Dragging uses `@dnd-kit`. E2E-01 now expects the board's heading to be the summary sentence, as the spec describes.

## Phase 6: activities and follow-ups (done)

Organization, contact, and deal pages show a timeline that rolls up the entries of linked records, including stage changes. Activities can be added and edited, follow-ups marked done, and entries are locked when a deal closes or a record is retired or cancelled. BE-20 to BE-22, FE-08, E2E-12, and E2E-13 pass.

The stage history section of the deal page now has its own label, so that E2E-06 and E2E-08 can tell it apart from the timeline.

## Phase 7: dashboard (done)

The home page shows the headline figures, sales funnel, follow-ups, two monthly charts, and recent activity. BE-23 to BE-25, FE-09, E2E-14, and E2E-15 pass, and the page was compared with `mockups/final-dashboard.png`.

Charts use `recharts`. The root `package.json` lists `react-is`, because without it npm gave recharts an old version that does not match React 19.

E2E-15 found that long names and very large amounts could widen a page. The tables, headline figures, and funnel columns were fixed.

## Phase 8: polish and verification (two checks outstanding)

An accessibility scan of every screen and dialog at desktop and phone widths found no contrast failures. It did find a skipped heading level on the narrow list screens, which is fixed. The one remaining note is that the Move to menu is drawn outside the page's landmarks. Every control can be reached by keyboard with a visible focus, and dialogs keep focus and give it back. No page scrolls sideways from 320px to 1920px.

The dashboard and board were compared with the mockups at 1440px, 900px and 390px, using the mockups' data and date. They match apart from three intended differences: closed cards show Reopen, as the spec asks; on phones the funnel shape is a little narrower so its headings stay inside the panel; and chart amounts are 11px where months are close together, so they do not run into each other. The comparison led to fixes in button and menu size, chart proportions and labels, and the dashboard layout at middle widths.

The accessibility scan was repeated at all three widths after these changes, with no contrast or heading failures. Besides the menu note above, it reports that the Move to button's spoken name ("Move <deal> to") does not contain its visible text as one phrase, which can matter for voice control. This is not changed.

`npm test` passes (245 backend tests at 98% coverage, 146 frontend, 16 browser) and `npm run check` reports no errors.

### Manual checks

Browser checks were driven by scripts, with screenshots checked by eye. Nobody has used the app by hand.

| Check | Result |
|---|---|
| Fresh clone on Linux | Done, using a copy of the files git would include and empty npm and uv caches. `npm run dev` was the only command. |
| Second start with the network off | Done. The app and all three fonts loaded. |
| Data after refresh and restart, `npm run seed` | Done. |
| `npm test` while the app is running | Done. The app's data was unchanged. |
| Every section and action, console clean | Done in Chrome and Edge. |
| Edge and Chrome, desktop and narrow widths | Done. Chrome on Linux and Edge on Windows, both headless. |
| Keyboard access | Done. |
| Touch drag on the board | Emulated touch only, in Chrome and Edge. Not tried on a touch screen. |
| Windows: `npm run dev`, `npm test`, `npm run seed` | Done on native Windows, with other port numbers (see below). One time zone test is skipped on Windows. Stopping with Ctrl+C was not tried. |
| Mac: `npm run dev`, `npm test`, `npm run seed` | Not done. No Mac was available. |

On this machine Windows refused ports 3000, 8000, 3100, and 8100 although no process was listening on them. This may come from WSL's mirrored networking, but that is not confirmed. The ports were changed in a temporary copy only.

## Review of the MVP

The commits `9848ad8`, `1b43419`, and `b4291f8` were reviewed against `docs/REVIEW.md`. All seven findings are fixed, each with a test.

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | Important | A failed save can close the form and lose what was typed. | Fixed. A form or list stays on screen when reloading fails, with the error above it. |
| 2 | Important | Dates are shown in US format, not the browser's. | Fixed. Dates, money and counts follow the browser's locale, and amounts are typed the same way. Money stays in US dollars. The revenue chart leaves out values that would overlap. |
| 3 | Important | Reads are answered for any `Host` name, which allows DNS rebinding. | Fixed. The backend and the Next.js proxy only answer for `localhost` and `127.0.0.1`, as `docs/spec.md` 3.1 now says. |
| 4 | Nit | Clearing a closed deal's close date reports success but keeps the old date. | Fixed. The form asks for the date. |
| 5 | Nit | An amount typed with a decimal comma is read as 100 times larger. | Fixed. Amounts and employee counts are read in the browser's locale, and a group separator is only accepted where the format puts one. |
| 6 | Nit | An activity with an extreme date returns 500 instead of 400. | Fixed. |
| 7 | Nit | The test that every change is under `/api` collects no routes. | Fixed. |

Dates, a save with the server unreachable, and a foreign `Host` name were also checked in Chrome on Linux. Money and counts were checked there in `en-US`, `en-GB`, `de-DE` and `fr-CH` at four widths. The changes have not been run on Windows.

## Next

- Run `npm run dev`, `npm test`, and `npm run seed` on a Mac.
- Try dragging a card on a touch screen.

## Plans for future improvement

Not started. These come from `docs/intent.md`, `docs/plan.md`, and using the app with its sample data on 1 January 2027. Where a plan changes what the app does, update the intent and spec before building it.

| # | Improvement | Business value | Size | Changes the tables |
|---|---|---|---|---|
| 1 | Show deals that need attention | Fewer sales lost by forgetting them | Small | No |
| 2 | Backups, safe upgrades, and spreadsheet import | A business can move in and not lose its records | Large | Adds a way to change them |
| 3 | Forecast the months ahead | Shows early that a month will fall short | Medium | Yes |
| 4 | Record why deals are lost, and who became a customer | Shows what to change to win more | Medium | Yes |
| 5 | Less typing when capturing a lead | Records get entered during the call | Medium | No |

Sizes compare the plans with each other. Plans 1 and 5 can be built at any time. Build plan 2 before 3 and 4, because today a table change can only be applied by resetting the data.

### 1. Show deals that need attention

**Seen:** 7 of the 13 open deals, worth $143,500 of $301,000, have no follow-up waiting. Fleet route planning ($54,000, in Negotiation) has no note, call, or email since 14 December. Print shop job tracking ($11,600) has none at all. Nothing points these out. The dashboard does not mention the two late deals, worth $40,000. Marking a follow-up done does not ask what happens next.

**Build:**
- A "Needs attention" list on the dashboard, largest forecast value first: open deals that are late, have no follow-up waiting, or have nothing logged for 14 days. Each row says why.
- The same reasons on board cards and in the Deals table.
- After Mark done, if the open deal has no other follow-up, offer to add the next one. It can be skipped.

**Done when:** every open deal has a next step or is in the list with its reason, and adding a follow-up or activity removes that reason.

### 2. Backups, safe upgrades, and spreadsheet import

**Seen:** the intent says the business works from spreadsheets today, but every record has to be typed in by hand. The only copy of the data is `data/accountable.db`, nothing backs it up, and `npm run seed` replaces it.

**Build:**
- Database migrations (Alembic works with the SQLAlchemy tables), so an upgrade keeps the data.
- A dated backup when the app starts and before a reset, keeping the most recent ones, with written steps to restore one.
- Export of organizations, contacts, deals, and activities to CSV.
- CSV import of organizations, contacts, and deals, with a preview that lists the rows it will reject and why.
- A way to start with an empty database instead of the sample data.

**Done when:** a table change keeps existing records, a backup can be restored, and importing the same file twice creates no duplicates. A failed import changes nothing.

The MVP leaves out import and export, so this extends the intent.

### 3. Forecast the months ahead

**Seen:** both monthly charts look back. Expected revenue is a single total, so finding what is likely to close this month means adding up deals by hand.

**Build:**
- A chart of expected revenue by expected close month for the next six months, with late deals and later months shown separately.
- A monthly revenue target in Settings.
- This month's won revenue and expected revenue against the target.

**Done when:** the amounts in the chart add up to the headline expected revenue, and moving or closing a deal updates the comparison.

### 4. Record why deals are lost, and who became a customer

**Seen:** closing a deal as Lost asks only for the date, so the 8 lost deals, worth $126,300, carry no reason. Winning a deal leaves a contact marked Lead. In the sample data, 14 of the 21 won deals have a main contact who is not marked Customer.

**Build:**
- A reason when closing as Lost, from a fixed list (price, competitor, no budget, timing, no decision, other), with an optional note.
- Lost deals by reason on the dashboard, by number and value.
- On the Won dialog, "Mark the main contact as a customer", ticked to start with.

**Done when:** every newly lost deal has a reason, reopening clears it, and winning with the box ticked makes the contact a customer.

### 5. Less typing when capturing a lead

**Seen:** organization pages have no Add contact or Add deal, and contact pages have no Add deal. The contact form can only choose an existing organization, so a caller from a new company means leaving the form. Email and phone are plain text. The Deals table mixes 13 open deals with 29 closed ones and has no stage filter. Each section has its own search.

**Build:**
- Add contact and Add deal on record pages, with the organization and contact filled in.
- Add a new organization from inside the contact form.
- Email and phone as links that open the computer's mail and phone apps.
- A filter on the Deals table for open, closed, or a single stage.
- One search box in the header for organizations, contacts, and deals.

**Done when:** a new company, its contact, and a deal can be saved without going through the navigation menu, and any record can be found from any page.