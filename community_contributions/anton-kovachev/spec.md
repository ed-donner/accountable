# Accountable MVP specification

## Concerns

1. **Phones cannot connect.** The app is reachable only from the computer it runs on, so "mobile" means narrow screen widths.
2. **Past revenue can change.** Reopening or cancelling a Won deal removes its revenue from the month in which it was won.
3. **First run needs the internet.** Dependencies have to be downloaded once. After that the app runs offline.
4. **Edge is checked by hand.** The automated browser tests use Chrome only.
5. **"From previous" in the funnel is an addition, and is not a win rate.** Deals still open at a stage lower the figure for the next one until they move on.

## 1. Scope

Accountable is a local, single-user sales CRM for one salesperson. The MVP runs on the salesperson's computer, uses a local SQLite database, and works without an internet connection after installation. It covers organizations, contacts, deals, activities, follow-ups, a dashboard, and a fixed-stage pipeline.

The MVP does not include sign-in, multiple users, remote access, dark mode, integrations, AI features, non-USD currencies, custom fields, tags, import, export, reports beyond the dashboard, configurable pipeline stages, or permanent deletion.

## 2. Users and primary workflow

The only MVP user is a salesperson working alone. The main workflow is:

1. Open the dashboard and review pipeline value, expected revenue, won revenue, recent activity, and follow-ups.
2. Find or create an organization and its contacts.
3. Create a deal for an organization and main contact.
4. Move the deal through the fixed pipeline as work progresses.
5. Record notes, calls, and emails with optional follow-up dates.
6. Mark follow-ups done, or act on overdue follow-ups.
7. Close a deal as Won or Lost, record actual value for Won deals, and reopen a recently closed deal if necessary.
8. Retire organizations and contacts, and cancel deals, that should no longer appear in normal work, while retaining their history.

`docs/intent.md` says what to build, `docs/TECH_STACK.md` says which technology to use, and this document says how the MVP behaves.

## 3. Technical design

### 3.1 Runtime structure

- **Frontend:** Next.js (App Router) with React and TypeScript in `frontend/`.
- **Backend:** Python 3.12 and FastAPI in `backend/`, managed with uv. `pyproject.toml` and `uv.lock` are at the repo root.
- **Database:** SQLite accessed through SQLAlchemy Core. Application queries must not use raw SQL.
- **Communication:** JSON over a local HTTP API. The browser calls `/api/...` on the Next.js server, which rewrites the request to FastAPI at `http://127.0.0.1:8000`.
- **Commands:**
  - `npm run dev` installs any missing dependencies, then starts the backend and frontend together. It is the one command a user needs, and it must work offline after the first run.
  - `npm test` runs frontend, backend, and browser tests.
  - `npm run seed` asks for confirmation, then resets the local database to sample data. `npm run seed -- --yes` skips the question.

Node.js and uv must be installed first. `docs/STATUS.md` lists these and the run command.

The frontend must not read or write the SQLite file directly. The backend owns persistence, validation, lifecycle rules, and calculated dashboard data.

Next.js serves the user interface only. It does not use Route Handlers, Server Actions, or server-side data fetching. Data is loaded in the browser from the FastAPI backend, so pages do not show cached figures.

The app is opened at `http://localhost:3000`. Both servers listen on `127.0.0.1` only. The Next.js commands pass `-H 127.0.0.1`, because the default is every network interface. Next.js telemetry is turned off.

The backend rejects any change whose `Origin` header is missing or is not the app's own (`http://localhost:3000` or `http://127.0.0.1:3000`, plus the test address during tests), so other websites open in the browser cannot alter the data.

The backend and the Next.js proxy also refuse any request whose `Host` header is not `localhost` or `127.0.0.1`, so a website that points its own name at this computer cannot read the data.

### 3.2 Persistence

The database is `data/accountable.db`. On first startup, create the schema and seed realistic sample data. Every change is saved before the API returns success.

The reset command clears the data, recreates the sample data, and restores the default settings. There is no reset in the app or the API.

### 3.3 Dates and money

