# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. It uses the stack in `docs/TECH_STACK.md` and the look in the brand guidelines (`.claude/skills/brand`). Where this spec and the intent disagree, the intent wins.

## Concerns

Each concern says what I assumed in the rest of this spec. Items marked **Decide** needed your answer before building started. The product owner approved the assumptions for all four (1, 2, 5 and 6).

1. **Fonts need the internet unless we bundle them. Decide.** The brand fonts come from Google Fonts, but the intent says the app must work with no internet connection. I assumed we install them as npm packages (`@fontsource-variable/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource-variable/jetbrains-mono`) so they ship with the app. No request goes to Google.

2. **Six stages, five brand colors. Decide.** The brand names five colors and says to use them in order (Sea Green, Marigold, Coral, Cerulean, Raspberry). The pipeline has six stages. I assumed the mapping in "Stage colors" below, which breaks the order so that Raspberry stays free for late deals, overdue follow-ups and delete buttons. That keeps one meaning per alarm color.

3. **White text on Cerulean and Raspberry is just under the usual contrast limit.** I estimate about 4.0 to 1 on Cerulean and 4.1 to 1 on Raspberry. The common target for small text is 4.5 to 1. I assumed we keep the brand pairing, and use it only for bold labels of 14 px or more. We should measure the final values before we call the look done.

4. **Money must always show its currency, which is heavy in tables and on cards.** I assumed full form (`$48,000 USD`) in tables, detail pages and dialogs, and compact form (`$48K`) on chart axes and pipeline card totals, always with "USD" in the axis title or the column header.

5. **"One command" needs setup first. Decide.** `npm run dev` needs Node.js and uv installed, and a one-time install of the npm and Python packages. I assumed `docs/STATUS.md` lists the two installs once, as it is where the tech stack says to document how to run the app, and that `npm run dev` runs the package installs itself on first start if they're missing. If you want a single command that includes the tool installs, that is a bigger piece of work.

6. **Close date when a deal moves to Won or Lost. Decide.** The intent says "expected or actual close date" but not how it changes. I assumed moving a deal to Won or Lost sets its close date to today, so revenue won lands in the month it was won. Moving it back to an open stage keeps that date, which can make the deal late straight away.

7. **What the funnel means, since we keep no stage history.** "How much value reaches each stage" can be read as a count of deals that passed through each stage. We don't store where a deal has been, only where it is now. I assumed each funnel bar shows the value of open and won deals at that stage or any later stage, and Lost deals are left out. The funnel is therefore a view of the current pipeline, not a conversion history.

8. **Which activities show on a contact's timeline.** The intent says the contact timeline shows everything that has happened with them. I assumed it includes the contact's own activities plus the activities and stage changes of deals where they are the main contact, each labeled with the deal name. Activities are logged against one record only, either a contact or a deal.

9. **Moving people between organizations.** A deal's main contact must belong to the deal's organization. If someone changes a contact's organization while that contact is the main contact on deals, or changes a deal's organization to one that doesn't include its main contact, the rule breaks. The app refuses the change with a 422 and a plain message beside the field: on the contact form, "This person is the main contact on <deals>. Change or clear the main contact there first."; on the deal form, "Choose a contact at this organization."

10. **Stage-change entries are read-only.** The intent asks for automatic entries like "Moved from Proposal to Negotiation" but says activities can be edited and deleted. I assumed automatic entries can't be edited or deleted by hand (only a note, call or email can), because changing them would make the timeline untrue. They are deleted with their deal.

11. **Sample data dates are relative to the day you reset.** To keep late deals, overdue follow-ups and monthly charts looking right on any day, the seed script sets dates as offsets from today. The sample data therefore changes a little between resets, and tests can't rely on fixed dates in it.

12. **Searching and sorting happen in the browser.** The list endpoints return every record and the table filters them. That is fine at the MVP's size (tens of records) and keeps the code simple. It would need server-side paging once the data reaches thousands of rows, which is a later concern.

