# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built. Where they differ, the intent wins and this spec is fixed. Rules are numbered (R1, R2…) so the plan and the tests can point to them.

## Concerns

The product owner accepted every proposed answer on 2026-12-17. Each is now a decision, and the rest of the spec follows them.

1. **The brand skill was outside the repo.** It was in `../.claude/skills/brand/SKILL.md`, the folder above the repo, so Claude Code didn't load it in this project and git didn't keep it. Its text is word for word the brand this spec uses. *Decision:* it's now at `.claude/skills/brand/SKILL.md` inside the repo, where the course expects it, so the mockups, the build and later checks all read it.
2. **Two of the brand's text pairings fail WCAG AA.** White text on Cerulean is 3.96:1 and on Raspberry is 3.62:1; small text needs 4.5:1. *Decision:* where those colors carry white text (buttons, badges), use darker shades: Cerulean `#0F7698` (5.17:1) and Raspberry `#D91342` (5.09:1). The bright colors stay for fills, dots and charts.
3. **The brand fonts come from Google Fonts, but the app must work offline.** *Decision:* bundle the same three fonts into the app with the Fontsource npm packages, so the browser never asks Google for them.
4. **Six stages, five brand colors.** Coral sits too close to both Marigold and Raspberry to be told apart when side by side, so the brand's order can't be used as is. *Decision:* New Coral, Qualified Cerulean, Proposal Marigold, Negotiation Raspberry, Won Sea Green, Lost grey. This order passes the color-blindness check and every stage keeps its name beside its color. Raspberry also marks late deals and overdue follow-ups, always with an icon and a word.
5. **A reopened deal is usually late straight away.** The intent says its close date becomes its expected close date again. That date is today or earlier, so from the next day on the deal shows as late until the date is changed. *Decision:* keep it, since the Late badge is what prompts a new date.
6. **"How much value reaches each stage" needs a definition.** We don't keep enough stage history to trace each deal's path. *Decision:* each funnel bar is the value of the deals that are at that stage or further along now. That counts open deals and deals won in the last 12 months, and leaves lost deals out.
7. **The intent doesn't say if a deal's main contact must work at the deal's organization.** *Decision:* yes. The deal form only offers that organization's contacts, and the server checks it whenever a deal's organization or main contact is set or changed. If a contact later moves to another organization, their deals keep their links.
8. **Probability on Won and Lost.** *Decision:* Won is always 100% and Lost is always 0%, and the field is locked while a deal is closed. Otherwise a closed deal could carry a probability that means nothing.
9. **Value and close date are optional in the intent.** *Decision:* a blank value is saved as $0. The close date is optional while a deal is open. Once it's Won or Lost it always has one and can't be cleared.

## 1. Scope

The MVP is everything in `docs/intent.md` under "Proposed outcome", for one person on one computer. The list of what's not in the MVP is in the intent's Constraints and isn't repeated here.

Pages and their addresses:

| Page | Address |
|---|---|
| Dashboard (the landing page) | `/` |
| Organizations, and one organization | `/organizations`, `/organizations/:id` |
| Contacts, and one contact | `/contacts`, `/contacts/:id` |
| Deals, and one deal | `/deals`, `/deals/:id` |
| Pipeline | `/pipeline` |

A table's search, sort, page and filter are kept in the address, so a refresh or the Back button returns to the same view.

## 2. Architecture