- Event times are stored in UTC. Date-only values are stored as ISO calendar dates.
- "Today" and month boundaries follow the local time of the computer running the app.
- Dates, money, and counts are displayed in the browser's local format, and typed amounts and counts are read the same way. A separator is only accepted where that format puts it, so `12,50` is refused in US English and means 12.50 in German. Numbers use the digits 0 to 9.
- Money is stored and sent as whole US cents.
- A deal's expected revenue is `forecast value x probability / 100`, rounded half up to a whole cent. Totals add up the rounded values, so column totals always match the board total.

### 3.4 Common record fields

Organizations, contacts, deals, and activities have `id`, `created_at`, and `updated_at`. Organizations and contacts also have a nullable `retired_at`, and deals a nullable `cancelled_at`. Activities cannot be retired or deleted.

Retired records and cancelled deals remain in SQLite. Normal lists exclude them unless `include_retired=true` is supplied, or `include_cancelled=true` for deals. They are excluded from the pipeline and dashboard.

## 4. Data model

### 4.1 Organization

Fields:

- `name` required
- `address` optional
- `business_type` optional
- `website` optional
- `industry` optional
- `notes` optional
- `average_revenue_5y_cents` optional
- `average_employee_count_5y` optional

An organization has many contacts, deals, and activities. Section 7.1 covers retirement.

### 4.2 Contact

Fields:

- `first_name` required
- `last_name` required
- `email` required, a valid address, and unique across all contacts, including retired ones, ignoring capital letters
- `phone` optional
- `occupation` optional
- `organization_id` required, set when the contact is created and never changed
- `status`: `lead`, `qualified`, or `customer`

A contact belongs to one organization. A lead is a contact with the `lead` status.

When a person leaves one organization and joins another, the salesperson retires their contact and creates a new one with their email address at the new organization. Their open deals need another main contact first (section 7.1). Their history stays with the old contact. If they later return, the old contact is restored, as it still holds that email address.

### 4.3 Deal

Fields:

- `sale_name` required
- `organization_id` required
- `main_contact_id` required; a contact of the selected organization, who must be active while the deal is open
- `stage`: `new`, `qualified`, `proposal`, `negotiation`, `won`, or `lost`
- `forecast_value_cents` required, zero or more
- `probability` required, a whole number from 0 to 100
- `expected_close_date` required
- `actual_close_date` set when Won or Lost; defaults to today and cannot be in the future
- `actual_value_cents` required for Won, zero or more; empty otherwise
- `pipeline_position` for card order within a stage

New, Qualified, Proposal, and Negotiation are the open stages. Won and Lost are the closed stages. The fixed order and default probabilities are:

| Stage | Default probability |
|---|---|
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

The defaults are defined in one backend module. A probability set by hand is kept until the stage changes. The probability of a closed deal cannot be edited.

A deal can be created at any stage. Creating one as Won needs an actual value. A deal created as Won or Lost gets a stage history entry but no timeline entry. A closed deal's other details can still be edited, to correct mistakes.

#### Stage history

Each entry has `id`, `deal_id`, `from_stage` (empty when the deal is created), `to_stage`, and `changed_at`. An entry is written when a deal is created and each time its stage changes. The sales funnel is calculated from this history.

### 4.4 Activity

Fields:

- `kind`: `user`, `stage_change`, or `reopened`
- `type`: `note`, `call`, or `email`; required for `user`, empty for other kinds
- `salesperson_name` required; filled in from settings and editable on `user` activities
- `organization_id`, `contact_id`, `deal_id`: exactly one is set
- `description` required
- `occurred_at` required, defaults to now
- `follow_up_date`, optional, on or after the date the activity happened
- `follow_up_done` boolean, defaults to false

A new `user` activity needs an active organization, an active contact, or an open deal. The app writes `stage_change` and `reopened` entries itself, always linked to the deal. They cannot be edited.

A `user` activity can be edited while its linked record is active and, for a deal, open. This is worked out from the current state, so restoring a record or reopening a deal makes its activities editable again.

A follow-up can be marked done at any time, including on a locked activity.

#### Timelines

- A deal shows its own activities.
- A contact shows their own activities and those of deals where they are the main contact.
- An organization shows its own activities and those of its contacts and deals.

Each activity appears once, newest first, and names the record it is linked to.

### 4.5 Settings

Store local application settings:

- `salesperson_name`, required; the sample data provides a name
- `closed_deal_retention_days`, default `30`
- `deal_reopening_days`, default `30`