13. **Six pipeline columns are tight on a laptop.** With the sidebar open, 1280 px is not enough for six comfortable columns. I assumed each column is at least 176 px wide and the board scrolls sideways when it doesn't fit. At 1440 px with the 240 px sidebar, the six columns just fit, and the mockups confirm it. Cards at that width wrap long deal names onto two lines.

14. **The database file must stay out of git.** The SQLite file lives at `data/accountable.db`, and the test database at `data/test.db`. Both need entries in `.gitignore`, which I haven't added yet. The database is chosen by `ACCOUNTABLE_DATABASE_URL` (see "Database and migrations").

## Requirements

Each requirement points to the success criteria in the intent (SC 1 to 8).

### General

| ID | Requirement | SC |
|---|---|---|
| G1 | `npm run dev` starts the backend and frontend together. Opening the address it prints lands on the dashboard. | 1 |
| G2 | The app works with no internet connection. Fonts, icons and chart code are all bundled. | 1 |
| G3 | Every create, edit, delete, move and mark-done change is saved to the database at once and survives a refresh and a restart. | 2 |
| G4 | `npm run seed` replaces all data with the sample data. | 2 |
| G5 | `npm test` runs backend, frontend and end-to-end tests, and fails if any fails. Tests use their own database. | 8 |
| G6 | The backend listens on `127.0.0.1` only. There is no sign-in, so the data must not be reachable from other computers. | 1 |

### Tables (organizations, contacts, deals)

| ID | Requirement | SC |
|---|---|---|
| T1 | Each table has a search box that filters rows as you type, across every visible text column. | 2 |
| T2 | Clicking a column heading sorts by it. Clicking again reverses it. The sorted column shows an arrow. | 2 |
| T3 | Each table has a button to add a record, and each row has edit and delete buttons. Clicking a row's name opens its page. | 2 |
| T4 | Add and edit use the same form in a dialog. Forms show a message next to any invalid field and don't save until it is fixed. | 2 |
| T5 | Delete opens a confirmation that says what will also be deleted or cleared, with counts. Nothing is deleted until the user confirms. | 2 |

### Organizations

| ID | Requirement | SC |
|---|---|---|
| O1 | Fields: name (required), website, industry, notes. | 2 |
| O2 | The organization page shows its details, its contacts and its deals. Each linked record opens its own page. | 3 |
| O3 | Deleting an organization deletes its contacts, its deals and all their activities. The confirmation lists the counts of each. | 2 |

### Contacts

| ID | Requirement | SC |
|---|---|---|
| C1 | Fields: name (required), email, phone, job title, organization (required), status (lead, qualified or customer, required). | 2 |
| C2 | The contacts table can be filtered by status (All, Lead, Qualified, Customer). The filter works together with search. | 3 |
| C3 | The contact page shows details, a link to the organization, the deals they are the main contact on, and a timeline. | 3 |
| C4 | Deleting a contact deletes their activities and clears them as main contact on any deals, which stay. The confirmation says so. | 2 |

### Deals

| ID | Requirement | SC |
|---|---|---|
| D1 | Fields: name (required), organization (required), main contact (chosen from people at that organization, optional), stage (required), value in whole US dollars (0 or more, required), probability of close (0 to 100, required), close date (required). | 2 |
| D2 | When a deal is created, its probability starts at its stage's usual value. The user can overwrite it. | 4 |
| D3 | When a deal's stage changes, by drag or by edit, its probability takes the new stage's usual value. A probability set by hand stays until the stage changes. Usual values: New 5%, Qualified 20%, Proposal 45%, Negotiation 70%, Won 100%, Lost 0%. | 4 |
| D4 | A deal is late when its stage is not Won or Lost and its close date is before today. Late deals show a "Late" label in the table and on the pipeline card. | 4 |
| D5 | The deals table shows stage and probability for each deal. | 4 |
| D6 | The deal page shows details, organization and main contact links, and a timeline. | 3 |
| D7 | Moving a deal to Won or Lost sets its close date to today (see concern 6). | 6 |
| D8 | Deleting a deal deletes its activities. | 2 |