- **Frontend** (`frontend/`): React, TypeScript and Vite. It talks only to the backend's JSON API under `/api`; Vite's dev server forwards `/api` to the backend.
- **Backend** (`backend/`): FastAPI on Python 3.12. All business rules live here, so the screens can't break them. It listens on `127.0.0.1` only: there's no sign-in, so nothing outside the computer may reach it.
- **Data**: one SQLite file, `data/accountable.db` at the repo root (git ignores `data/`). The path can be changed with the `ACCOUNTABLE_DB` environment variable, which the tests use. Tables are defined and queried with SQLAlchemy Core, with no raw SQL. Foreign keys are switched on. Every change is committed before the API replies, so it survives a refresh and a restart.
- **Start-up**: if the database file is new (it has no tables yet), the backend creates the tables and loads the sample data. A database that already has its tables is never seeded at start-up, even if every record in it has been deleted, so deleted records stay deleted. Only `npm run seed` brings the sample data back.
- **Today**: "today" is the computer's local date, read from one function in the backend so tests can fix it. Timestamps are stored in UTC and shown in local time. Follow-up and close dates are plain dates.
- **Later**: the API and SQLAlchemy Core keep the move to Supabase (Postgres and sign-in) and Render to a change of connection and an auth layer.

Libraries, chosen because they're popular and well supported:

| Job | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table, with sorting and paging done on the server |
| Charts | Recharts |
| Pipeline drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`), including its keyboard sensor |
| Dialogs, menus, popovers | Radix UI primitives |
| Searchable pickers | Downshift (combobox) |
| Forms | React Hook Form |
| Dates | date-fns |
| Icons | lucide-react |
| Fonts | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| Running both servers | concurrently |
| Backend server | uvicorn |

## 3. Data model

Four tables. `id` is an integer primary key; every table has `created_at` and `updated_at`.

**organizations**

| Field | Type | Rules |
|---|---|---|
| name | text, up to 200 | required |
| website | text | optional; `acme.example` is accepted and shown as a link |
| industry | text | optional; the form suggests industries already used |
| notes | text | optional |

**contacts**

| Field | Type | Rules |
|---|---|---|
| name | text, up to 200 | required |
| email | text | optional; must look like an email if given |
| phone | text | optional, free format |
| job_title | text | optional |
| organization_id | → organizations | required; an organization with contacts can't be deleted |
| status | `lead`, `qualified` or `customer` | required, defaults to `lead` |

**deals**

| Field | Type | Rules |
|---|---|---|
| name | text, up to 200 | required |
| organization_id | → organizations | required; an organization with deals can't be deleted |
| contact_id | → contacts (the main contact) | required, and works at the deal's organization (R4) |
| stage | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` | required, defaults to `new` |
| value | whole US dollars, 0 to 100,000,000 | blank saves as 0 |
| probability | whole percent, 0 to 100 | set by the stage (R5) |
| close_date | date | expected while open, actual once closed (R6) |
| position | integer | place in its pipeline column, 0 at the top |

**activities**

| Field | Type | Rules |
|---|---|---|
| type | `note`, `call`, `email`, `stage_change`, `status_change` | people choose the first three; the server writes the last two |
| contact_id | → contacts | exactly one of contact_id and deal_id is set |
| deal_id | → deals | as above |
| description | text | required |
| occurred_at | timestamp | required, defaults to now |
| follow_up_date | date | optional; never set on automatic entries |
| done | true or false | defaults to false; only matters with a follow-up date |

Deleting a contact or a deal deletes its activities. Indexes cover every foreign key, the names searched on, `deals(stage, position)`, `activities(occurred_at)` and `activities(follow_up_date, done)`.

## 4. Rules

- **R1 Required fields.** A record can't be saved without its required fields and links (section 3). The server refuses it with a message per field; the form shows each message under its field and moves focus to the first one.
- **R2 Deleting.** Every delete asks first, in a dialog that names the record.
  - An organization with contacts or deals can't be deleted. The dialog says so and lists them as links.
  - A contact who is the main contact of any deal can't be deleted. The dialog lists those deals.
  - Deleting a contact or a deal also deletes its activities, and the dialog says how many ("This also deletes 7 activities.").
  - Manual activities can be deleted, after a confirm.
  - The server enforces all of this too, and replies with the blocking records if asked to delete anyway.
