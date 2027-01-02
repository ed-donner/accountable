# Spec: the Accountable MVP

The requirements and design for what `docs/intent.md` describes, built with `docs/TECH_STACK.md` and styled with the brand skill (`.claude/skills/brand/SKILL.md`).

## Concerns

### Worth your decision

The spec already takes a position on each of these, so the build can go ahead. Say so if you want something different.

1. **The reset and empty commands can wipe real data.** Once the owner has typed in their customers, running `npm run seed` or `npm run empty` by mistake would lose everything. The spec has both commands save a copy of the database first. This isn't in the intent.
2. **A follow-up has no text of its own.** An activity has one description, so a call logged as "Discussed pricing" shows on the dashboard as the task "Discussed pricing", which doesn't say what to do next. The spec keeps the single description, as in the intent, with a hint in the form to include the next step. A separate "Next step" field would be clearer, and is a small addition.
3. **The sales funnel needs a rule for lost deals.** A lost deal should count up to the stage it got to. The spec remembers the stage each deal was lost from. A past lost deal typed straight in as Lost has no such stage, so it counts only at New.
4. **Six stages, five brand colors.** Raspberry is the brand's fifth color and also its alert color, so using it for a stage would make that stage look like a late deal. The spec gives the four open stages the first four colors in brand order, makes Won Midnight and Lost gray, and keeps Raspberry for late and overdue.
5. **Some brand color pairs are hard to read at small sizes.** White on Cerulean has a contrast of 3.96 to 1 and white on Raspberry 3.62, below the usual 4.5 for small text. The spec uses darker shades of both for small text and buttons, and the exact brand colors for chart marks and fills.

### Risks to know about

6. **"One command" still needs Node.js and uv installed first.** Someone non-technical may need help with that. The first start also needs the internet to download packages; after that the app works offline.
7. **Later database changes will need care.** The owner will have real data by then. The MVP has no migration tool, so the first change to the tables after release must bring one, such as Alembic.
8. **Sample data ages.** Its dates are set relative to the day it's loaded, so after a few weeks most of its follow-ups and open deals will be late. `npm run seed` refreshes it.
9. **One exception to "no raw SQL".** SQLite enforces links between tables only if each connection turns that on with a `PRAGMA` setting, and SQLAlchemy has no other way to do it. That one line is the only exception.
10. **`npm run empty` isn't in `docs/TECH_STACK.md` yet.** The intent asks for the command, and this spec names it.

## Requirements

### General

- **G1** Five sections, always reachable from the side menu: Dashboard (the landing page), Organizations, Contacts, Deals, Pipeline.
- **G2** Every change is saved at once in the database, and is still there after a refresh or a restart.
- **G3** With 500 organizations, 500 contacts, 500 deals and 2,000 activities, each screen shows its data within 1 second, and search, sort and drag respond with no noticeable delay.
- **G4** After installation, nothing loads from the internet, fonts included.
- **G5** Every screen handles four cases: loading, no records, no search matches, and a failed request (a plain message and a "Try again" button).
- **G6** If saving fails, the form stays open with what was typed, and a moved card goes back to where it was. A message says what went wrong.
- **G7** Everything can be done with the keyboard, including moving a card. Color is never the only signal.

### Tables: Organizations, Contacts and Deals

- **T1** A search box filters as you type, ignoring case.
- **T2** Clicking a heading sorts by that column, and clicking again reverses it. Stages sort in pipeline order and statuses as lead, qualified, customer. Blanks go last in both directions.
- **T3** An "Add" button opens the form. Each row has edit and delete, and its name opens the record's page.
- **T4** 50 rows a page, with the number of matching records shown.
- **T5** Contacts has a status filter: All, Lead, Qualified, Customer. It combines with search.

| Table | Columns | Search covers | First sorted by |
| --- | --- | --- | --- |
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open value | Name, industry, website | Name |
| Contacts | Name, Status, Organization, Job title, Email, Phone | All of these except status | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Name, organization, main contact, stage | Close date, soonest first |

### Records

Only the fields marked required must be filled in. Names don't have to be unique.

