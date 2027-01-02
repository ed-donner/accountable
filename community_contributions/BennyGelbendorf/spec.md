# Spec: the Accountable MVP

This turns `docs/intent.md` into requirements and a design. The stack is in `docs/TECH_STACK.md`.

## Concerns

### Decided

The project owner agreed each of these on 2026-12-27.

1. **The reset command can destroy real data.** `npm run seed` erases everything, there is no backup feature, and the owner will keep real customers here. *Decided:* if the database holds any records the owner added, the command says how many and asks for a typed "yes". Otherwise it runs straight away.
2. **Clearing sample data can affect the owner's own records.** *Decided:* a sample record the owner has edited is still a sample record, and is removed. The owner's own records are kept and unlinked from removed ones. A note the owner logged on a sample record goes with it if nothing else holds it, and the confirmation gives the number.
3. **Deleting a deal that has a main contact.** The intent keeps an activity while a contact or deal is left to hold it. *Decided:* the deal's notes, calls and emails move to the main contact. Its stage-change entries are deleted, because they mean nothing without the deal.
4. **Stage-change entries can't be edited or deleted.** The intent says activities can be, but these are a record the app writes itself. *Decided:* read-only.
5. **Reopening a won or lost deal.** Closing replaces the expected close date with today's, so a card dropped in Won by mistake would lose its date. *Decided:* the app remembers the expected date and restores it when the deal moves back to an open stage.
6. **Probabilities for each stage.** The intent gives none. *Decided:* New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
7. **What the funnel counts.** *Decided:* open deals plus those won or lost in the last 12 months. A lost deal counts up to the stage it was lost from.

### Brand points

8. **Six stages, five brand colors.** The fifth color, Raspberry, is also the alert color, so using it for Won would make good news look like a problem. *Decided:* the first four stages use the brand order, Won is Midnight, Lost is grey, and Raspberry is kept for late and overdue.
9. **White text on two brand colors is hard to read when small.** White on Cerulean has a contrast of 3.96:1 and on Raspberry 3.62:1; the usual minimum for small text is 4.5:1. *Decided:* white goes on them only in large bold text, and small text uses darker shades (see Look and feel).
10. **There is no logo.** `assets/accountable.jpg` is an illustration. *Decided:* the name set in Instrument Sans.

### Worth knowing

11. **Setup needs more than one command the first time.** Node.js and uv must be installed first, and the first start needs the internet to download packages. After that, `npm run dev` is the only command, and it works offline.
12. **Sample data ages.** Its dates are set relative to the day it is created, so after a few weeks many deals look late. `npm run seed` refreshes it.

## Requirements

### Records

Only the fields marked * are required. Names don't have to be unique.

| Record | Fields |
|---|---|
| Organization | Name*, website, industry, notes |
| Contact | Name*, email, phone, job title, organization, status* (Lead, Qualified, Customer; starts as Lead) |
| Deal | Name*, organization, main contact, stage* (starts as New), value in US dollars, probability* (0 to 100%), close date |
| Activity | Type* (Note, Call, Email), the one contact or deal it is logged on*, description*, when it happened* (starts as now), follow-up date, done |

- **R1.** Text is trimmed, and a blank name is refused. Emails and websites must be valid if given. A website without `http://` or `https://` gets `https://`; no other kind of link is accepted. Values can't be negative. Dates can't be before 2000, so a year typed with two digits is refused.
- **R2.** A deal with no value counts as $0 in totals and shows "No value".
- **R3.** Choosing a main contact fills in the deal's organization if it is empty, unless the same edit sets it to none. In the form, an organization filled in this way follows the contact until another is chosen. The two aren't forced to match.
- **R4.** "Done" applies only to an activity with a follow-up date. Removing the date clears it, and so does changing it to another date.

### Deals and stages

- **R5.** The stages, in order, are New, Qualified, Proposal, Negotiation, Won and Lost. The first four are open.
- **R6.** When the stage changes, the probability becomes the new stage's usual one. A probability set by hand stays until the next stage change. In the edit form, changing the stage updates the probability field, which can then be changed before saving. Won is always 100% and Lost always 0%.
- **R7.** Moving to Won or Lost sets the close date to today, unless the same edit gives another date. A closed deal must have a close date. Reopening it restores the expected date it had before, including one changed in the same edit that closed it, or leaves the date empty if it had none.
- **R8.** A deal created as Won or Lost uses the close date entered, or today.
- **R9.** Every stage change, from the board or a form, adds an entry such as "Moved from Proposal to Negotiation". Creating a deal, or moving it within its column, adds none.
- **R10.** A deal is late when it is open and its close date is before today. A deal due today isn't late.
- **R11.** Expected revenue is value times probability. The board and dashboard totals add up open deals only. The Won column's expected revenue equals its value, and the Lost column's is $0.