Both periods are positive whole numbers. Settings affect visibility and allowed actions without deleting records. Reset restores the defaults.

## 5. Backend API

All endpoints return JSON and use standard HTTP status codes. Validation errors return `400` with field-level details. Missing records return `404`. Invalid lifecycle operations return `409` with a clear explanation.

### 5.1 Organizations

- `GET /api/organizations?search=&include_retired=`
- `POST /api/organizations`
- `GET /api/organizations/{id}`
- `PATCH /api/organizations/{id}`
- `POST /api/organizations/{id}/retire`
- `POST /api/organizations/{id}/restore`

The detail response includes the linked contacts and deals. `include_retired=true` adds retired contacts, and `include_cancelled=true` adds cancelled deals. Lists are sorted in the browser.

`search` matches part of a name or other field, ignoring capital letters:

- Organizations: name, industry, and business type.
- Contacts: first and last name, email, and organization name.
- Deals: sale name, organization name, and main contact name.

### 5.2 Contacts

- `GET /api/contacts?search=&status=&include_retired=`
- `POST /api/contacts`
- `GET /api/contacts/{id}`
- `PATCH /api/contacts/{id}`
- `POST /api/contacts/{id}/retire`
- `POST /api/contacts/{id}/restore`

### 5.3 Deals and pipeline

- `GET /api/deals?search=&stage=&include_cancelled=`
- `POST /api/deals`
- `GET /api/deals/{id}`
- `PATCH /api/deals/{id}`
- `POST /api/deals/{id}/cancel`
- `POST /api/deals/{id}/restore`
- `POST /api/deals/{id}/move`
- `POST /api/deals/{id}/reopen`
- `GET /api/pipeline`

`PATCH` cannot change `stage`. Stages change only through `/move` and `/reopen`.

`POST /move` accepts:

- `stage`: the target stage.
- `before_deal_id`: where the card goes. Left out means the top of the column, `null` means the bottom, and a deal ID means above that card.
- `actual_value_cents`: required when moving a deal into Won.
- `actual_close_date`: optional when moving to Won or Lost.

A move can reorder a card within its column, move it between open stages, or close it. A reorder changes only the position. It keeps the probability and writes no history or timeline entry. Moving a closed deal to another column returns `409`.

`POST /reopen` accepts an open stage, a new expected close date (today or later), and an optional `before_deal_id`, which works as it does for `/move`.

`POST /restore` for a deal accepts `main_contact_id`, used when the deal is open and its main contact is retired. It is then required and must be an active contact of the deal's organization. Without it the request returns `409` and the deal stays cancelled. The new contact and the restore are saved in one transaction. Sending it in any other case returns `400`.

Each stage change, its history entry, its timeline entry, and the new positions are saved in one transaction.

The pipeline response includes ordered cards, column totals, and open-board totals. Every column shows the forecast value and expected revenue of its visible cards. The Won column also shows actual value. Board totals count open deals only.

### 5.4 Activities

- `GET /api/activities?record_type=&record_id=`
- `POST /api/activities`
- `PATCH /api/activities/{id}`
- `POST /api/activities/{id}/complete-follow-up`

The list endpoint returns the timeline described in section 4.4, newest first.

### 5.5 Dashboard and settings

- `GET /api/dashboard`
- `GET /api/settings`
- `PATCH /api/settings`

The dashboard endpoint returns everything the landing page needs in one response, so the figures agree with each other.

## 6. Frontend design

The chosen design is shown in `docs/mockups/final-dashboard.html` and `docs/mockups/final-pipeline.html`, each with a screenshot beside it. It combines the Ledger dashboard, the Today pipeline board, and an improved version of the Stages sales funnel. The mockups show the look and layout. Their data is made up, and where they differ from this document, this document applies.

### 6.1 Shared layout

Use a responsive application shell with navigation for Dashboard, Organizations, Contacts, Deals, Pipeline, and Settings. The navigation runs across the top of the page, with the Accountable name on the left, and the salesperson's name and today's date on the right. The current page is marked with a Midnight pill. On small screens, navigation may wrap or collapse into a menu, but every feature remains reachable.

The shell is the root layout. The pages are:

| Route | Page |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/[id]` | Organization list and detail |
| `/contacts`, `/contacts/[id]` | Contact list and detail |
| `/deals`, `/deals/[id]` | Deal list and detail |
| `/pipeline` | Pipeline board |
| `/settings` | Settings |

Components that load data or respond to the user, including tables, charts, and the board, are client components.

Below 768px wide:

- Tables become a list of cards with the same actions, a search box, and a sort menu.
- The board scrolls sideways, one column at a time.
- Dashboard panels stack in this order: headline figures, follow-ups, funnel, charts, recent activity.

Use the Accountable brand:

- Light background: `#F0F4F5`
- White rounded panels and cards
- Midnight ink: `#073B4C`
- Sea Green: `#06D6A0`
- Marigold: `#FFC145`
- Coral: `#F78C6B`
- Cerulean: `#118AB2`
- Raspberry: `#EF476F`

Use Instrument Sans for headings and body text, Instrument Serif only for a restrained accent, and JetBrains Mono for money, counts, dates, and identifiers where useful. The font files are bundled with the app and loaded with `next/font/local`. Do not use `next/font/google`, which downloads them. Panels have rounded corners and no decorative one-edge borders. Avoid excessive gradients. Labels and actions use plain business English.

Money is always displayed with a US dollar sign, placed and written as the browser's locale does for US dollars, such as `US$12,500` in British English. Use accessible contrast and visible focus states. Charts must have text labels or summaries so the information is not available only through color.

#### Text contrast

Sea Green, Marigold, and Coral fills take Midnight text. White on Cerulean or Raspberry is only for large text (24px, or 19px bold). Small text uses these darker shades, which pass 4.5:1 with white or as text on white and the page background:

| Colour | Darker shade |
|---|---|
| Sea Green | `#047857` |
| Marigold | `#8A5A00` |
| Coral | `#A8431F` |
| Cerulean | `#0D6E8D` |
| Raspberry | `#C42A50` |

#### Stage colours

New is Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, and Won Raspberry. Lost is a muted Midnight tint, `#5F7A86`. Every stage is also named in text.

### 6.2 Dashboard

From top to bottom, the dashboard shows:

1. **Headline figures:** open pipeline forecast value, expected revenue, revenue won this month, and deals won this month. Figures are large, in JetBrains Mono, side by side in one panel.
2. **Sales funnel and follow-ups**, side by side, with the funnel the wider of the two.
3. **Monthly charts** for the last 12 months, including this one: a line chart of won revenue (actual value) and a bar chart of the number of deals won. Points and bars are labelled with their values. On narrow screens, every other month may be labelled on the line chart and the month axes.
4. **Recent activity:** the latest 10 entries, including stage changes and reopenings, as a table of date, type, record, and description.

The funnel is the pipeline visual. It has a step for New, Qualified, Proposal, Negotiation, and Won. Each step shows the number and forecast value of deals that reached it, across all deals that are not cancelled:

- A deal reaches the highest open stage in its history, and all the stages before it. A deal with no open stage in its history counts in New.
- Only deals that are Won now count in the Won step, and they count in every step before it.
- The number and forecast value of Lost deals are shown with the funnel.

It is drawn as a funnel shape, one band per step in the stage colour:

- Each band's width is in proportion to its number of deals. A very small step keeps a minimum width so that it can still be seen.
- The bands share the height of the panel, with a thin gap between them.
- Beside the shape, aligned in columns with headings, are the stage name, the number of deals, the forecast value, and "From previous".
- "From previous" is the step's number of deals as a whole percentage of the step before, rounded half up. It is empty for New, and when the step before has no deals. The dashboard response includes it.
- No text sits inside the bands.
- On narrow screens, the forecast value moves under the number of deals, and the shape stays.

The follow-up list shows every follow-up not yet done, grouped as Overdue, Today, and Upcoming, soonest first. Each can be marked done there. Recent activity and follow-ups leave out entries linked directly to a retired organization or contact, or a cancelled deal, until it is restored.

The page updates after changes that affect its figures. Loading, empty, and API error states are explicit.

### 6.3 Tables

Organizations, contacts, and deals each have:

- Search input.
- Sortable headings.
- Add action.
- Edit action.
- Retire action with confirmation. On deals it is called Cancel deal.
- Include-retired switch where appropriate. On deals it is called Include cancelled.
- Empty and error states.

The Contacts table also has a status filter. The contact edit form shows the organization but does not change it. The Deals table marks late deals and offers Move to or Reopen on each row. The deal edit form does not change the stage.