| Record | Fields |
| --- | --- |
| Organization | Name (required), website, industry (free text with suggestions from those already used), notes |
| Contact | Name (required), email, phone, job title, organization, status (Lead by default) |
| Deal | Name (required), organization, main contact, stage (New by default), value ($0 by default), probability, close date |
| Activity | Type (Note by default), contact, deal, description (required), when it happened (now by default), follow-up date, done |

- **R1** Email must look like an email address. A website typed without `https://` has it added; only `http` and `https` addresses are accepted.
- **R2** Value is from $0 to $1,000,000,000, with cents allowed. Probability is a whole number from 0 to 100.
- **R3** Organization and contact pickers can be searched by typing. In a deal, choosing a main contact fills in their organization if it's blank. The two may differ.
- **R4** An organization's page shows its details, notes, contacts and deals, with buttons to add a contact or a deal already linked to it.
- **R5** A contact's page shows their details, organization, deals and timeline.
- **R6** A deal's page shows its details, organization, main contact and timeline.
- **R7** Contact status is changed only by hand. Winning a deal doesn't change it.

### Deal stages

| Stage | Usual probability | Open or closed |
| --- | --- | --- |
| New | 10% | Open |
| Qualified | 25% | Open |
| Proposal | 50% | Open |
| Negotiation | 75% | Open |
| Won | 100% | Closed |
| Lost | 0% | Closed |

- **S1** When a deal changes stage, however that's done, it takes the new stage's usual probability. In the form, choosing a stage fills this in straight away, and it can be adjusted before saving.
- **S2** A probability set by hand stays until the stage changes. Won is always 100% and Lost always 0%.
- **S3** Moving to Won or Lost sets the close date to today. In the form, this too can be adjusted before saving, so past sales can be entered with their real dates.
- **S4** The close date of a won or lost deal can't be blank or in the future.
- **S5** Moving a closed deal back to an open stage brings back its expected close date from before, so a card dropped on Won by mistake loses nothing.
- **S6** Every stage change adds an entry to the deal's timeline, such as "Moved from Proposal to Negotiation". Creating a deal doesn't. These entries can't be edited or deleted.
- **S7** A deal is late when it's open and its expected close date is before today. A deal due today isn't late.
- **S8** Expected revenue is value times probability, rounded to the nearest cent for each deal. Totals for the whole board count open deals only.

### Pipeline

- **P1** Six columns in stage order, holding every deal. Each card shows name, organization, value, probability and close date, with a "Late" label when it applies.
- **P2** A card can be dropped anywhere in any column, including an empty one, and stays there after a refresh. Moving it within a column changes only its place.
- **P3** The top of the board shows the open deals' total value and expected revenue. Each column shows its own count, value and expected revenue. All of them change as soon as the card lands.
- **P4** Each column has an "Add deal" button that opens the form at that stage.
- **P5** A deal that arrives by any route other than dragging goes to the top of its column.
- **P6** Clicking a card opens the deal's page. Dragging doesn't.

### Activities and follow-ups

- **A1** "Log activity" on a contact's or deal's page adds a note, call or email. An activity belongs to a contact, a deal or both.
- **A2** Logged from a deal, it also links to the deal's main contact, so it shows in that person's timeline. This can be cleared in the form.
- **A3** Timelines run newest first by when things happened. That time can't be in the future.
- **A4** Logged activities can be edited, deleted (after asking) and, if they have a follow-up date, marked done or not done.
- **A5** A follow-up is overdue when its date is before today and it isn't done. Otherwise it's upcoming, and one due today says "Today".

### Deleting

- **D1** Deleting always asks first and says exactly what will happen, with counts, leaving out any part that's zero.
- **D2** Everything in one delete happens together, or none of it does.

| Deleting | Kept and unlinked | Deleted with it |
| --- | --- | --- |
| Organization | Its contacts and deals | Nothing |
| Contact | Their deals, and activities that also belong to a deal | Activities linked only to them |
| Deal | Activities that also belong to a contact | Activities linked only to it, and its stage history |

Example: "Delete Priya Shah? 2 deals will be kept with no main contact. 3 activities will be deleted. This can't be undone."

### Dashboard