"Today" is always the date on the owner's computer.

### Deleting

- **R12.** Deleting always asks first, names the record and gives the number of linked records affected, for example "Its 3 contacts and 2 deals will be kept, without an organization."

| Deleting | What happens to the rest |
|---|---|
| Organization | Contacts and deals are kept, with no organization |
| Contact | Deals are kept, with no main contact. Activities logged on the contact are deleted; those logged on its deals stay with the deals |
| Deal | Organization and contact are kept. Notes, calls and emails move to the main contact, or are deleted if there is none. Stage-change entries are deleted |
| Activity | Nothing else changes |

### Tables: Organizations, Contacts, Deals

- **R13.** Each has a search box, sortable headings, an Add button, and Edit and Delete on each row. Clicking a name opens the record.
- **R14.** Search is case-insensitive, filters as you type, and looks at the text columns, including the linked organization and contact names.
- **R15.** Sorting goes by meaning: stages in pipeline order, money and dates by value, empty cells last in both directions.
- **R16.** Contacts can be filtered by status (All, Lead, Qualified, Customer), together with the search.

| Table | Columns |
|---|---|
| Organizations | Name, industry, website, contacts (count), open deals (count), open value |
| Contacts | Name, job title, organization, email, phone, status |
| Deals | Name, organization, main contact, stage, value, probability, close date |

### Record pages

- **R17.** Organization: details, notes, its contacts and its deals.
- **R18.** Contact: details, organization, deals and timeline. The timeline has everything logged on the contact, plus everything in the timelines of deals where they are the main contact, labelled with the deal and linked to it.
- **R19.** Deal: details, organization, main contact and timeline. A late deal is marked.
- **R20.** Timelines run newest first. From a contact or deal you can log an activity, edit or delete it, and mark its follow-up done or not done.
- **R21.** Every record page has Edit and Delete.

### Pipeline

- **R22.** One column per stage. A card shows the deal's name, organization, value, probability and close date, and is marked if late. Clicking it opens the deal.
- **R23.** A card can be dropped anywhere in any column, and its place is kept after a refresh and a restart. Cards can also be moved with the keyboard.
- **R24.** The board shows the total value and expected revenue of open deals. Each column shows its number of deals, value and expected revenue. All of them change as soon as a card is dropped. If saving fails, the card and figures go back and a message says so.
- **R25.** Each column has an Add button that opens the deal form at that stage. New deals, and deals whose stage was changed in a form, go to the top of their column.

### Dashboard

- **R26. Headline figures:** open pipeline, expected revenue, revenue won this month (compared with last month), and overdue follow-ups.
- **R27. Revenue won:** line chart by month, for the last 12 months including this one.
- **R28. Deals won:** bar chart of the count, over the same months. A deal counts in the month of its close date, and months with no wins show as zero.
- **R29. Open pipeline:** value and expected revenue for each open stage.
- **R30. Sales funnel:** the value that reached New, Qualified, Proposal, Negotiation and Won. A deal counts in its current stage and every one before it; a lost deal counts up to the stage it was lost from, or New if it was created as Lost. It covers open deals and those closed in the last 12 months.
- **R31. Follow-ups:** everything not done, overdue first, then by date. It shows the first 8 and a "Show all" control. Each links to its record and can be marked done there. One due today is "Due today", not overdue.
- **R32. Recent activity:** the latest 10 entries that have already happened, including stage changes, each linked to its record.
- **R33.** Chart tooltips give exact figures. The dashboard is up to date each time it is opened or the window regains focus.

### Data