### Pipeline

| ID | Requirement | SC |
|---|---|---|
| P1 | One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Each deal is a card. | 4 |
| P2 | A card can be dragged to another column or to another place in its own column. It can be dropped at any position, and it stays there after a refresh. | 4 |
| P3 | Dragging works with the keyboard as well as the mouse. | 7 |
| P4 | A drop to another column changes the deal's stage and probability (D3) and adds a timeline entry (A5). A drop within the same column only changes order. | 4 |
| P5 | The board header shows total value and expected revenue of open deals (New to Negotiation). Each open column shows its own count, value and expected revenue. Won and Lost columns show count and value. | 4 |
| P6 | All totals update at once when a card moves, before the server replies. If the server rejects the move, the card goes back and an error message shows. | 4 |
| P7 | Each column has an add button. It opens the deal form with the stage fixed to that column. The new deal appears at the top of the column. | 4 |
| P8 | Cards show deal name, organization, value, probability and close date. Late cards show a "Late" label. Clicking a card opens the deal page. | 4 |

### Activities and follow-ups

| ID | Requirement | SC |
|---|---|---|
| A1 | From a contact page or a deal page the user can log an activity: type (note, call or email), description (required), date and time it happened (defaults to now), and an optional follow-up date. | 5 |
| A2 | A follow-up has a done checkbox. Done follow-ups leave the dashboard. | 5 |
| A3 | Notes, calls and emails can be edited and deleted. | 5 |
| A4 | Timelines list entries newest first. Each entry shows type icon, description, when it happened, and follow-up status (due date, overdue or done). | 5 |
| A5 | Each change of stage adds an entry such as "Moved from Proposal to Negotiation" to the deal's timeline. These entries can't be edited or deleted by hand (see concern 10). | 5 |

### Dashboard

| ID | Requirement | SC |
|---|---|---|
| H1 | Four summary figures: open pipeline value, expected revenue, revenue won this month, and overdue follow-ups. | 6 |
| H2 | A line chart of revenue won per month for the last 6 months. | 6, 7 |
| H3 | A bar chart of deals won per month for the last 6 months. | 6, 7 |
| H4 | A funnel of the pipeline by stage (see concern 7), showing value at each stage. | 6, 7 |
| H5 | A list of follow-ups not marked done: overdue first, then those due in the next 14 days. Each can be marked done in place. | 5, 6 |
| H6 | A list of the 10 most recent activities, including stage changes, across all records. | 5, 6 |
| H7 | Every figure is calculated from the stored data by the backend. Marking a deal Won or adding a follow-up changes the figures the next time the dashboard loads. | 6 |

### Sample data

| ID | Requirement | SC |
|---|---|---|
| S1 | The database is filled when it is new, and by `npm run seed`. About 8 organizations in different industries, 20 contacts (6 leads, 7 qualified, 7 customers), 31 deals and 47 activities (27 stage-change entries and 20 logged ones). | 1 |
| S2 | Deals: 4 New, 4 Qualified, 4 Proposal, 3 Negotiation, 12 Won spread over the last 6 months with at least one in every month, 4 Lost spread over the last 6 months. Open deals have close dates over the next 3 months, and 3 of them are late. | 1 |
| S3 | Activities: spread over the last 60 days across contacts and deals. At least 5 follow-ups are due in the next 14 days, at least 3 are overdue, and a few are done. Deals have stage-change entries that fit their current stage. | 1 |
| S4 | Every screen has data. Every chart shows non-zero data in each of the last 6 months. | 1, 7 |

### Look and feel

| ID | Requirement | SC |
|---|---|---|
| L1 | Fonts, colors, surfaces and tone follow the brand guidelines, which take priority over any other design guidance. | 7 |
| L2 | Light mode only. Designed for 1280 px wide and up. Nothing is built for phones. | 7 |
| L3 | Every screen has a loading state, an empty state and an error state. | 7 |

## Design

### Repository layout

