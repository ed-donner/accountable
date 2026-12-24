# Accountable MVP implementation plan

Build the local CRM for internal sales staff and managers. The main workflow starts at a customer organization, where a salesperson can see its contacts, deals, and next follow-up, then open a deal to review or update it. Use Follow-up Desk as the visual reference for the Dashboard and Pipeline. [Intent](intent.md) · [Specification](spec.md) · [Technology stack](TECH_STACK.md) · [Selected mockup](mockups/follow-up-desk.html)

## Files that change

| Planned path | Work |
| --- | --- |
| `package.json`, `package-lock.json`, `scripts/` | Create the npm workspace and portable launchers for `npm run dev`, `npm run seed`, and `npm test`. Manage the frontend and API processes and propagate command failures. |
| `pyproject.toml`, `uv.lock`, `backend/app.py`, `backend/db.py`, `backend/seed.py` | Configure Python 3.12 with uv. Keep FastAPI startup and router registration in `app.py`, SQLAlchemy Core table definitions and database setup in `db.py`, and sample data and reset in `seed.py`. |
| `backend/organizations.py`, `backend/contacts.py`, `backend/deals.py`, `backend/activities.py`, `backend/dashboard.py` | Keep each feature's routes, request and response models, and SQLAlchemy Core queries together. Deals owns deal writes, including pipeline moves and their generated history. Activities reads timelines and handles manual activities and follow-ups. Dashboard assembles the summary. |
| `backend/deal_rules.py` | Keep the shared stage defaults, close-date and probability transitions, and open-deal value calculations in functions that work with plain values. Deals and Dashboard use these rules. |
| `frontend/package.json`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig*.json` | Configure React, TypeScript, Vite, Vitest, and the local `/api` proxy. |
| `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/api.ts`, `frontend/src/features/`, `frontend/src/components/` | Keep the entry point and navigation shell at the root, with one JSON request client. Group screen code and feature-specific API calls by Dashboard, Organizations, Contacts, Deals, and Pipeline. Keep timeline and activity forms shared by Contacts and Deals under `features/activities/`. Put common table controls and confirmation dialogs in `components/`. |
| `frontend/src/assets/fonts/`, `frontend/src/styles/` | Bundle the brand fonts and licenses used by the app. Apply the spec's colors, typography, focus states, cards, and layouts. |
| `backend/tests/`, `frontend/src/` unit test files, `playwright.config.ts`, `e2e/` | Add pytest and Vitest coverage and Playwright Test scenarios that launch the app in installed desktop Google Chrome with a separate database. |
| `docs/STATUS.md` | Record progress and document prerequisites, one-time setup, offline startup, tests, and the effect of resetting the sample data. |

Use a single Python package and keep the feature modules flat while each has a clear responsibility. Feature code uses SQLAlchemy Core directly. Each write operation owns its transaction, including writes that affect several tables. Keep UI state with the screen that owns it and share frontend code when two screens need the same behavior. Add a module when it gives a distinct responsibility a clear home.

## Order of work

### Phase 1 · Local startup and persistence

Set up the npm workspace, uv environment, and loopback services with a relative `/api` proxy. Keep dependency installation in first-time setup so normal startup uses local tools and dependencies. Add the SQLite schema for organizations, contacts, deals, and activities, with foreign keys enabled, separate expected and actual close dates, and per-stage deal positions. Add a database path override for tests. Seed a new database once with relative dates, several industries, every contact status and deal stage, historical wins and losses, and upcoming and overdue deals and follow-ups. Reset the dataset in one transaction when the explicit seed command runs. Verify that ordinary startup preserves a database that the user has emptied.

### Phase 2 · Customer records and navigation

Build the app shell and the Organizations, Contacts, and Deals list and detail routes. Implement JSON CRUD and reusable tables with case-insensitive search of visible text, heading sort, row actions, and the Contacts status filter. Implement the shared stage, probability, and close-date rules when deal creation and editing first become available. Link related records and preselect the parent organization when adding from its linked tables. Implement field validation, deletion previews and confirmations, and actionable relationship conflicts. Block organization deletion while it has linked contacts or deals. Clear deal main-contact links when deleting a contact, retain those deals and their histories, and delete the contact's activities. Deleting a deal removes its activities and stage history. Reject contact reassignments that would invalidate deal links until the user resolves those links. Preserve form values on save errors and offer a retry for failed loads.

### Phase 3 · Activities and follow-ups

Add Note, Call, and Email forms to contact and deal details. Show editable manual activities newest first by occurrence time, with their optional follow-up date and completion state. Save calendar dates separately from timezone-aware activity timestamps. Build the operations for listing, editing, deleting, and completing follow-ups and show the customer's earliest incomplete follow-up on the organization detail. Use an injectable clock for date-dependent rules. Refresh date-based labels at local midnight and on return to the app.

### Phase 4 · Pipeline and deal transitions

Use the same backend transition rules for deal creation, form edits, and board moves. Apply the destination's default probability on a stage change, retain manual open probabilities on same-stage edits, and enforce fixed closed probabilities. Default an actual close date when closing, preserve it between Won and Lost, and clear it on reopening while retaining the expected date. Append deals created in a column or moved by form edit. Allow pointer and keyboard drops before, between, and after cards, including in an empty column. Persist the new order, stage, dates, probability, and any generated history together. Show the proposed board position and totals immediately, block further moves while the save is pending, then reconcile with the response or restore the saved board and offer a retry. Add overdue labels to the Deals list and board.

### Phase 5 · Dashboard and release verification

Build the dashboard from persisted deals and activities, sharing the calculation rules with the board. Sum the value of open deals for the open total, and sum each open deal's value times its probability for expected revenue. Show both figures at the top, then the monthly Won line chart, open-stage value bar chart, and pipeline overview with deal counts. The line chart groups Won value and count by actual close month, includes the current month and previous five, and extends back to any earlier win. Show all incomplete dated follow-ups by due date in Overdue and Upcoming groups, and the ten latest activities and stage changes by occurrence time. Link items to their records and wire up Mark done. Apply the Follow-up Desk layout and bundled brand assets. Finish the root test command and setup instructions, then run the automated suites, offline startup check, and desktop Chrome walkthrough.

## Risks

| Risk | How the build addresses it |
| --- | --- |
| A pipeline save can leave position, stage, or totals out of sync. | Update both affected columns and append cross-stage history in one transaction. A reorder leaves deal fields and timeline intact. Use the same rules for form changes, and test that a failed save rolls back in SQLite and restores the board. |
| A reassignment or deletion can leave invalid links or erase unrelated history. | Validate links again on the server when saving. Perform each linked deletion atomically and verify both the removed records and the records that must survive. |
| Midnight and month boundaries can put a deal or follow-up in the wrong group. | Use the local calendar for date inputs, overdue state, and close defaults. Group Won deals by stored actual close date and test local midnight, month rollover, and date corrections. |
| Rounding or stale data can make dashboard and board figures disagree. | Store USD in integer cents and probability with up to two decimal places. Sum at full precision and round for display. Reuse the aggregation rules and refresh affected views after mutations. |
| A test run or ordinary restart can replace user data. | Keep the app's database separate from test databases. Record initial seeding even if every record is later deleted, and document the reset command beside its effect. |
| Offline startup or keyboard drag behavior may differ across environments. | Use portable npm launchers and local fonts and assets. Verify offline operation after setup on macOS, Linux, and Windows. Exercise pointer and keyboard moves in Chrome and inspect focus, labels, chart values, and contained board scrolling on a laptop viewport. |

## Proof

Run the tests for each phase as it lands. From the repo root, `npm test` runs pytest, Vitest, and Playwright Test and fails if any suite fails. Browser tests start their own services and use installed Google Chrome with an isolated test database.

### Unit tests

- **pytest, integrity and persistence.** Cover required fields, status and stage validation, date and numeric bounds, same-organization main contact checks on both forms of reassignment, blocked organization deletion, contact link clearing, and the exact deletion effects for deals and activities. Use temporary SQLite databases to verify transaction rollback, first-launch seeding, ordinary restart of edited and emptied data, and explicit reset.
- **pytest, stage transitions and ordering.** Verify defaults for all six stages, open manual overrides, the full close/reopen lifecycle, corrected actual dates, stable insertion at the start, middle, and end of each affected column, an empty destination, and history only on cross-stage changes. Exercise both the board move and deal edit operations.
- **pytest, dates and aggregation.** Verify past, today, future, and missing dates, local midnight and month boundaries, follow-up ordering and completion semantics when changing or removing a due date, and recent activity ordering and its ten-entry limit. Check empty stages and months, the minimum six-month chart range and older wins, aggregate rounding, and changes caused by reopening or correcting a Won deal. With a default Proposal deal worth $10,000.00 USD, assert $5,000.00 USD in expected revenue and $10,000.00 USD in that stage, then assert its removal from open figures and addition to the actual-close month as one win when closed Won. Assert that Lost contributes to neither open nor Won figures.
- **Vitest, controls and saved state.** Cover scoped search including related names, sort in both directions, contact status filters, empty results, dependent contact options, and field errors that preserve entries. Verify close-date and overdue labels, recalculation on local date rollover and return, and the pending move, successful reconciliation, failed move restoration, and retry states.

### End-to-end tests

- **Startup and persistence.** Start on the seeded dashboard, visit all five sections in Chrome, and verify sample data, local fonts, and a clean browser console. Make a change, refresh, restart against the same test database, and verify the change persists. Exercise explicit reset against the test database and confirm the sample set returns.
- **Customer records.** Add, search, sort, edit, and delete each record type. Filter all contact statuses. Navigate from an organization to its linked contacts and deals and verify its next follow-up. Check preselected organizations, relationship conflict messages, blocked organization deletion, confirmation copy, and surviving records and histories after deletion.
- **Pipeline workflow.** Add a deal to a column and verify its defaults and overdue labels. Drag within and across columns, including to an empty column, and use the keyboard to move a card. Verify order after refresh, updated board and column totals, reflected stage and dates in Deals, and stage-change entries in the timeline and dashboard. Simulate a failed save and verify recovery. Move a Proposal deal to Won, check the dashboard figures, then correct its actual close date and reopen it to verify the figures and dates again.
- **Activities and follow-ups.** On both a contact and a deal, log and edit activities, confirm timeline order, then delete a manual activity with a follow-up. Check dashboard grouping for yesterday, today, and future dates. Mark a follow-up done on the dashboard and confirm it disappears from active lists while the source timeline retains it as completed.

After the suites pass, follow the setup instructions, disconnect from the internet, and run `npm run dev`. In desktop Chrome find a customer, review its open deals, move one to Won, log an activity, and complete its follow-up. Inspect all five sections for console errors, compare Dashboard and Pipeline with Follow-up Desk, and check visible keyboard focus and legible chart values and USD labels.