- **R34.** A new database is filled with sample data: about 25 organizations in at least 6 industries, 60 contacts, 70 deals and 150 activities. It covers every status and stage, wins in most of the last 12 months, open deals closing over the next 3 months, 3 to 6 late deals, and follow-ups both overdue and upcoming. The same names and amounts appear each time; dates are relative to today.
- **R35.** "Clear sample data" sits at the bottom of the navigation while any sample records remain. It confirms with counts, then follows the same rules as deleting. Sample data never comes back on restart.
- **R36.** `npm run seed` replaces everything with the sample data (see concern 1).
- **R37.** Every screen has an empty state that says what goes there and offers to add the first record. Charts with no data say so.
- **R38.** `docs/STATUS.md` explains how to start the app, reset it (with a warning that this erases the owner's data), find the database file, and back it up or restore it by copying that file while the app is stopped.

### Quality

- **R39.** With 500 of each record, every screen is ready within 1 second on an ordinary laptop, and search keeps up with typing.
- **R40.** It works in current Google Chrome at 1280 × 720 and larger, with no console errors and no requests to the internet.
- **R41.** Everything can be used from the keyboard with a visible focus. Color is never the only signal: stages, statuses and late deals also have a label.

### Not included

Everything listed as "Not in the MVP" in the intent, including sign-in, dark mode, phone layouts and import or export.

## Design

### How it fits together

`npm run dev` starts FastAPI on `127.0.0.1:8000` and Vite on `127.0.0.1:8009`, and prints the address to open. Vite passes `/api` to the backend. Both accept connections only from this computer. Before starting, a small Node script installs the npm packages if they are missing; `uv run` does the same for Python.

The backend owns every rule about data (stages, dates, deleting, dashboard figures). The frontend shows results and works out only what must change instantly: search, sort, and the board's totals.

### Database

SQLite through SQLAlchemy Core, in `data/accountable.db`, which git ignores. The `ACCOUNTABLE_DB` environment variable points tests at their own file. Foreign keys are switched on, and each change is one transaction. It uses SQLite's default journal, not WAL, so copying one file while the app is stopped is a complete backup.

| Table | Columns |
|---|---|
| `organizations` | id, name, website, industry, notes, is_sample, created_at |
| `contacts` | id, name, email, phone, job_title, organization_id, status, is_sample, created_at |
| `deals` | id, name, organization_id, contact_id, stage, value_cents, probability, close_date, expected_close_date, lost_from_stage, position, is_sample, created_at |
| `activities` | id, type, contact_id, deal_id, description, occurred_at, follow_up_date, done, is_sample, created_at |
| `app_meta` | key, value |

- `type` is `note`, `call`, `email` or `stage_change`. Exactly one of `contact_id` and `deal_id` is set, enforced by a check constraint.
- Money is whole cents, so totals are exact. It is shown as `$48,000`, with cents only when there are some.
- `expected_close_date` holds the date to restore on reopening. It is set when an open deal closes and cleared when it reopens. Moving between Won and Lost leaves it alone.
- `lost_from_stage` is the last open stage before the deal was lost, including when it passed through Won. It is cleared on reopening.
- `position` orders cards within a stage. A move renumbers the affected columns in the same transaction.
- `app_meta` records that sample data was loaded, so an emptied database is never refilled.
- `occurred_at` and `created_at` are stored in UTC and shown in local time. Close and follow-up dates are plain dates.

A contact's timeline is a query, not a copy, so it follows the deal if its main contact changes.

### API

JSON under `/api`. Lists return every record, which is fine at this scale, with linked names and counts included.

| Endpoint | Purpose |
|---|---|
| `GET, POST /organizations`, `/contacts`, `/deals` | List, create |
| `GET, PATCH, DELETE /organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Read with linked records, change, delete |
| `GET /{records}/{id}/delete-impact` | Counts for the delete confirmation |
| `POST /deals/{id}/move` | `{stage, before_deal_id}`; null means the end of the column |
| `GET /contacts/{id}/timeline`, `/deals/{id}/timeline` | Timeline entries |
| `POST /activities`, `PATCH, DELETE /activities/{id}` | Log, change, mark done, delete |
| `GET /dashboard` | All dashboard figures and lists |
| `GET /sample-data`, `POST /sample-data/clear` | Counts for the confirmation; clear |

- Invalid input returns 422 with a message for each field, shown beside it. A missing record returns 404, and changing a stage-change entry returns 409.
- Deals include `is_late`, worked out by the backend.
- There is no CORS access, and changes must be sent as JSON, so other websites open in the browser can't alter the data.

### Frontend

React and TypeScript with these libraries:

| Need | Library |
|---|---|
| Pages and links | React Router |
| Loading, saving and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Forms | React Hook Form |
| Charts | Recharts |
| Drag and drop, with keyboard support | `@hello-pangea/dnd` |
| Dialogs and menus | Radix UI |
| Styles, with brand colors as named tokens | Tailwind CSS |
| Fonts, bundled so they work offline | Fontsource |

| Address | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Table, record |
| `/contacts`, `/contacts/:id` | Table, record |
| `/deals`, `/deals/:id` | Table, record |
| `/pipeline` | Board |

A fixed navigation on the left lists the five sections. Adding and editing use a dialog over the current screen, with the cursor in the first field. Clicking outside a form with unsaved changes doesn't close it. A short message confirms each save or delete. Loading shows placeholders in the shape of the content, and a failed load offers "Try again". An unknown address or deleted record gets a page with a link back.

### Look and feel

From the brand skill. The dashboard and pipeline follow the chosen mockup below.

**Chosen mockup:** the project owner picked mockup 3, "Color", on 2026-12-27: `docs/mockups/3-color.html`, with `3-color-dashboard.png` and `3-color-pipeline.png`. The owner asked for one change, now in the mockup: the sales funnel is drawn as a real funnel.

- **Navigation:** a rounded Sea Green panel on the left, with the current section in Midnight.
- **Dashboard, top to bottom:** the open pipeline as the largest figure, with the other three headline figures beside it; a band of the four open stages, each as wide as its value, with its deals and expected revenue underneath; revenue won and deals won; follow-ups and recent activity; the sales funnel.
- **Sales funnel:** centered, from New at the top to Won at the bottom. Each stage is as wide at the top as the value that reached it, and narrows to the width of the next. The name and value are written inside, or beside the shape when it is too narrow to hold them.
- **Pipeline:** six equal columns. Each has a solid heading in the stage color with its name, value and an Add button, then its count and expected revenue on a light tint. Cards are white, with the value first.
- **Stages with no value:** a stage in the band keeps enough width to show its name and value, even at $0.

**Type:** Instrument Sans for headings and body. JetBrains Mono for money, percentages, dates and counts. Instrument Serif for one accent line on the dashboard and in empty states.

**Surfaces:** page `#F0F4F5`, with white, rounded panels and no outlines. No borders on one edge of a panel, no line along the top of the page, and no decorative gradients.

**Color:**

| Use | Fill | Text on it | Shade for small text on white |
|---|---|---|---|
| Main buttons | Midnight `#073B4C` | White | `#073B4C` |
| New | Sea Green `#06D6A0` | Midnight | `#04745A` |
| Qualified | Marigold `#FFC145` | Midnight | `#8A5A00` |
| Proposal | Coral `#F78C6B` | Midnight | `#A8432A` |
| Negotiation, links, information | Cerulean `#118AB2` | White, large and bold only | `#0D6F90` |
| Won | Midnight `#073B4C` | White | `#073B4C` |
| Lost | Grey `#4A6B78` | White | `#4A6B78` |
| Late, overdue, delete | Raspberry `#EF476F` | White, large and bold only | `#C2264C` |

- Body text is Midnight, and secondary text is `#4A6B78`. Every shade in the last column has a contrast of at least 5:1 on both white and the page background.
- Small labels with white text on Cerulean or Raspberry use the darker shade as the fill.
- A stage has the same color everywhere: board, tables, funnel and charts.
- Contact statuses: Lead is Marigold, Qualified is Cerulean, Customer is Sea Green.
- The revenue line is Cerulean, and the deals-won bars are Sea Green.

**Words:** plain business English, short labels, no exclamation marks. Buttons say what they do: "Add deal", "Mark done", "Delete contact". Money always shows its currency.

## How we'll check it

`npm test` runs all three kinds of test, each with its own database.

- **Backend (pytest):** every rule in R1 to R12, dashboard figures against a small data set worked out by hand, month and "today" boundaries, clearing, seeding and restarting.
- **Frontend (Vitest):** search, sort and filter, board totals, forms and their errors, money and date formats, empty states.
- **End to end (Playwright, in Chrome):** the journeys below, failing on any console error or outside request.

| Success criterion in the intent | Requirements | Proof |
|---|---|---|
| 1. Starts with one command | R34, R38, R40 | End to end, and a start from a fresh clone |
| 2. Add, find, sort, edit, delete, keep, reset | R1, R12 to R15, R36 | Backend and end to end, including a restart |
| 3. Status filter and linked records | R16 to R19 | End to end |
| 4. Pipeline | R5 to R11, R22 to R25 | Backend, and end to end with a real drag |
| 5. Activities and follow-ups | R4, R9, R18, R20, R31 | Backend and end to end |
| 6. Dashboard figures | R26 to R33 | Backend, and end to end after winning a deal |
| 7. Looks sharp and on brand | R41, Look and feel | Screenshots compared with the chosen mockup |
| 8. Used by a person | All | Every section used by hand in Chrome |
| 9. Clear sample data, empty screens | R35, R37 | Backend and end to end, including a restart |

R39 is checked with a generated database of 500 of each record.