Retire and cancel confirmations explain linked-record effects before the user confirms. In the deal confirmation the buttons are Cancel deal and Keep deal, so that "Cancel" never means two things. Restore is available when retired records or cancelled deals are included.

If an open deal's main contact is retired, restoring it first asks for a new one from the organization's active contacts, with the buttons Restore deal and Keep cancelled. If the organization has no active contact, the dialog says to add one first and links to the Contacts page.

### 6.4 Detail pages

Organization, contact, and deal pages show the record's fields, linked records, and a newest-first timeline. Active records and open deals show an Add activity action. Locked activities remain readable and are marked as read-only. A locked activity with an open follow-up still offers Mark done.

Deal details show forecast value, probability, expected or actual close date, actual Won value when present, stage history, and whether the deal is late or can be reopened. Open deals offer Move to, and closed deals offer Reopen while the period lasts.

The Settings page edits the salesperson name and the two periods.

### 6.5 Pipeline board

Render one column for each fixed stage. Above the board, one sentence gives the number of open deals, their forecast value, and their expected revenue, next to an Add deal action.

Each column is a white panel headed by the stage name, a bar in the stage colour, and its totals. It ends with an Add deal action.

Each card shows sale name, organization, forecast value, probability, and close date, and a Won card also shows its actual value. A bar under the forecast value, in the stage colour, compares it with the largest forecast value on the board. The bar is decoration only, as the value is written above it. Late deals have a Raspberry marker and the word "Late".

Support:

- Dragging between open columns changes stage and probability.
- Dropping within a column keeps the exact card position.
- Adding a deal from a column starts it in that stage.
- Dropping a card on Won opens a dialog for actual value (filled in with the forecast value) and close date (filled in with today). Cancel puts the card back.
- Dropping a card on Lost asks for confirmation and a close date.
- Dropping a closed card on an open column opens the reopen dialog for that stage, and the reopened card stays where it was dropped. Outside the reopening period, or on the other closed column, the card goes back with a short explanation.

New and restored deals, deals reopened without dragging, and deals moved with Move to go to the top of the column.

Use a mature drag-and-drop library with keyboard and touch support. Every card also has a Move to menu, so nothing depends on dragging.

### 6.6 Forms and feedback

Forms validate required fields before submission and display API validation beside the relevant field. Successful mutations show a concise confirmation and refresh affected data. Failed mutations keep the user's input and show an actionable error. Destructive or lifecycle actions use confirmation dialogs.

## 7. Lifecycle rules

### 7.1 Retirement and cancellation

Organizations and contacts are retired. Deals are cancelled, and the screens call them Cancelled. Neither is deletion. The API records `retired_at` or `cancelled_at`, and restoring clears it. Retiring or cancelling a record never changes the records linked to it.

Cancelled is not a pipeline stage. A cancelled deal keeps its stage and returns to it when restored. Lost is a sale that did not happen and still counts in the figures. Cancelled is a deal that no longer counts at all.

| Record | When it cannot be retired | What the confirmation says |
|---|---|---|
| Organization | It has an open deal | Its contacts and closed deals stay. No new contacts or deals can be added to it. |
| Contact | They are the main contact of an open deal | Their closed deals stay and still show their name. |
| Deal | Never | It leaves the board, totals, and dashboard, including won revenue if it was Won. |

All three confirmations also say that the record's activities are locked and its follow-ups are hidden from the dashboard. A blocked retirement returns `409` and lists the open deals in the way. A cancelled deal does not block retirement.

A retired organization or contact, or a cancelled deal, is read-only until restored. It cannot be chosen in forms or receive new activities. Restoring an open deal, or reopening a closed one, needs an active organization and main contact. If the main contact of a cancelled open deal has been retired, the salesperson chooses a new one as part of restoring it (section 5.3). If the main contact of a closed deal has been retired, the salesperson edits the deal to choose another before reopening it.

### 7.2 Closed deals

Closing a deal sets the actual close date, adds a timeline entry, and locks its activities.

A closed card stays on the board while today is no later than the actual close date plus the retention period. After that it leaves the board only. It is still listed on the Deals page, on its linked records, and in the dashboard figures.

### 7.3 Reopening

