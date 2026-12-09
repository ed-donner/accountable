# Spec: the Accountable MVP

The requirements and design for the MVP described in `docs/intent.md`. The stack is in `docs/TECH_STACK.md`, the look in the brand skill (`.claude/skills/brand/SKILL.md`).

## Concerns

Each concern came with a proposed answer, and all of them were agreed for the MVP. The rest of this spec follows them.

1. **Stage colors.** There are six stages, the brand has five colors, and Raspberry means an alert. Proposed: New Cerulean, Qualified Marigold, Proposal Coral, Negotiation Midnight, Won Sea Green, Lost Sea Mist. Sea Green then means "won" everywhere, including the revenue charts, and Raspberry is kept for late deals and overdue follow-ups. This departs from the brand's usual order (Sea Green, Marigold, Coral, Cerulean) so that the colors carry meaning.
2. **Stage-change entries are not activities.** "Moved from Proposal to Negotiation" is recorded by the app, so it can't be edited or deleted, and it goes when its deal is deleted.
3. **A contact's timeline includes their deals.** It shows activities logged on the contact, plus the activities and stage changes of every deal where they are the main contact. If a deal's main contact changes, the deal's entries move to the new contact's timeline.
4. **Deleting a contact deletes only the activities logged on the contact.** Activities logged on their deals stay with the deals.
5. **Reopening a closed deal.** Moving a deal from Won or Lost back to an open stage takes that stage's usual probability. Its close date is kept and becomes the expected close date again, so the deal may show as late at once. Its main contact stays a customer.
6. **Won and Lost columns keep growing.** The board shows every closed deal. That's fine for the sample data, but after a year of use those columns get long. A later change could show only recent closed deals.
7. **Sample data dates are relative to the day it's created.** The sample data is built around the day `npm run seed` runs (or the first start), so the dashboard looks current. If it's never reset, the sample data slowly ages.

## Users and scope

One salesperson, on their own laptop or desktop, in a browser, every day. Light mode only, with a desktop layout of 1280 pixels wide or more. Everything the intent lists under "Not in the MVP" stays out.

## Records

All money is in US dollars, stored as whole dollars. Dates follow the computer's local time zone, and "today" means the local date.

### Organization

| Field | Rules |
| --- | --- |
| name | Required |
| website | Optional, shown as a link |
| industry | Optional free text, suggested from industries already used |
| notes | Optional, multi-line |

### Contact

| Field | Rules |
| --- | --- |
| name | Required |
| email | Optional, must look like an email address |
| phone | Optional |
| job title | Optional |
| organization | Optional |
| status | Lead, Qualified or Customer. Default Lead |

When a deal moves to Won, its main contact's status becomes Customer.

### Deal

| Field | Rules |
| --- | --- |
| name | Required |
| organization | Required |
| main contact | Optional. Any contact can be chosen; the picker lists the organization's contacts first |
| stage | New, Qualified, Proposal, Negotiation, Won or Lost. Default New |
| value | Required, whole US dollars, 0 or more |
| probability | 0 to 100 percent. Default is the stage's usual probability |
| close date | Required. Default 30 days from today for a new open deal |
| position | Its place in its pipeline column. Managed by the app |

Usual probability by stage: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

- **Open** stages are New, Qualified, Proposal and Negotiation. **Closed** stages are Won and Lost.
- **Expected revenue** of a deal is its value times its probability.
- **Late:** an open deal whose close date is before today.
- **Changing stage**, by dragging a card or by editing the deal:
  - records a stage change (from, to, when)
  - sets probability to the new stage's usual probability, even if it was set by hand
  - on moving to Won or Lost, sets the close date to today
  - on moving to Won, makes the main contact a customer
- Editing a deal's probability by hand without changing its stage keeps the new value.
- A new deal goes to the top of its column.

### Activity

| Field | Rules |
| --- | --- |
| type | Note, Call or Email |
| linked to | Exactly one contact or one deal: the record it was logged from |
| description | Required, multi-line |
| happened at | Date and time. Default now |
| follow-up date | Optional date |
| done | Only for activities with a follow-up. Default not done |

- **Overdue follow-up:** not done, and its follow-up date is before today.
- **Upcoming follow-up:** not done, and due from today through 7 days from today.

### Stage change

Recorded by the app whenever a deal changes stage: the deal, the stage it moved from, the stage it moved to, and when. It can't be edited or deleted by hand. A deal created straight into a stage records no stage change.