```
package.json          npm scripts; "frontend" is a workspace
pyproject.toml        Python dependencies (uv)
uv.lock
shared/               stages.json and expected-revenue-cases.json, read by both the backend and the frontend
backend/
  app/
    main.py           FastAPI app, router setup, startup (migrate, then seed a new database)
    config.py         database URL, port
    clock.py          the one place that says what "today" is
    routers/          HTTP only: organizations, contacts, deals, activities, dashboard
    schemas/          Pydantic request and response models, one file per record type
    services/         use cases: stage change and move, deletes with counts, timelines, dashboard
    domain/           plain Python: entities, stages, ordering and money rules
    repositories/     all database access, one class per record type, plus dashboard queries
    db/               engine, table definitions, migrations
      migrations/     Alembic: env.py and versions/0001_initial.py
    seed/             sample data and the `npm run seed` entry point
  tests/              pytest
frontend/
  src/                React app. src/api has the client and the types generated from the backend.
  (Vitest tests sit beside the code)
e2e/                  Playwright tests
data/                 SQLite files (git-ignored)
docs/
```

### Libraries

Chosen from popular, well-supported options, as the tech stack asks.

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables, sorting and search | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (sortable, with keyboard support) |
| Forms and validation | React Hook Form with Zod |
| Dialogs and menus | Radix UI primitives |
| Styling | Tailwind CSS, with the brand set as design tokens |
| Icons | lucide-react |
| Dates | date-fns |
| Fonts | `@fontsource` packages (concern 1) |
| Backend validation | Pydantic (comes with FastAPI) |
| Database migrations | Alembic, using its operations API only, so there is no raw SQL |
| Frontend API types | openapi-typescript, generated from FastAPI's OpenAPI output |

### Data model

All tables use an integer `id`. SQLite foreign keys are switched on for every connection, so the database itself enforces the delete rules.

**organizations**: `name`, `website`, `industry`, `notes`, `created_at`.

**contacts**: `name`, `email`, `phone`, `job_title`, `status` (lead, qualified, customer), `organization_id` (required, deleting the organization deletes the contact), `created_at`.

**deals**: `name`, `organization_id` (required, deleting the organization deletes the deal), `contact_id` (optional, deleting the contact sets it to empty), `stage` (new, qualified, proposal, negotiation, won, lost), `value` (whole US dollars), `probability` (0 to 100), `close_date` (a date), `position` (order within the stage, 0 is the top), `created_at`.

**activities**: `type` (note, call, email, stage_change), `contact_id` (optional, deleting the contact deletes the activity), `deal_id` (optional, deleting the deal deletes the activity), `description`, `occurred_at` (date and time), `follow_up_date` (optional), `done` (true or false). A check makes sure exactly one of `contact_id` and `deal_id` is set.

The service layer, not the database, enforces that a deal's contact belongs to the deal's organization (concern 9).

**Constraints and indexes.** Stage, status and activity type are text columns with a check constraint listing the allowed values, which works the same on SQLite and Postgres. Probability has a check for 0 to 100 and value a check for 0 or more. The activities check is written with SQLAlchemy expressions, not SQL text. `position` is not unique, because renumbering a column one row at a time would break a unique rule part way through; the move function renumbers in one transaction instead. Indexes: `contacts.organization_id`, `deals.organization_id`, `deals.contact_id`, `deals (stage, position)`, `activities.contact_id`, `activities.deal_id` and `activities (follow_up_date, done)`.

**Times and dates.** `created_at`, `updated_at` and `occurred_at` are stored in UTC and sent to the browser as ISO 8601 with a `Z`, and the browser shows them in local time. `close_date` and `follow_up_date` are plain calendar dates with no time zone. "Today" is the local date of the computer the app runs on, read from `clock.py` and passed to the code that needs it.

### Backend layers

A DDD-lite split, kept small. Each layer only calls the one below it.