A closed deal can be reopened while today is no later than the actual close date plus the reopening period. This does not depend on whether its card is still on the board.

The user chooses an open stage and a new expected close date. Reopening clears the actual close date and actual value, applies the stage's default probability, and adds an entry such as "Reopened from Won to Proposal".

### 7.4 Late deals and follow-ups

A deal is late when it is open and its expected close date is before today. A follow-up is overdue when its date is before today and it is not done.

## 8. Sample data

Seed data must include:

- Organizations from several industries.
- Contacts in lead, qualified, and customer statuses.
- Deals in every stage.
- Won and Lost deals from prior months.
- Future deals and late open deals.
- Activities with upcoming and overdue follow-ups.
- Enough linked records for every detail page and timeline to look complete.
- Stage history for every deal, so the funnel is correct.
- A salesperson name.

Seed dates are set relative to the day of seeding, so late deals, follow-ups, and monthly charts stay meaningful. Otherwise the data is the same every time.

## 9. Testing and quality gates

### 9.1 Backend tests

Use pytest to cover:

- Schema creation and deterministic seeding.
- CRUD validation for each record type.
- Search, filtering, include-retired, and include-cancelled behavior.
- Expected revenue, funnel, and dashboard calculations.
- Stage transitions, default probabilities, and stage history.
- Position updates within and between pipeline columns, including reorders that leave probability and timeline unchanged.
- Won/Lost rules, actual value rules, retention, and reopening.
- Rejected changes: stage through `PATCH`, moving a closed deal, blocked retirement, a duplicate email, a change of a contact's organization, restoring a deal without a new main contact when the old one is retired, and a missing or foreign `Origin`.
- Activity editability, timeline roll-up, and marking a locked follow-up done.
- Reset and settings behavior.

### 9.2 Frontend tests

Use Vitest to cover:

- Form validation and API error display.
- Money, date, probability, late-deal, and follow-up formatting.
- Dashboard view-model calculations.
- Pipeline move payloads and rendered totals.
- Retire, cancel, restore, close, and reopen UI states.
- Table sorting.

### 9.3 Browser tests

Use Playwright Test with the installed Google Chrome. Tests use a separate database and start the application themselves, on their own ports. They never reuse a server that is already running.

The frontend is tested as a production build (`next build`, then `next start`), because Next.js allows only one dev server per project. The build is made with the test backend's address, since rewrites are fixed at build time.

Cover an end-to-end salesperson journey:

1. Start with seeded data on the dashboard.
2. Search, add, edit, retire or cancel, include, and restore records.
3. Add an activity and follow-up, then mark the follow-up done.
4. Move a deal across stages and verify probability, order, totals, and timeline.
5. Close a deal as Won with actual value and verify dashboard changes.
6. Reopen a closed deal with a new close date.
7. Verify responsive layouts at desktop and mobile widths.

Before completion, manually inspect every screen in Chrome and Edge, check keyboard access for important actions, and confirm the browser console has no errors.

## 10. MVP acceptance criteria

The numbers match the success criteria in `docs/intent.md`. The MVP is ready when:

1. A non-technical user can start the app with `npm run dev`, open it in a browser, land on the dashboard, and see sample data on every screen.
2. Organizations, contacts, and deals can each be added, searched, sorted, edited, and retired (deals: cancelled) from their tables. Retiring or cancelling asks first, explains its effect, and deletes nothing. Retired records and cancelled deals can be included with a switch. Changes survive a refresh and a restart, and `npm run seed` brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows its linked records.
4. Dragging a deal changes its stage and probability on the board and in the deals list. Card order survives a refresh, totals change at once, a deal added in a column starts at that stage, and late deals stand out. Closed deals follow the retention and reopening periods, which can be changed in Settings. Reopening needs a new close date and is recorded.
5. Activities and stage changes appear on the right timelines, newest first. Locking rules are enforced, and follow-ups show on the dashboard until marked done.
6. The dashboard's figures and funnel match the data, including a newly won deal and a new follow-up.
7. Retired records and cancelled deals are excluded from normal screens and totals.
8. Every screen follows the brand and works in Chrome and Edge at desktop and mobile widths. The dashboard has a line chart, a bar chart, and a funnel.
9. Automated tests pass, and someone has used every section and action in a real browser, checked each screen by eye, and found no console errors.