- **R3 Open and closed.** New, Qualified, Proposal and Negotiation are open stages. Won and Lost are closed.
- **R4 Main contact.** A deal's main contact must belong to the deal's organization when either is set or changed. Changing a contact's organization later doesn't touch their deals.
- **R5 Probability.** Each stage has a usual probability: New 5%, Qualified 20%, Proposal 40%, Negotiation 70%, Won 100%, Lost 0%. A new deal takes its stage's probability. When the stage changes, the probability becomes the new stage's, wherever the change is made. A probability typed in by hand is kept until the stage next changes. In a form, changing the stage fills in the new stage's probability, which can be overwritten before saving. Won and Lost are locked at 100% and 0%.
- **R6 Close date.** Moving a deal to Won or Lost, from any stage, sets its close date to today. It can be edited afterwards but not cleared. Moving a closed deal back to an open stage keeps the date, which is its expected close date again. In a form, choosing Won or Lost fills in today, which can be changed before saving.
- **R7 Late.** A deal is late when it's open and its close date is before today. A late deal shows a Late badge in the deals table, on its page and on its pipeline card.
- **R8 Stage-change entries.** Whenever a deal's stage changes, by dragging, by the keyboard, in a form or by any other route, the server adds an activity to the deal: "Moved from Proposal to Negotiation". It shows in the deal's timeline, its main contact's timeline and the dashboard's recent activity. Moving a card within its own column adds nothing.
- **R9 Customer on Won.** When a deal moves to Won and its main contact isn't a customer, the contact becomes a customer and the server adds an activity to the contact: "Became a customer when Acme Annual Plan was won". A contact's status never goes down by itself, even if the deal is reopened. People can still change a status by hand, which adds no entry.
- **R10 Automatic entries.** Stage-change and status-change entries can't be edited or deleted. They have no edit or delete buttons, and the server refuses both. They go only when their deal (stage changes) or contact (status changes) is deleted.
- **R11 Pipeline order.** Each deal has a place in its column. A card dropped anywhere in a column stays there, including after a refresh. A deal added to a column, or moved to a new stage from a form, goes to the top of that column. The server renumbers the column after each move.
- **R12 Timelines.** A deal's timeline is its own activities. A contact's timeline is their own activities plus those of every deal where they're the main contact now, each labelled with the deal's name as a link. Both are newest first by `occurred_at`. If a deal's main contact changes, the deal's entries move to the new contact's timeline.
- **R13 Follow-ups.** An activity with a follow-up date is a task until it's marked done. The dashboard lists those not done with a follow-up date up to 7 days from today: overdue first (oldest first), then today, then the coming days. Later ones show only in timelines.

## 5. API

JSON over HTTP under `/api`. Lists take `q` (search), `sort`, `order` (`asc` or `desc`) and `page`, and return `{items, total, page, page_size}` with 25 rows a page. Search is case-insensitive and matches any part of the searched fields.

| Method and path | Does |
|---|---|
| `GET /api/dashboard` | every figure on the dashboard, in one reply (section 6.4) |
| `GET /api/organizations` | list; searches name, industry, website |
| `GET /api/organizations/options?q=` | up to 20 `{id, name}` for pickers |
| `POST /api/organizations` | add |
| `GET /api/organizations/{id}` | one organization, with its contacts and deals |
| `PATCH /api/organizations/{id}` | edit |
| `GET /api/organizations/{id}/delete-check` | what blocks a delete, for the dialog |
| `DELETE /api/organizations/{id}` | delete, or 409 with the blocking records |
| `GET /api/contacts` | list, plus `status=`; searches name, email, phone, job title, organization name; also returns a count per status |
| `GET /api/contacts/options?organization_id=&q=` | up to 20 `{id, name}` |
| `POST`, `GET`, `PATCH`, `DELETE /api/contacts/{id}` and `/delete-check` | as for organizations; `GET` includes the organization, the deals they're main contact on and the timeline (R12) |
| `GET /api/deals` | list; searches name, organization name, main contact name |
| `POST /api/deals` | add; goes to the top of its stage's column |
| `GET /api/deals/{id}` | one deal, with its organization, main contact and timeline |
| `PATCH /api/deals/{id}` | edit; applies R4 to R9 |
| `POST /api/deals/{id}/move` | `{stage, index}` from the pipeline; applies R5 to R9 and R11 |
| `GET /api/deals/{id}/delete-check`, `DELETE /api/deals/{id}` | as above, with the number of activities |
| `GET /api/pipeline` | every deal with the fields a card needs, by stage, in column order |
| `POST /api/activities` | log a note, call or email on a contact or a deal |
| `PATCH /api/activities/{id}` | edit, or mark done; 409 for automatic entries |
| `DELETE /api/activities/{id}` | delete; 409 for automatic entries |