| Layer | Holds | Rule |
|---|---|---|
| `routers/` and `schemas/` | Routes, request and response models, error mapping | No business rules and no database calls. |
| `services/` | One function per use case ("move a deal", "delete an organization", "build the dashboard") | Opens no connection of its own. It receives the request's connection, builds the repositories it needs, and decides what happens. Services don't call each other, so there are no import cycles. |
| `domain/` | Entities as frozen dataclasses (Organization, Contact, Deal, Activity) that check their own rules when built, the `Stage` enum (read from `shared/stages.json`: order, usual probability, open or closed), the errors (`ValidationFailed`, `NotFound`, `Conflict`), the pure function that reorders a column, and the expected-revenue rule | Plain Python with no database or web imports, so it is tested without either. |
| `repositories/` | `OrganizationRepository`, `ContactRepository`, `DealRepository`, `ActivityRepository`, and `DashboardQueries` for the totals and series | The only code that builds SQLAlchemy Core statements. Returns entities, not rows. No abstract base classes: they are plain classes that take a connection. |
| `db/` | Engine, table definitions, migrations | Reads the database URL from `config.py`. |

Each request gets one connection inside one transaction from a FastAPI dependency: it commits when the route returns and rolls back if anything raises. That is what makes a stage change, its renumbering and its timeline entry succeed or fail together.

A stage change uses `DealRepository` and `ActivityRepository` inside one service function, so `deals` and `activities` never import each other.

**Validation is in three places, each with its own job.**

| Where | What it checks | Example |
|---|---|---|
| `schemas/` (Pydantic) | The shape of the request: types, required fields, maximum lengths, date format | A value that isn't a whole number is refused before any service runs. |
| `domain/` entities | Rules about one record that are always true, checked whenever an entity is built or changed | Name not empty. Probability 0 to 100. Value 0 or more. Stage, status and type are in the allowed list. An activity has exactly one of contact and deal. A follow-up date isn't before the day the activity happened. The backend allows one day of slack, because the time is stored in UTC and the date is the one the person picked where they are. The form checks the exact local day. |
| `services/` | Rules that need the database or the current state | The organization and contact exist. A deal's contact belongs to the deal's organization. A contact's or deal's organization can't change if that breaks the rule. A stage-change entry can't be edited or deleted. A move index is within the column. |

Services check for themselves and don't rely on the web layer, because the seed script and any future caller (a command line tool, a background job) go through them too. A failed check raises `ValidationFailed` with a message for each field, `NotFound` or `Conflict`. One error handler in `main.py` turns those into the 422, 404 and 409 responses above, and the forms show the field messages next to their fields. The frontend's own form checks (Zod) are there to answer quickly, and the backend stays the authority.

**No facades.** A facade earns its place when several different clients need one simplified entry point, or when a messy subsystem has to be hidden. Here there is one client, the browser, and the services are already the single entry point to the rules. The routers call services directly, and the dashboard service already combines several queries in one place. A facade on top would only add a layer to read through. If a second client appears, such as a mobile app or a partner API, that is the moment to look again.

### Database and migrations

- The schema is defined once, in `db/tables.py`, and created only by Alembic. The app does not call `create_all`.
- `db/migrations/versions/0001_initial.py` creates every table, constraint and index above. Every later change to the tables is a new migration file, so a user's data survives an upgrade.
- On startup `main.py` checks whether the database has an `alembic_version` table. If not, it is new: it upgrades to the latest version and then loads the sample data. If it exists, it only upgrades. `npm run seed` upgrades, then empties the tables and refills them.
- Alembic runs in batch mode so that SQLite, which can't alter most things in place, can still take later changes.
- Before applying a pending migration to an existing SQLite database, the app copies the file to `<name>.bak`, because SQLite can't undo every table change. If a migration fails, the app stops with a plain message and leaves the backup in place.
- The database is chosen by one SQLAlchemy URL, `ACCOUNTABLE_DATABASE_URL`, default `sqlite:///data/accountable.db`. Tests set it to a temporary file. Moving to Postgres on Supabase later means changing the URL and running the same migrations. The foreign-key `PRAGMA` is sent only when the URL is SQLite.
- `npm run db:revision -- "message"` writes a new migration from the table definitions.
- Raw SQL: the foreign-key `PRAGMA` is the one exception. The product owner has approved it, because it is a connection setting and not a query.