- **B1** Four headline figures: open pipeline, expected revenue, revenue won this month (with the number of deals), and overdue follow-ups.
- **B2** A line chart of revenue won and a bar chart of deals won, each month for the last 12, including this one. Deals count in the month of their close date, and months with none show zero.
- **B3** A sales funnel: the total value of deals that reached New, Qualified, Proposal, Negotiation and Won. It covers all deals. A deal counts at its current stage and every stage before it. A lost deal counts up to the stage it was lost from.
- **B4** The open pipeline by stage: value and expected revenue for each open stage.
- **B5** Follow-ups not yet done: overdue first, then upcoming, soonest first. Each shows its description, date and linked contact or deal, and can be marked done there, with a short chance to undo.
- **B6** The 10 most recent activities, stage changes included, each linking to its record.
- **B7** Figures are up to date whenever the dashboard is opened or returned to.

### Data commands

- **C1** `npm run dev` starts everything and opens the app in the browser. On the first run it installs what's missing, creates the database and fills it with sample data.
- **C2** `npm run seed` replaces all data with the sample data. `npm run empty` removes all data. An empty app stays empty after a restart.
- **C3** Both first save a dated copy of the database in `data/backups/` and print where it is. Both work while the app is running; refresh the page to see the result.
- **C4** Sample data: about 25 organizations across 8 or more industries, 60 contacts, 50 deals and 120 activities. It covers every status and stage, wins in each of the last 12 months, some losses, deals due in the months ahead, 4 or 5 late deals, and follow-ups both overdue and due soon. All names are made up, emails use `example.com` and phone numbers use 555-01xx.

### Not included

Sign-in or several users, dark mode, phone layouts, AI, integrations, other currencies, further reports, tags or custom fields, custom stages, import and export.

## Design: how it looks

### Brand in use

| Use | Color |
| --- | --- |
| Page background | `#F0F4F5` |
| Panels, cards, tables | White, 12px corners, soft shadow, no outline |
| Main text | Midnight `#073B4C` |
| Quieter text | `#4A6B78` |
| Side menu | Midnight background, Sea Mist `#CDD8DB` text, selected item in Sea Green with Midnight text |
| Main button | Sea Green with Midnight text, one per screen or dialog |
| Delete button | `#C42348` with white text |
| Late and overdue | Raspberry icon, `#C42348` text on `#FDE8ED` |
| Links | `#0E7090` |
| Pipeline column background | `#E4EBED` |

| Stage | Marker and chart color | Small text |
| --- | --- | --- |
| New | Sea Green `#06D6A0` | `#04785A` |
| Qualified | Marigold `#FFC145` | `#8A5A00` |
| Proposal | Coral `#F78C6B` | `#B0451F` |
| Negotiation | Cerulean `#118AB2` | `#0E7090` |
| Won | Midnight `#073B4C` | `#073B4C` |
| Lost | Gray `#7F969F` | `#4A6B78` |

- The small-text shades all reach at least 4.5 to 1 on white and on the page background.
- A stage label is its name in Midnight next to a dot of its color. Contact statuses look the same: Lead in Marigold, Qualified in Cerulean, Customer in Sea Green.
- **Fonts**: Instrument Sans for headings and body, JetBrains Mono for money, percentages, counts and dates. Instrument Serif appears once, for the line under the dashboard's heading. All three are bundled with the app.
- **Avoid**: borders on one edge, lines across the top of the page, gradient fills. Table rows are separated by spacing and a light fill on hover.
- **Logo**: the brand has none, so the side menu shows "Accountable" in Instrument Sans.
- **Money**: `$12,500`, with cents only when there are some. Headline figures and chart axes may shorten to `$1.2M`, with the full figure on hover.
- **Dates**: `Mar 14, 2027`; "Today", "Tomorrow" and "3 days overdue" for follow-ups.
- **Wording**: plain and short. "Add deal", "Save", "Delete". No jargon and no exclamation marks.

### Screens

Designed for 1440 by 900, and usable down to 1024 wide. The side menu is 220px wide.

| Address | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Table, record page |
| `/contacts`, `/contacts/:id` | Table, record page |
| `/deals`, `/deals/:id` | Table, record page |
| `/pipeline` | Board |