Errors: 404 when a record doesn't exist, 409 for a refused delete or a change to an automatic entry, 422 for invalid fields with a message per field.

## 6. Screens

Designed for a laptop or desktop, from 1280 pixels wide; narrower windows scroll sideways rather than reflow. Light mode only.

**Chosen mockup:** B, Midnight (`docs/mockups/b-midnight.html` and its screenshot), chosen by the product owner on 2026-12-17. The dashboard and the pipeline follow it, and the other screens use its navigation bar, panels and controls. Mockups A and C stay in `docs/mockups/` for reference only.

### 6.1 App shell

- Navigation down the left, in a Midnight bar 232px wide with Sea Mist text: the Accountable name, then Dashboard, Organizations, Contacts, Deals and Pipeline, each with an icon. The current page is marked by more than color (a filled background and bold text): a Sea Green pill with Midnight text.
- Each page has one heading, an action button on the right where there is one ("Add organization", "Add deal"…) and its content in white panels on the page background.
- A "Skip to content" link is the first thing the Tab key reaches.
- If the backend can't be reached, a message across the content says: "Accountable can't reach its server. Check that it's running, then refresh."
- After a save or delete, a short message confirms it ("Deal saved") and is read out by screen readers.

### 6.2 Tables

Organizations, contacts and deals share one table design:

- A search box above the table that filters as you type, after a short pause, and returns to page 1.
- Column headings that sort when clicked or pressed with Enter, showing an arrow for the direction. Default sort is name, A to Z.
- 25 rows a page, with Previous and Next, "1–25 of 312", and a page number.
- The name in each row links to the record's page. Each row ends with Edit (opens the form) and Delete (opens the dialog).
- Money and numbers are right-aligned in JetBrains Mono.
- When a search finds nothing: "No contacts match "acme"." with a button to clear the search. When a table has no records at all, it says so and offers the Add button.

| Table | Columns |
|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (total value) |
| Contacts | Name, Organization, Job title, Email, Phone, Status. Above it, a filter: All, Leads, Qualified, Customers, each with its count |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date (with the Late badge, R7) |

### 6.3 Forms and dialogs

- Adding and editing happen in a dialog over the page. Focus starts on the first field, stays in the dialog, and returns to where it was when the dialog closes. Escape or Cancel closes it without saving.
- Every field has a visible label. Required fields say "Required" after the label.
- Organization and contact are picked with a searchable list. In the deal form, the contact list shows the chosen organization's contacts only (R4), and is empty until an organization is chosen.
- Forms opened from a record start with that record filled in: "Add contact" on an organization's page, "Add deal" on a contact's page (organization and contact), "Add deal" in a pipeline column (stage).
- Deal form fields: name, organization, main contact, stage, value, probability, close date. It follows R5 and R6 as fields change.
- Delete dialogs follow R2. The confirm button says "Delete" and is the dark Raspberry. When the delete is blocked, the dialog has only a Close button.

### 6.4 Dashboard

Arranged as in mockup B, top to bottom: the heading with today's date on the right in Instrument Serif; the four headline tiles; revenue won by month (wider) beside deals won by month; the sales funnel across the full width; follow-ups beside recent activity.