### Backend API

JSON under `/api`. Errors use standard status codes. A failed check returns 422 with `{"errors": {"field": "message"}}` so the form can show each message next to its field. A missing record returns 404 and a rule that blocks the action returns 409, both with `{"message": "..."}` in plain words.

| Method and path | Purpose |
|---|---|
| `GET /organizations`, `POST /organizations` | List with contact and deal counts, create |
| `GET /organizations/{id}`, `PATCH`, `DELETE` | One organization with its contacts and deals, edit, delete |
| `GET /organizations/{id}/delete-impact` | Counts of what a delete will remove |
| `GET /contacts`, `POST /contacts` | List (includes organization name), create |
| `GET /contacts/{id}`, `PATCH`, `DELETE` | One contact with organization and deals, edit, delete |
| `GET /contacts/{id}/delete-impact` | Counts of activities removed and deals cleared |
| `GET /deals`, `POST /deals` | List ordered by stage then position, create |
| `GET /deals/{id}`, `PATCH`, `DELETE` | One deal, edit, delete |
| `GET /deals/{id}/delete-impact` | Count of activities removed |
| `POST /deals/{id}/move` | Body: `stage` and `index`. Moves a card (see below). |
| `GET /activities?contact_id=&deal_id=` | A timeline, newest first. A contact's timeline includes its deals' entries (concern 8). |
| `POST /activities`, `PATCH /activities/{id}`, `DELETE /activities/{id}` | Log, edit (including `done`), delete. Stage-change entries are refused with 409. |
| `GET /dashboard` | Every figure, chart series and list for the dashboard |

`PATCH /deals/{id}` with a different `stage` goes through the same stage-change code as `move`.

### How a stage change and a move work

One service function does all of it, inside one database transaction:

1. Take the deal out of its old column and put it at `index` in the new column (or the same column).
2. Renumber `position` from 0 in each affected column, so positions never have gaps or ties.
3. If the stage changed: set the probability to the new stage's usual value, set the close date to today when the new stage is Won or Lost (D7), and add a stage-change activity such as "Moved from Proposal to Negotiation".
4. Return the updated deal.

The frontend updates its cached list at once (an optimistic update), sends the request, and puts the card back if the server refuses. Totals on the board come from the cached deals, so they change as soon as the card moves.

New deals go to position 0 of their stage, and the rest of the column moves down.

### The dashboard endpoint

The backend calculates everything so that the figures can be tested against known data:

- **Open pipeline value**: sum of `value` for deals not Won or Lost.
- **Expected revenue**: for the same deals, add up `value × probability` as whole numbers, divide the total by 100 and round half up, once, at the end. The board's totals use the same rule, and both sides are tested against the same cases in `shared/expected-revenue-cases.json`.
- **Revenue won this month**: sum of `value` for Won deals with a close date in the current month.
- **Overdue follow-ups**: count of activities with a follow-up date before today and not done.
- **Revenue and deals won by month**: the last 6 calendar months including this one, with zero for months with none. Based on the close date of Won deals.
- **Funnel**: for each of New, Qualified, Proposal, Negotiation and Won, the value of deals at that stage or a later one, excluding Lost (concern 7).
- **Follow-ups**: not done, due before the end of the 14th day from today, overdue first, then by date.
- **Recent activity**: the latest 10 activities by `occurred_at`, each with the name of its contact or deal.

### Frontend structure