### Deleting

The confirmation names the record and says what happens to the linked records, with counts:

- **Organization with deals:** it can't be deleted. The dialog says "Acme has 3 deals. Move or delete them before deleting Acme." and offers only Close.
- **Organization with no deals:** "Delete Acme? Its 4 contacts will be kept, with no organization."
- **Contact:** "Delete Jane Doe? Their 6 activities will be deleted. Their 2 deals will be kept, with no main contact."
- **Deal:** "Delete Acme renewal? Its 5 activities and its stage history will be deleted."
- **Activity:** "Delete this call?"

## Timelines

A timeline lists activities and stage changes, newest first by when they happened.

- **Deal timeline:** activities logged on the deal and its stage changes.
- **Contact timeline:** activities logged on the contact, plus the activities and stage changes of every deal where they are the main contact. An entry from a deal shows the deal's name as a link.

Each activity entry shows an icon for its type, its description, when it happened, and its follow-up date with a done checkbox if it has one. It has Edit and Delete. A stage change entry reads "Moved from Proposal to Negotiation" with a small chip in each stage's color, and has no actions.

## Screens

A slim Midnight icon rail on the left links to the five sections. Each page has a heading with its main actions on the right, such as "New deal".

### Dashboard (`/`)

At the top, a Midnight summary band holds four figures and the pipeline-by-stage bars:

| Figure | Definition |
| --- | --- |
| Revenue won this month | Value of deals won with a close date this month, with the change from last month |
| Open pipeline | Total value of open deals, with how many there are |
| Expected revenue | Sum of open deals' expected revenue |
| Win rate | Won ÷ (won + lost), for deals closed in the last 12 months |

Charts, all over the last 12 months ending with the current month:

- **Revenue won (line chart):** value of deals won in each month, as a Sea Green line with a light area fill under it.
- **Deals won and lost (bar chart):** count of deals won (Sea Green) and lost (Sea Mist) in each month, side by side.
- **Sales funnel (pipeline visual):** for each stage from New to Won, the value of deals that reached it, as a classic funnel: centered bands narrowing from top to bottom in the stage colors, joined by faint tapers, with the stage name on the left and the value and share kept from the stage before on the right. A deal reached a stage if its current stage, or any stage in its history, is that stage or later in the order New, Qualified, Proposal, Negotiation, Won. A lost deal counts up to the furthest stage it reached before Lost.
- **Expected revenue by open stage (in the summary band):** one horizontal bar per open stage, labeled with the stage and its expected revenue. Negotiation's bar is Sea Mist here, since Midnight doesn't show on the band. Clicking it opens the pipeline.

Lists:

- **Follow-ups:** a tall column on the right, overdue first (oldest first, on a faint Raspberry tint, with "3d late" in Raspberry), then "Next 7 days" (soonest first). Each shows the type icon, the description, the contact or deal it's on (as a link), the date, and a checkbox to mark it done. When it's marked done it leaves the list. An empty list says "No follow-ups due this week."
- **Recent activity:** the 10 newest timeline entries across all records, activities and stage changes, as a table with What, On (a link to the record) and When.

Every figure is worked out by the backend from the data on each visit, so it always matches the data.

### Organizations (`/organizations`, `/organizations/:id`)

Table columns: Name, Industry, Website, Contacts (count), Open deals (count), Open value. The detail page shows the organization's fields and notes, its contacts in a small table, and its deals in a small table with their stage chips. It has Edit and Delete.

### Contacts (`/contacts`, `/contacts/:id`)

Table columns: Name, Organization, Job title, Email, Phone, Status (chip). Above the table, a status filter with four options: All, Lead, Qualified, Customer, each with its count. The filter is kept in the address (`?status=lead`). The detail page shows the contact's fields, a link to their organization, their deals, "Log activity", and their timeline.

### Deals (`/deals`, `/deals/:id`)

Table columns: Name, Organization, Main contact, Stage (chip), Value, Probability, Expected revenue, Close date. A late deal shows a Raspberry "Late" chip beside its close date. The detail page shows the deal's fields, links to its organization and contact, "Log activity", and its timeline.

### Pipeline (`/pipeline`)