- **Headline figures**, a row of four tiles:
  - Open pipeline: total value of open deals, and how many.
  - Expected revenue: the sum of each open deal's value times its probability.
  - Won this month: value and number of deals won with a close date this month.
  - Follow-ups: how many are overdue, and how many are due in the next 7 days.
- **Revenue won by month** (line chart): total value of Won deals by close-date month, this month and the 11 before it. One series in Sea Green, a 2px line with markers, the area under it in a flat light tint.
- **Deals won by month** (bar chart): the number of Won deals by close-date month, over the same 12 months, in Sea Green.
- **Sales funnel** (horizontal bars, one per stage from New to Won): the value of deals at that stage or further along now, as in concern 6. Each bar is in its stage's color and centered, so the rows narrow like a funnel. The stage name is on the left; the value and the number of deals are in columns on the right, under the headings Value and Deals.
- **Follow-ups**: the list from R13. Each shows the description, the contact or deal it's on (as a link), and when it's due: "3 days overdue" with an alert icon, "Today", or a day such as "Mon, Dec 22". A checkbox marks it done, and it leaves the list.
- **Recent activity**: the 10 newest activities of any kind, including automatic ones, each with its type icon, description, record link and time ("2 hours ago", or a date after a week).

Every chart has a title, a tooltip on each month or bar showing the exact figures, and a "Show table" button that swaps it for the same numbers as a table. Every figure comes from the API at once, and the dashboard reloads its data whenever something is changed elsewhere in the app, so a won deal or a new follow-up shows straight away.

### 6.5 Organizations

The table (6.2). An organization's page shows its name, industry, website (opens in a new tab) and notes, with Edit and Delete. Below, two panels: its contacts (name, job title, status) with "Add contact", and its deals (name, stage, value, close date) with "Add deal".

### 6.6 Contacts

The table, with the status filter (6.2). A contact's page shows their name, status, job title, organization (as a link), email (opens the mail app) and phone, with Edit, Delete and "Log activity". Below: the deals where they're the main contact, and their timeline (6.9).

### 6.7 Deals

The table (6.2). A deal's page shows its name, stage, value, probability, expected revenue, close date with the Late badge if late, organization and main contact as links, with Edit, Delete and "Log activity". Below: its timeline (6.9).

### 6.8 Pipeline

- Six columns in stage order, side by side. Each column is a rounded panel in its stage's light tint, with white cards inside. Each column heading shows the stage name with its color, the number of deals and its total value. Open columns also show their expected revenue. Each column scrolls on its own, and the board fills the window's height.
- Above the board: the total value and expected revenue of all open deals.
- Cards show the deal name, organization, value (`$12.5k`), close date, and the Late badge when late. Clicking a card, or pressing Enter on it, opens the deal.
- Drag a card to another column or to another place in its column; it stays where it's dropped (R11). The totals change the moment the card lands, before the server replies. If the server refuses the move, the card goes back and a message says why.
- Keyboard: Tab reaches each card. Space picks it up, the arrow keys move it between and within columns, Space drops it, Escape puts it back. Each step is read out, such as "Acme Annual Plan moved to Negotiation, position 2 of 5." Each card also has a menu with "Move to" and the stages, for anyone who prefers it.
- Each column has "Add deal" at its foot, below the cards, which opens the deal form at that stage (R11).
- Won and Lost show every closed deal, so they can grow long; they scroll like the rest.

### 6.9 Activities and timelines

- "Log activity" opens a form: type (Note, Call or Email), description, when it happened (defaults to now) and an optional follow-up date.
- A timeline lists entries newest first. Each shows its type icon, the description, the time, and on a contact's timeline the deal it came from. A follow-up shows its due date and a Done checkbox, and is flagged when overdue.
- Manual entries have Edit and Delete. Automatic entries look the same but quieter, with a small "Automatic" label and no buttons (R10).

## 7. Design system

This is the brand skill applied to the MVP. It takes priority over general design advice.

### 7.1 Fonts

Bundled with the app (concern 3):