- Shell with a sidebar (the five sections) and a content area. The sidebar is fixed at 240 px.
- Routes: `/` dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.
- One cached list per record type, loaded once and shared by the tables, the pipeline and the forms. After any change finishes, the app refetches every query. With tens of records that is cheap, and it means a deal move can never leave an organization count, a timeline or the dashboard out of date. The pipeline's optimistic update still changes the cache at once, before the refetch.
- Each feature folder (`organizations`, `contacts`, `deals`, `pipeline`, `dashboard`) holds its own pages, form rules and data hooks. `src/api` holds only the shared client and the generated types, so a feature doesn't depend on another feature's hooks.
- Types for requests and responses are generated from the backend with `npm run api:types` and checked in. A check in `npm test` fails if the file is out of date, so the two sides can't drift.
- Stage names, order and usual probabilities come from `shared/stages.json`, the same file the backend reads. Stage colors stay in the frontend.
- Whether a deal is late is worked out in the browser only, from its stage and close date and today's date, so a card dropped on Won stops being late at once. The backend doesn't send a late flag.
- Shared pieces: data table, record form dialog, delete confirmation, timeline, stage chip, status chip, money and date formatters.
- Formatting helpers (money, late check, board totals) are plain functions with unit tests.

### Screens

**Dashboard.** A 12-column grid of panels.

| Row | Panels |
|---|---|
| 1 | Four summary tiles: Open pipeline, Expected revenue, Won this month, Overdue follow-ups |
| 2 | Revenue won by month, line chart (7 columns). Deals won by month, bar chart (5 columns). |
| 3 | Pipeline funnel (7 columns). Follow-ups list (5 columns). |
| 4 | Recent activity (12 columns) |

Large figures are in JetBrains Mono. Chart marks use solid brand colors, with the area under the line as a flat tint of Sea Green and not a gradient. Hovering a chart mark shows its exact figure with currency.

**Organizations, Contacts and Deals lists.** A page title and an add button at the top right, then a panel holding the search box, the status filter (contacts only) and the table.

| List | Columns |
|---|---|
| Organizations | Name, Industry, Website, Contacts, Deals, actions |
| Contacts | Name, Organization, Job title, Email, Phone, Status, actions |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date, actions |

Late deals show a Raspberry "Late" label beside the close date. Edit and delete are icon buttons with tooltips and accessible names.

**Detail pages.** A header with the record's name and edit and delete buttons. Below it, a details panel and panels for linked records, then the timeline panel with a "Log activity" button. The deal page shows the stage chip and the probability. The timeline lists the entries described in A4.

**Pipeline.** A header with the board's open value and expected revenue. Six columns on the page background, each a slightly darker tint of it (about `#E5ECEE`) holding white cards, so the cards read without outlines. A column header shows the stage chip, count, value, expected revenue and an add button. While dragging, the card lifts with a shadow and the column shows a gap where it will land.

**Dialogs.** Record forms and delete confirmations are centered dialogs on a dimmed backdrop. The delete button is Raspberry with white bold text and names the record type ("Delete organization"). The delete text lists consequences, for example: "This also deletes 3 contacts, 4 deals and 12 activities."

### Brand applied

**Fonts.** Instrument Sans for headings and body. JetBrains Mono for money, counts, percentages, dates in tables, IDs and any code. Instrument Serif only for the one-line tagline under the wordmark in the sidebar. The tagline wording isn't written yet, and I'll ask for it when we get there.

**Surfaces.** Page background `#F0F4F5`. Sidebar, panels, cards, tables and dialogs are white with rounded corners (16 px for panels, 12 px for cards, 8 px for inputs and buttons) and no outlines. Separation comes from the background color and a very soft shadow. We use no single-edge borders and no top-of-page rule. Table rows are separated by spacing and a faint tint on hover, not by lines.

**Ink.** Midnight `#073B4C` for text on light surfaces. A lighter tint of Midnight for secondary text, checked for contrast.

**Colors for actions and state.**

| Use | Color |
|---|---|
| Primary button, active navigation item | Sea Green fill, Midnight text |
| Secondary button | White with a Sea Mist fill on hover |
| Links and information | Cerulean |
| Late, overdue, delete, errors | Raspberry |
| Success, done | Sea Green |