- Six columns, one per stage, in order. Their headers sit together in a Midnight strip above the board: each shows the stage's color dot, name and deal count, a "+" button, the total value and the expected revenue.
- In the page heading: total value and expected revenue of all open deals.
- Each card shows a probability ring in the stage color with the percentage inside, the deal's name, organization, value and close date. A late card has a faint Raspberry tint, a "Late · 4d" chip under the organization and its close date in Raspberry. Clicking a card opens the deal.
- Drag a card to any place in any column. It stays exactly where it was dropped. Every figure on the board updates the moment the card lands, and the change is saved in the background. If the save fails, the card goes back and an error message shows.
- Each column has a "+" button that opens the new deal form with the stage set to that column.
- The board scrolls sideways if the window is too narrow for six columns, and each column scrolls on its own.

### Tables

Every table has:

- a search box that matches any visible text column, case-insensitive, as you type
- sorting by clicking a column heading: first click ascending, second descending, with an arrow showing the direction
- a "New …" button that opens the form
- on each row, Edit and Delete in an actions menu at the end; clicking anywhere else on the row opens the record
- numbers and money right-aligned in JetBrains Mono
- an empty state for "no records" and another for "no matches"

Default sort: name ascending, except deals, which sort by close date ascending.

### Forms

Add and edit happen in a dialog over the current page. Required fields are marked. Errors show under the field when you try to save. If the save itself fails, its message shows inside the form and the dialog stays open. Saving closes the dialog, shows a short confirmation at the top center of the page ("Deal saved") and refreshes what's on screen. Escape or Cancel closes without saving. Organization and contact pickers are selects you can type into to search. Optional pickers start with "No organization" or "No contact" to clear the choice.

The activity form has the type as a three-way switch (Note, Call, Email), the description, "happened at" (default now), and an optional follow-up date. It is always linked to the record it's opened from.

## Look and feel

The brand skill comes first. These are its choices for this app.

### Type

- Instrument Sans for headings, labels and body text.
- JetBrains Mono for money, counts, percentages and dates in tables, cards and figures.
- Instrument Serif only for small accents, such as empty-state messages.
- Fonts are bundled with the app (the Fontsource packages), so it works without an internet connection.

### Color

- Page background `#F0F4F5`. Panels and cards are white, rounded (16 px for panels, 18 px for the Midnight bands, 12 px for cards), with no outline. A very soft shadow may separate cards from the page. No borders on one edge of a panel, and no line across the top of the page.
- Text in Midnight `#073B4C`, with a lighter Midnight for secondary text.
- Primary buttons in Sea Green with Midnight text. Destructive buttons in Raspberry with white text. Links and focus rings in Cerulean.
- Stage colors as in Concern 1. Chips use the stage color as the fill, with the brand's text color for it (Midnight on Sea Green, Marigold, Coral and Sea Mist; white on Cerulean and Midnight).
- Contact status chips: Lead Cerulean, Qualified Marigold, Customer Sea Green.
- Raspberry only for late deals, overdue follow-ups, errors and delete.
- Sea Green and Marigold are too light for small text on white. Where they color text, a darker shade is used.
- Gradients sparingly: at most the soft area fill under the revenue line.

### Chosen mockup

Mockup C, "Command center" (`docs/mockups/c-command.html` and its screenshot), is the look to build. The other two (A Classic, B Editorial) stay in `docs/mockups/` for reference only. Where the spec and the mockup differ, the spec wins; the mockup shows the look, not every detail. What C brings:

- a slim icon rail instead of a full sidebar
- a dense layout with Midnight bands for the headline figures, on the dashboard and the pipeline
- a classic funnel shape
- follow-ups as a tall task column
- pipeline cards with a probability ring

### Layout

- The icon rail is 76 px wide and Midnight. The Accountable logo (a Sea Green rounded square with an "A") is at the top, then an icon with a small Sea Mist label for each section. The current section's icon sits on a Sea Green tile.
- Midnight bands use Sea Mist for labels and white for figures. They're used only for the dashboard's summary and the pipeline's stage strip.
- The content area is a 12-column grid with 18 px gaps. The dashboard has:
  - the summary band across the top
  - then revenue won (5 columns), deals won and lost (4 columns) and follow-ups (3 columns, two rows tall)
  - then the sales funnel (4 columns) and recent activity (5 columns)
- Icons from Lucide, at one size and weight throughout.

### Tone

Short labels in plain business English. Sentence case. No exclamation marks. Money always shows its currency: "$48,500" in full, "$1.2M" where space is short. Dates as "Mar 4, 2026", with times as "Mar 4, 2:30 PM".

## Sample data

Created on first start when the database is new, and again by `npm run seed`. All dates are relative to the day it's created. Names are invented, and none belong to real companies or people.