**Dashboard**

```
Good morning
Here is how sales are going.                     (Instrument Serif)

[Open pipeline] [Expected revenue] [Won this month] [Overdue follow-ups]

[Revenue won, 12 months: line          ] [Follow-ups                   ]
[                                      ] [ overdue, then upcoming      ]

[Sales funnel       ] [Open pipeline by stage ] [Deals won, 12 months: bar]

[Recent activity                                                       ]
```

- The headline figures and follow-ups come first because the owner needs them at a glance.
- The revenue line is Sea Green, 3px thick, with a flat pale fill below it. The deals-won bars are Marigold.
- The funnel is five centered bars that narrow by value, in stage colors, each labeled with its value and its share of New.
- The open pipeline shows one bar per open stage. Its full length is the value in a pale shade, and the solid part is expected revenue.
- Values are labeled directly or shown on hover and keyboard focus. Each chart has a text summary for screen readers.

**Tables**: heading and "Add" button, then the search box (and status filter), then the table in one white panel. Edit and delete are icon buttons with labels for screen readers, always visible.

**Record pages**: name and main facts at the top, with Edit and Delete. Details and linked records are on the left, and the timeline, with "Log activity", on the right. An organization shows its contacts and deals instead of a timeline.

**Pipeline**: totals above the board. Columns share the width, scroll up and down on their own, and scroll sideways on narrow windows. A dragged card lifts slightly and its landing place is marked.

**Forms**: a panel slides in from the right for adding and editing. The cursor starts in the first field, Enter saves (except in notes and descriptions) and Escape closes, asking first if there are unsaved changes. Errors show beside their fields.

**No records**: each screen says what belongs there and offers the button to add it, such as "No deals yet. Add your first deal." The dashboard keeps its layout, with $0 figures and a short message in each chart's place.

## Design: how it works

### Overview

```
Browser  ->  Vite, 127.0.0.1:5173  ->  /api  ->  FastAPI, 127.0.0.1:8000  ->  data/accountable.db
```

Both servers accept connections only from this computer. The browser uses one address, with Vite passing `/api` requests on, so no cross-site access is allowed or needed. The backend also checks the `Host` header, because there's no sign-in.

```
package.json            npm scripts, frontend workspace
pyproject.toml, uv.lock
scripts/dev.mjs         installs what's missing, starts both servers, opens the browser
backend/app/
  main.py               app setup, start-up, error responses
  config.py             database path, today's date
  db.py                 tables, connections
  schemas.py            request and response models, validation
  stages.py             stage names, probabilities and rules
  routes/               organizations, contacts, deals, activities, dashboard
  services/             deals (stage changes, order), deletion, dashboard figures
  sample_data.py
  manage.py             seed and empty commands
backend/tests/
frontend/src/
  api/                  typed requests and data hooks
  components/           table, form panel, confirm dialog, timeline, pickers, labels
  pages/                one per screen
  lib/                  money, dates, stages
  theme.css             brand colors and fonts
e2e/
data/                   database and backups, ignored by git
```

### Libraries

| Job | Library |
| --- | --- |
| Screens and addresses | React Router |
| Loading, saving and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`core` and `sortable`) |
| Styling | Tailwind CSS |
| Dialogs, form panels, menus, pickers | shadcn/ui |
| Forms | React Hook Form with Zod |
| Icons | Lucide |
| Fonts | Fontsource packages |
| Running both servers | concurrently |

### Data

All ids are whole numbers. Money is stored in whole cents. Dates are the computer's local dates; times are stored in UTC and shown in local time. Every record also has `created_at` and `updated_at`.

| Table | Columns |
| --- | --- |
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `organization_id`, `status` |
| `deals` | `name`, `organization_id`, `contact_id`, `stage`, `value_cents`, `probability`, `expected_close_date`, `closed_date`, `lost_from`, `position` |
| `activities` | `type` (note, call, email, stage_change), `contact_id`, `deal_id`, `description`, `occurred_at`, `follow_up_date`, `done`, `from_stage`, `to_stage` |
| `app_state` | One row, written when the database is first set up |