Sea Green and Marigold are too bright for small text on white. Where they carry text (for example a "Done" label or a trend figure) we use a darker shade, about `#037A5B` for green and about `#8A5A00` for Marigold, tuned in the build to reach 4.5 to 1 against the panel.

**Stage colors (concern 2).**

| Stage | Chip |
|---|---|
| New | Sea Mist `#CDD8DB`, Midnight text |
| Qualified | Cerulean `#118AB2`, white text |
| Proposal | Marigold `#FFC145`, Midnight text |
| Negotiation | Coral `#F78C6B`, Midnight text |
| Won | Sea Green `#06D6A0`, Midnight text |
| Lost | Midnight `#073B4C`, white text |

The funnel and pipeline use the same mapping so a stage has one color everywhere. Contact status chips use Sea Mist (lead), Cerulean (qualified) and Sea Green (customer).

**Tone.** Plain business English, short labels, no exclamation marks, money with its currency. Examples: "New organization", "Log activity", "Mark done", "No contacts yet. Add the first one." Error text says what went wrong and what to do.

### Testing

The test setup follows `docs/TECH_STACK.md`. Tests set `ACCOUNTABLE_DATABASE_URL` to their own file, so your data is never touched.

| Layer | What it covers |
|---|---|
| pytest | Validation in the services (every rule in "Validation is in three places", called without the web layer), and the error responses it produces. The ordering and expected-revenue rules as pure functions, the revenue rule checked against `shared/expected-revenue-cases.json`. Migrations: a new database upgrades to the latest version with every table matching the definitions, and upgrade, downgrade, upgrade works. Stage change and move rules (probability, close date, positions with no gaps, stage-change entries). Cascade and clear rules on delete, with the counts reported. Main contact must belong to the organization. Dashboard figures against a small known data set. Seed output meets S1 to S3. |
| Vitest | Money and date formatters, late check, board totals (against the same revenue cases as the backend), form validation. |
| API types check | Regenerates the frontend types from the backend and fails if the checked-in file differs. |
| Playwright (Chrome) | One test per success criterion, each run through the real app: start, add, search, sort, edit and delete with confirmation, status filter, drag to another column and within a column, refresh and check order, add a deal in a column, log and complete a follow-up, check the dashboard changes. Every test fails on any browser console error. A screenshot of each screen is saved for the visual review. |

Success criterion 8 also needs a person to use the app in Chrome and look at each screen. The automated tests don't replace that.

## Out of scope

Everything the intent lists as not in the MVP: sign-in and several users, dark mode, phone layouts, AI features, email, calendar and phone integrations, other currencies, extra reports, tags and custom fields, changing the stages, and import or export.

## Additions after the first sign-off

These were asked for by the product owner after the plan was approved. They change how screens look and how tests run, not what the data rules are.

| ID | Addition |
|---|---|
| B1 | Each detail page (organization, contact, deal) shows a breadcrumb above its title, such as "Deals > Fleet tracking rollout". Earlier steps are links back to the list, and the current page is plain text. |
| B2 | The three list pages have more color: a colored icon badge beside the title (Organizations Sea Green, Contacts Coral, Deals Marigold) and a row of summary tiles above the table (organization, contact and deal counts; contacts by status; open and won deal value and late deals). The Organizations list and the organization and contact pages show initials in a colored circle. |
| B3 | The Dashboard tiles use the same icon and color style as mockup 1. The funnel rows sit close together with a stage chip on the left. The follow-ups panel scrolls inside itself after 420 px, and each item shows a pill ("9 days overdue", "Tomorrow", a date). |
| B4 | The Pipeline has a summary strip of four tiles: open pipeline, expected revenue, late deals and open value by stage. Closed columns say "Closed deals". |
| X1 | End-to-end tests run on a fixed date, Monday 15 June 2026 (`ACCOUNTABLE_FIXED_NOW` for the backend, a fixed clock in the browser), and compare each screen at 1440 px with a reference image in `e2e/baseline/`. `npm run test:e2e:update` replaces the images when a change in look is on purpose. The images were taken on Windows with Chrome. |