- 12 organizations across at least six industries, such as software, manufacturing, healthcare, retail, logistics and finance.
- 40 contacts: about 15 leads, 10 qualified and 15 customers. A few have no organization.
- 30 deals, between $5,000 and $250,000:
  - about 10 won and 5 lost, closed across the past 12 months, with at least one won in each of most months
  - about 15 open, spread across the four open stages, most closing in the next 3 months and 3 or 4 running late
  - each with a stage history that fits its current stage, so the funnel and timelines look real
- 80 activities on contacts and deals, over the past few months: about 8 with overdue follow-ups, about 8 with follow-ups due in the next 7 days, some done.

## Architecture

### Backend

- FastAPI app in `backend/`, using SQLAlchemy Core with a SQLite file. The file's path comes from an environment variable, by default `data/accountable.db` (git-ignored). The tests set their own path.
- On start, it creates the tables and the sample data if the database is new.
- `npm run seed` deletes the data and creates the sample data again.
- Tables: `organizations`, `contacts`, `deals`, `activities`, `stage_changes`. Foreign keys are on. An activity has `contact_id` or `deal_id`, never both.
- All rules about stages, probabilities, close dates, customer status and deletes live in the backend, with unit tests.

### API

JSON under `/api`.

| Method and path | Does |
| --- | --- |
| `GET /api/organizations` | List, with contact count, open deal count and open value |
| `POST /api/organizations` | Create |
| `GET /api/organizations/{id}` | One, with its contacts and deals |
| `PUT /api/organizations/{id}` | Update |
| `DELETE /api/organizations/{id}` | Delete; 409 with a message if it has deals |
| `GET /api/contacts?status=` | List, optionally by status, with organization name |
| `POST`, `GET`, `PUT`, `DELETE /api/contacts/{id}` | As above; `GET` includes organization, deals and counts for the delete message |
| `GET /api/contacts/{id}/timeline` | Contact timeline |
| `GET /api/deals` | List, with organization and contact names, expected revenue and late flag |
| `POST`, `GET`, `PUT`, `DELETE /api/deals/{id}` | As above; `PUT` applies the stage-change rules |
| `POST /api/deals/{id}/move` | Body `{stage, position}`: moves the card, applies the stage-change rules if the stage changed, renumbers both columns |
| `GET /api/deals/{id}/timeline` | Deal timeline |
| `POST /api/activities` | Create, on a contact or a deal |
| `PUT /api/activities/{id}`, `DELETE /api/activities/{id}` | Update (including marking done), delete |
| `GET /api/dashboard` | Every figure, chart series and list on the dashboard |

Errors return a JSON `detail` with a message the frontend can show as it is.

### Frontend

React with TypeScript and Vite, in `frontend/`. Vite's dev server sends `/api` to the backend. Libraries:

| Need | Library |
| --- | --- |
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables, search and sorting | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (with keyboard support) |
| Dialogs, menus, popovers | Radix UI primitives |
| Type-to-search pickers | cmdk, in a Radix popover |
| Short confirmations (toasts) | sonner |
| Icons | Lucide |
| Fonts | Fontsource |

The pipeline updates its own data at once when a card is dropped (an optimistic update), then saves.

### Commands

- `npm run dev` starts the backend and the frontend together and prints the address to open.
- `npm test` runs the frontend unit tests (Vitest), the backend unit tests (pytest) and the end-to-end tests (Playwright Test with the installed Chrome), which start the app on a test database of their own.
- `npm run seed` resets the data to the sample data.

`docs/STATUS.md` explains how to install and run the app.

## Testing

- **Backend unit tests:** the stage-change rules, probability defaults and hand-set probabilities, close date on Won and Lost, customer status on Won, every delete rule, late and overdue logic, every dashboard figure against known data, and the contact timeline's contents.
- **Frontend unit tests:** money and date formatting, table search and sort, and the pipeline's column totals after a move.
- **End-to-end tests:** one for each success criterion in the intent that a browser can check: landing on the dashboard with data, adding, searching, sorting, editing and deleting in each table, the status filter, the detail pages' links, dragging cards between and within columns and refreshing, adding a deal in a column, logging an activity and a follow-up and marking it done, and the dashboard changing after a deal is won. Each also checks the browser console has no errors.
- **By eye:** before the MVP is called done, someone uses every section in a real browser, compares it with the chosen mockup and the brand, and checks the console (success criterion 8).