- **Instrument Sans** for headings, body, labels and buttons. Page heading 28px semibold; panel heading 18px semibold; body 14px; small text 12px medium.
- **Instrument Serif** as an accent only, such as the date under the dashboard heading. Never for labels or figures.
- **JetBrains Mono** for money, counts and percentages, with tabular figures so columns line up. Dates stay in Instrument Sans.

### 7.2 Colors

| Token | Hex | Use |
|---|---|---|
| Sea Green | `#06D6A0` | primary buttons (Midnight text, 6.40:1), Won, won-deal charts |
| Marigold | `#FFC145` | Proposal stage, lead status |
| Coral | `#F78C6B` | New stage |
| Cerulean | `#118AB2` | Qualified stage and status, focus ring |
| Raspberry | `#EF476F` | Negotiation stage; Late and overdue icons |
| Midnight | `#073B4C` | all body text and headings (10.91:1 on the page, 12.08:1 on white) |
| Sea Mist | `#CDD8DB` | text on the Midnight navigation bar (8.30:1) |
| Page | `#F0F4F5` | page background |
| Panel | `#FFFFFF` | panels, cards, dialogs |
| Slate | `#4E6A75` | secondary text (5.21:1 on the page, 5.77:1 on white) |
| Mist | `#E4EBED` | secondary buttons, hover, chart grid lines |
| Pewter | `#8FA3AA` | Lost stage, disabled marks (not for text) |
| Field | `#788E97` | outline of form fields (not for text) |

Darker shades for text and for white text, because the bright colors are too light (concern 2):

| Color | Text shade | White text on it |
|---|---|---|
| Sea Green | `#037D5D` | 5.13:1 |
| Marigold | `#946300` | 5.19:1 |
| Coral | `#CB380B` | 5.11:1 |
| Cerulean | `#0F7698` (links) | 5.17:1 |
| Raspberry | `#D91342` (Delete button) | 5.09:1 |

Light tints (the color at 18% on white) are backgrounds for chips and badges, always with Midnight text (at least 9.6:1) and a dot or icon in the full color.

### 7.3 Stages and statuses

| Stage | Color | Probability |
|---|---|---|
| New | Coral | 5% |
| Qualified | Cerulean | 20% |
| Proposal | Marigold | 40% |
| Negotiation | Raspberry | 70% |
| Won | Sea Green | 100% |
| Lost | Pewter | 0% |

Contact statuses: Lead in Marigold, Qualified in Cerulean, Customer in Sea Green. A stage or status always shows its name next to its color.

Late deals and overdue follow-ups: a badge in the Raspberry tint with a clock icon in `#D91342` and the word in Midnight ("Late", "3 days overdue"). Never color alone.

### 7.4 Surfaces and shapes

- Panels and cards are white on the page background, except pipeline cards, which sit in their column's stage tint (6.8). All are rounded (panels 16px, cards 12px, buttons and fields 8px, chips fully round), with no outline. A very soft shadow is allowed to lift a card being dragged or a dialog.
- No border on one edge of a panel or card, and no single line across the top of the page.
- No gradient fills, except at most a faint tint under the revenue line.
- Spacing on a 4px grid, with generous space between panels.

### 7.5 Controls