- **Close date**: people see one close date. It's kept in two columns so that S5 works: `closed_date` when the deal is won or lost, `expected_close_date` when it's open. The API reads and writes a single `close_date`, using the column that fits the deal's stage.
- **`lost_from`**: set when a deal moves to Lost and cleared when it leaves. It's the stage the deal was in, or Negotiation if it was Won. For a deal created as Lost, it's New.
- **`position`**: the card's place in its column, from 0 at the top. A move renumbers the affected columns in the same transaction.
- **Database checks**: valid stages, statuses and types; value and probability ranges; every activity has a contact or a deal. Linked id columns are indexed.
- **First start**: with no `app_state` row, the backend creates the tables and adds the sample data and the row in one transaction. `npm run empty` keeps the row, which is how the app stays empty.
- **Seed and empty** clear the rows and leave the file in place, because Windows won't delete a file that's in use. Backups use SQLite's own backup function, which is safe while the app is running.

### API

JSON under `/api`. Changing a record sends only the fields that changed.

| Request | Purpose |
| --- | --- |
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | List all, add |
| `GET`, `PATCH`, `DELETE` the same with `/{id}` | Read with linked records, change, delete |
| `GET` the same with `/{id}/delete-impact` | Counts for the confirmation |
| `POST /deals/{id}/move` | `{stage, position}`: drop a card, returns the changed deal |
| `GET /activities?contact_id=` or `?deal_id=` | A timeline |
| `POST /activities`, `PATCH`, `DELETE /activities/{id}` | Log, change or mark done, delete |
| `GET /dashboard` | All the dashboard's figures and lists |
| `GET /health` | Used by the start-up script and tests |

- Lists return every record, and the browser searches, sorts and pages them. That's quick at this size and keeps the API small.
- Deals include `expected_cents` and `is_late`, worked out by the backend.
- When a change includes a new stage, the backend applies S1 to S6 in one place, `services/deals.py`. A probability or close date sent with it is used instead of the usual one, within S2 and S4.
- Errors: 404 for a missing record, 422 for invalid input with a message for each field, and 409 for an attempt to change a stage-change entry. An unexpected error returns a plain message, with details in the log.

### In the browser

- After any save, the affected lists, record pages and dashboard are fetched again.
- A dropped card moves, and the totals change, before the backend replies. The backend's answer then replaces the estimate, or the card goes back if the save failed. Moves are sent one at a time, in order.
- Stage probabilities and the expected revenue formula exist in both Python and TypeScript, because the form and board respond instantly. Tests on both sides check the same set of examples.

## Testing

`npm test` runs all three sets and fails if any test fails. Tests use a temporary database and ports 5174 and 8001, so they can run beside the real app. The setting `ACCOUNTABLE_TODAY` fixes the date for them.

| Set | Covers |
| --- | --- |
| pytest | Stage rules, card order, expected revenue and rounding, funnel, monthly totals, late and overdue at their edges, deletion and its counts, validation, first start, seed, empty and backups |
| Vitest | Money and date display, search, sorting, status filter, form behavior, totals after a move |
| Playwright | Every section and action, start to finish: adding, finding, editing and deleting each record; dragging between and within columns, then refreshing; follow-ups; dashboard changes after a win; every screen with no records; data kept after a restart. Any error in the browser's console fails the test |

Speed (G3) is checked with a database of the stated size.

### Meeting the success criteria

| Intent criterion | Requirements | Checked by |
| --- | --- | --- |
| 1. Starts with one command | C1, C4 | Playwright, and by hand from a fresh copy |
| 2. Add, find, sort, edit, delete, keep | G2, T1-T4, R1-R3, D1-D2, C2-C3 | pytest, Vitest, Playwright |
| 3. Status filter, linked records | T5, R4-R6 | Vitest, Playwright |
| 4. Pipeline | P1-P6, S1-S5, S7-S8 | pytest, Vitest, Playwright |
| 5. Timelines and follow-ups | A1-A5, S6, B5 | pytest, Playwright |
| 6. Dashboard matches the data | B1-B7 | pytest, Playwright |
| 7. Look and brand | How it looks, G5 | Each screen checked by eye against the brand skill |
| 8. Used end to end in a real browser | All | A full run-through by hand with the console open |