- **Primary button**: Sea Green with Midnight text. One per screen area.
- **Secondary button**: Mist with Midnight text.
- **Danger button**: `#D91342` with white text, used only to confirm a delete.
- **Links**: `#0F7698`, underlined on hover and focus.
- **Focus**: a 2px Cerulean ring 2px outside the element (3.58:1 on the page, 3.96:1 on white), on every focusable thing. On a Midnight background the ring is Sea Green.
- **Fields**: white with a 1px outline in Field `#788E97` (3.43:1 on white, enough to see the field's edge), labels above. These are form controls, not panels, so the no-outline rule doesn't apply to them.

### 7.6 Charts

- One measure per chart and one axis. Grid lines in Mist, axis text in Slate at 12px.
- Money on axes and labels in the short form (`$12.5k`, `$1.2M`); exact figures in tooltips and tables (`$12,500`).
- Months labelled `Jan`, `Feb`…, with the year on the first month and on January.
- Bars have rounded ends at the top; lines are 2px with markers of at least 8px.
- The brand colors are under 3:1 against white, so every chart has its tooltip and its table view, and the funnel prints its figures beside each bar.
- Animations are short and switched off when the computer asks for reduced motion.

### 7.7 Words and numbers

- Plain business English, short labels, no jargon, no exclamation marks.
- Dates: `Dec 17, 2026`. Where space is tight, on cards and chart labels, `Dec 17` in the current year. Times: `2:30 PM`.
- Money in US dollars with the sign: `$12,500` in tables and pages, `$12.5k` on cards and charts. No cents.
- Probability as `40%`.

## 8. Accessibility

- Everything works with the keyboard, in a sensible order, including the pipeline (6.8) and sortable headings.
- Focus is always visible (7.5). Dialogs trap focus and give it back.
- Text meets WCAG AA: 4.5:1 for normal text, 3:1 for large text. Every pairing in section 7 meets it.
- Color is never the only signal: stages and statuses carry their names, and Late and overdue carry an icon and a word.
- Proper page structure: a navigation landmark, one main heading per page, real tables with header cells, and sort order announced on headings.
- Changes that happen without a page load, such as a saved record or a moved card, are announced to screen readers.

## 9. Sample data

Created by the backend when the database is new, and again by `npm run seed`. The same records each time, with dates worked out from the day they're created.

- **The business**: a small B2B software company selling yearly subscriptions ($12,000 to $150,000) and implementation projects ($5,000 to $60,000).
- **About 25 organizations** in at least six industries, such as healthcare, manufacturing, retail, logistics, financial services and education.
- **About 80 contacts**, 2 to 5 per organization, at every status. Every main contact of a Won deal is a customer.
- **About 70 deals**: 2 to 4 won in each of the last 12 months, about 10 lost over the same months, and about 30 open across the four open stages, closing over the next four months, with 4 already late.
- **About 300 activities**: notes, calls and emails over the past months, a stage-change entry for each stage a deal has passed through, and status-change entries for the customers made by won deals. Follow-ups: 3 or 4 overdue, 2 due today, about 5 in the next 7 days, some later, and some done.
- All names are invented. Emails use `example.com` addresses and phones use 555-01xx numbers.

## 10. Running it

- **Before the first run** (listed in `docs/STATUS.md`): Node.js 24 or later, uv and Google Chrome.
- **Once**: `npm run setup` installs the frontend and backend packages.
- **Every day**: `npm run dev` starts the backend on `127.0.0.1:8000` and the frontend on port 5173, then opens the dashboard in the browser.
- **Start again**: `npm run seed` resets the data to the sample data. Refresh the browser afterwards.
- **Tests**: `npm test` (section 12).
- All of these work the same on Mac, Linux and Windows.

## 11. Speed

With about 1,000 organizations, 1,000 contacts, 1,000 deals and 10,000 activities:

- Each table page and each record page loads in under half a second on a normal laptop. Search, sort and paging happen in the database.
- The dashboard loads in under a second.
- The pipeline loads every deal at once in under a second, and a moved card updates at once.
- A test helper can fill a database to this size, to check the figures above.

## 12. Testing

- **Backend unit tests** (pytest): every rule R1 to R13, every API route including refusals, the dashboard figures against hand-worked data, and the sample data's consistency (for example, every Won deal's main contact is a customer).
- **Frontend unit tests** (Vitest): date and money formatting, the pipeline's totals as cards move, and the forms' stage, probability and close-date behavior.
- **End-to-end tests** (Playwright Test, in `e2e/`, using the installed Google Chrome): they start both servers on their own ports with their own database, and cover each success criterion in the intent the way a person would, including dragging a card with the mouse and moving one with the keyboard.
- `npm test` runs all three and fails if any test fails. The tests never touch `data/accountable.db`.
