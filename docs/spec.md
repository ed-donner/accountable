# Spec: Accountable

What Accountable is and does, as it stands today. Each change, in `docs/changes/<branch name>/`, updates this spec to describe the product as it will be once the change is merged. The stack is in `docs/TECH_STACK.md`, the look in the brand skill (`.claude/skills/brand/SKILL.md`).

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It feels sharp, modern and professional, and is a pleasure to use.

It has five sections: the dashboard, organizations, contacts, deals and the pipeline. From any contact or deal you can log activities and follow-ups, and every change of stage is recorded by itself.

## Users and scope

One salesperson, on their own laptop or desktop, in a browser, every day. The rest of the sales team joins later. No other systems are involved. Light mode by default, with a dark mode to switch to, and a desktop layout of 1280 pixels wide or more.

Not in the product yet: sign-in, user accounts or several users; a layout for phones; following the device's own light or dark setting; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making it available beyond the computer it runs on.

## Running it

- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.

## Records

All money is in US dollars, stored as whole dollars. Dates follow the computer's local time zone, and "today" means the local date. Stages, statuses and activity types are stored and sent as lowercase keys (`proposal`, `lead`, `call`), and the frontend shows them as labels.

### Organization

A company we do business with. It has many contacts and many deals.

| Field | Rules |
| --- | --- |
| name | Required |
| website | Optional. Shown as a link in the table and on the detail page, with `https://` added if it has no `http://` or `https://` |
| industry | Optional free text, suggested from industries already used |
| notes | Optional, multi-line |

### Contact

A person we deal with. A lead is a contact with the lead status, so there's no separate list of leads.

| Field | Rules |
| --- | --- |
| name | Required |
| email | Optional, must look like an email address |
| phone | Optional |
| job title | Optional |
| organization | Optional, so a lone lead can be added quickly |
| status | Lead, Qualified or Customer. Default Lead |

Status is set by hand, except that when a deal moves to Won, its main contact's status becomes Customer. Reopening the deal later leaves them a customer.

### Deal

A potential sale.

| Field | Rules |
| --- | --- |
| name | Required |
| organization | Required |
| main contact | Optional. Any contact can be chosen; the picker lists the organization's contacts first |
| stage | New, Qualified, Proposal, Negotiation, Won or Lost. Default New |
| value | Required, whole US dollars, from $0 to $1 trillion |
| probability | 0 to 100 percent. Default is the stage's usual probability |
| close date | Required. The expected close date while the deal is open, the actual one once it's closed. Default 30 days from today for a new open deal |
| position | Its place in its pipeline column. Managed by the app |

Usual probability by stage: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

- **Open** stages are New, Qualified, Proposal and Negotiation. **Closed** stages are Won and Lost.
- **Expected revenue** of a deal is its value times its probability.
- **Late:** an open deal whose close date is before today.
- **Changing stage**, by dragging a card or by editing the deal:
  - records a stage change (from, to, when)
  - sets probability to the new stage's usual probability, even if it was set by hand
  - on moving to Won or Lost, sets the close date to today. It can be edited afterwards, and revenue won counts in the month of that date
  - on moving to Won, makes the main contact a customer
  - when made by editing, puts the deal at the top of its new column
- Editing a deal's probability by hand without changing its stage keeps the new value.
- A new deal goes to the top of its column.
- **Reopening** a closed deal, by moving it from Won or Lost back to an open stage, gives it that stage's usual probability. Its close date is kept and becomes the expected close date again, so the deal may show as late at once.

### Activity

Something that happened, or needs to happen, with a contact or deal.

| Field | Rules |
| --- | --- |
| type | Note, Call or Email |
| linked to | Exactly one contact or one deal: the record it was logged from |
| description | Required, multi-line |
| happened at | Date and time. Default now |
| follow-up date | Optional date |
| done | Only for activities with a follow-up. Default not done. An activity with no follow-up date is never done, so removing the follow-up date clears it |

- **Overdue follow-up:** not done, and its follow-up date is before today.
- **Upcoming follow-up:** not done, and due from today through 7 days from today.

### Stage change

Recorded by the app whenever a deal changes stage: the deal, the stage it moved from, the stage it moved to, and when. Stage changes are not activities: they can't be edited or deleted by hand, and they go when their deal is deleted. A deal created straight into a stage records no stage change.

### Deleting

Deleting always asks first. The confirmation names the record and says what happens to the linked records, with counts:

- **Organization with deals:** it can't be deleted. The dialog says "Acme has 3 deals. Move or delete them before deleting Acme." and offers only Close.
- **Organization with no deals:** "Delete Acme? Its 4 contacts will be kept, with no organization."
- **Contact:** "Delete Jane Doe? Their 6 activities will be deleted. Their 2 deals will be kept, with no main contact." Only the activities logged on the contact are deleted; activities logged on their deals stay with the deals.
- **Deal:** "Delete Acme renewal? Its 5 activities and its stage history will be deleted."
- **Activity:** "Delete this call?"

## Timelines

A timeline lists activities and stage changes, newest first by when they happened.

- **Deal timeline:** activities logged on the deal and its stage changes.
- **Contact timeline:** activities logged on the contact, plus the activities and stage changes of every deal where they are the main contact. An entry from a deal shows the deal's name as a link. If a deal's main contact changes, the deal's entries move to the new contact's timeline.

Each activity entry shows an icon for its type, its description, when it happened, and its follow-up date with a done checkbox if it has one, marked "Overdue" when it is. It has Edit and Delete. A stage change entry reads "Moved from Proposal to Negotiation" with a small chip in each stage's color, and has no actions.

## Screens

A slim Midnight icon rail on the left links to the five sections. Each page has a heading with its main actions on the right, such as "New deal".

### Light and dark mode

- At the bottom of the icon rail, on every page, a toggle switches between light and dark mode. It shows a moon in light mode and a sun in dark mode, and is named "Switch to dark mode" or "Switch to light mode" for the keyboard and screen readers.
- Light mode is the default. The choice is kept in the browser, so it's still there after a refresh and after a restart. It isn't saved with the data, so `npm run seed` leaves it alone.
- A page opens straight in the chosen mode, with no flash of the other one.
- The whole app follows the mode: every section, charts, dialogs, menus, pickers, tooltips and short confirmations.

### Dashboard (`/`)

The landing page: how sales are going at a glance. Its heading shows today's date and a "New deal" button.

At the top, a Midnight summary band holds four figures and the pipeline-by-stage bars:

| Figure | Definition |
| --- | --- |
| Revenue won this month | Value of deals won with a close date this month, with the change from last month |
| Open pipeline | Total value of open deals, with how many there are |
| Expected revenue | Sum of open deals' expected revenue |
| Win rate | Won ÷ (won + lost), for deals closed in the last 12 months, with both counts. "–" when none have closed |

Charts, all over the last 12 months ending with the current month:

- **Revenue won (line chart):** value of deals won in each month, as a Sea Green line with a light area fill under it, and the current month's value labeled on the line.
- **Deals won and lost (bar chart):** count of deals won (Sea Green) and lost (Sea Mist) in each month, side by side. The axis stops at the busiest month.
- **Sales funnel (pipeline visual):** for each stage from New to Won, the value of deals that reached it, as a classic funnel: centered bands narrowing from top to bottom in the stage colors, joined by faint tapers, with the stage name on the left and the value and share kept from the stage before on the right. Each band has a tooltip on hover. A deal reached a stage if its current stage, or any stage in its history, is that stage or later in the order New, Qualified, Proposal, Negotiation, Won. A lost deal counts up to the furthest stage it reached before Lost.
- **Expected revenue by open stage (in the summary band):** one horizontal bar per open stage, labeled with the stage and its expected revenue. Negotiation's bar is Sea Mist here, since Midnight doesn't show on the band. Clicking it opens the pipeline.

Lists:

- **Follow-ups:** a tall column on the right, overdue first (oldest first, on a faint Raspberry tint, with "3d late" in Raspberry), then "Next 7 days" (soonest first, with "Today" for today). Each shows the type icon, the description, the contact or deal it's on (as a link), the date, and a checkbox to mark it done. When it's marked done it leaves the list. An empty list says "No follow-ups due this week."
- **Recent activity:** the 10 newest timeline entries across all records, activities and stage changes, as a table with What, On (a link to the record) and When ("Just now", "2 hours ago", "Yesterday" or "Mar 4").

Every figure is worked out by the backend from the data on each visit, so it always matches the data.

### Organizations (`/organizations`, `/organizations/:id`)

Table columns: Name, Industry, Website, Contacts (count), Open deals (count), Open value. The detail page shows the organization's fields and notes, its contacts in a small table with "New contact", and its deals in a small table with their stage chips and "New deal". It has Edit and Delete.

### Contacts (`/contacts`, `/contacts/:id`)

Table columns: Name, Organization, Job title, Email, Phone, Status (chip). Above the table, a status filter with four options: All, Lead, Qualified, Customer, each with its count. The filter is kept in the address (`?status=lead`). The detail page shows the contact's fields, a link to their organization, their deals with "New deal", "Log activity", and their timeline. It has Edit and Delete.

### Deals (`/deals`, `/deals/:id`)

Table columns: Name, Organization, Main contact, Stage (chip), Value, Probability, Expected revenue, Close date. A late deal shows a Raspberry "Late" chip beside its close date. The detail page shows the deal's fields, links to its organization and contact, "Log activity", and its timeline. It has Edit and Delete.

### Pipeline (`/pipeline`)

- Six columns, one per stage, in order, Won and Lost included. Their headers sit together in a Midnight strip above the board: each shows the stage's color dot, name and deal count, a "+" button, the total value and the expected revenue.
- In the page heading: total value and expected revenue of all open deals, and "New deal".
- Each card shows a probability ring in the stage color with the percentage inside, the deal's name, organization, value and close date. A late card has a faint Raspberry tint, a "Late · 4d" chip under the organization and its close date in Raspberry. Clicking a card opens the deal.
- Drag a card to any place in any column. It stays exactly where it was dropped. Dragging it to Won or Lost closes the deal. Every figure on the board updates the moment the card lands, and the change is saved in the background. If the save fails, the card goes back and an error message shows. A later move that saved is kept.
- Cards can also be moved with the keyboard: Space picks up the focused card, the arrow keys move it, Space drops it and Escape cancels.
- Each column has a "+" button that opens the new deal form with the stage set to that column.
- The board scrolls sideways if the window is too narrow for six columns, and each column scrolls on its own. The board shows every closed deal, so after long use the Won and Lost columns get long.

### Tables

Every table has:

- a search box that matches any visible text column, case-insensitive, as you type
- sorting by clicking a column heading: first click ascending, second descending, with an arrow showing the direction
- a "New …" button that opens the form
- on each row, Edit and Delete in an actions menu at the end; clicking anywhere else on the row opens the record
- each record's name as a link, so the keyboard can open it too
- numbers and money right-aligned in JetBrains Mono
- an empty state for "no records" and another for "no matches"

Default sort: name ascending, except deals, which sort by close date ascending.

### Forms

Add and edit happen in a dialog over the current page. Required fields are marked. Errors show under the field when you try to save. If the save itself fails, its message shows inside the form and the dialog stays open. Saving closes the dialog, shows a short confirmation at the top center of the page ("Deal saved") and refreshes what's on screen. Escape or Cancel closes without saving, and focus goes back to what opened the dialog. Organization and contact pickers are selects you can type into to search. Optional pickers start with "No organization" or "No contact" to clear the choice.

The activity form has the type as a three-way switch (Note, Call, Email), the description, "happened at" (default now), and an optional follow-up date. When editing an activity with a follow-up, it also has "Follow-up done". It is always linked to the record it's opened from.

## Look and feel

The brand skill comes first, ahead of any general design guidance. These are its choices for this app.

### Type

- Instrument Sans for headings, labels and body text.
- JetBrains Mono for money, counts, percentages and dates in tables, cards and figures.
- Instrument Serif only for small accents, such as empty-state messages.
- Fonts are bundled with the app (the Fontsource packages), so it works without an internet connection.

### Color

- Page background `#F0F4F5`. Panels and cards are white, rounded (16 px for panels, 18 px for the Midnight bands, 12 px for cards), with no outline. A very soft shadow may separate cards from the page. No borders on one edge of a panel, and no line across the top of the page.
- Text in Midnight `#073B4C`, with a lighter Midnight for secondary text.
- Primary buttons in Sea Green with Midnight text. Destructive buttons in Raspberry with white text. Links and focus rings in Cerulean.
- Stage colors carry meaning, so they depart from the brand's usual order: New Cerulean, Qualified Marigold, Proposal Coral, Negotiation Midnight, Won Sea Green, Lost Sea Mist. Sea Green means "won" everywhere, including the revenue charts.
- Chips use the stage color as the fill, with the brand's text color for it (Midnight on Sea Green, Marigold, Coral and Sea Mist; white on Cerulean and Midnight).
- Contact status chips: Lead Cerulean, Qualified Marigold, Customer Sea Green.
- Raspberry only for late deals, overdue follow-ups, errors and delete.
- Sea Green and Marigold are too light for small text on white. Where they color text, a darker shade is used.
- Gradients sparingly: at most the soft area fill under the revenue line.
- Every color is defined once, as a named token. Each mode gives the tokens its own values, and the charts read the same tokens, so nothing sets a color of its own.

### Dark mode

Dark mode keeps the layout, type, shapes and stage meanings of light mode, and swaps the colors:

- Page background `#04232E`. Panels and cards are black, rounded the same way, with no outline and no shadow.
- Text in Sea Mist `#CDD8DB`, with a dimmer Sea Mist for secondary text.
- The Midnight bands and the icon rail stay Midnight `#073B4C`, so they still stand apart from the black panels.
- Negotiation's stage color becomes a lighter Midnight, so its chips, dots, rings and funnel band show on black. Its text stays white.
- Where Sea Green or Marigold color small text, a lighter shade is used, as the brand asks.
- Where Cerulean or Raspberry is a fill under white text, such as a chip or a Delete button, a deeper shade is used, so the text meets the contrast rule.
- Links and focus rings stay Cerulean, lightened where needed to meet the contrast rule.
- The faint Raspberry tint on late cards and overdue follow-ups, the area fill under the revenue line, chart grid lines, axis labels and tooltips, and the shade behind dialogs all have dark versions.

### Contrast

In dark mode, text meets WCAG AA: at least 4.5:1 against what's behind it, and 3:1 for large text, icons and focus rings. Light mode keeps today's colors, which fall short of this in a few places (Cerulean links, white text on Cerulean and Raspberry, secondary text).

### Mockup

The look follows mockup C, "Command center" (`docs/mockups/c-command.html` and its screenshot). The other two mockups (A Classic, B Editorial) are kept in `docs/mockups/` for reference only. Where this spec and the mockup differ, the spec wins; the mockup shows the look, not every detail. The mockups are in light mode only; dark mode follows the same layout with the colors above. From mockup C come:

- a slim icon rail instead of a full sidebar
- a dense layout with Midnight bands for the headline figures, on the dashboard and the pipeline
- a classic funnel shape
- follow-ups as a tall task column
- pipeline cards with a probability ring

### Layout

- The icon rail is 76 px wide and Midnight. The Accountable logo (a Sea Green rounded square with an "A") is at the top, then an icon with a small Sea Mist label for each section. The current section's icon sits on a Sea Green tile. The light/dark toggle sits at the bottom, as an icon in the same style.
- Midnight bands use Sea Mist for labels and white for figures. They're used only for the dashboard's summary and the pipeline's stage strip.
- The content area is a 12-column grid with 18 px gaps. The dashboard has:
  - the summary band across the top
  - then revenue won (5 columns), deals won and lost (4 columns) and follow-ups (3 columns, two rows tall)
  - then the sales funnel (4 columns) and recent activity (5 columns)
- Icons from Lucide, at one size and weight throughout.

### Tone

Short labels in plain business English. Sentence case. No exclamation marks. Money always shows its currency: "$48,500" in full, "$55K" or "$1.74M" where space is short. Dates as "Mar 4, 2026", with times as "Mar 4, 2:30 PM".

## Sample data

Created on first start when the database is new, and again by `npm run seed`, so every screen looks alive the first time. All dates are relative to the day it's created, so the dashboard looks current; if it's never reset, the sample data slowly ages. Names are invented, and none belong to real companies or people.

- 12 organizations across at least six industries, such as software, manufacturing, healthcare, retail, logistics and finance.
- 40 contacts: about 15 leads, 10 qualified and 15 customers. A few have no organization.
- 30 deals, between $5,000 and $250,000:
  - about 10 won and 5 lost, closed across the past 12 months, with at least one won in each of most months
  - about 15 open, spread across the four open stages, most closing in the next 3 months and 3 or 4 running late
  - each with a stage history that fits its current stage, so the funnel and timelines look real
- 80 activities on contacts and deals, over the past few months: about 8 with overdue follow-ups, about 8 with follow-ups due in the next 7 days, some done.

## Architecture

### Backend

- FastAPI app in `backend/`, using SQLAlchemy Core with a SQLite file. The file's path comes from the `ACCOUNTABLE_DB` environment variable, by default `data/accountable.db` (git-ignored). The tests set their own path.
- On start, it creates the tables and the sample data if the database is new.
- `npm run seed` deletes the data and creates the sample data again.
- Tables: `organizations`, `contacts`, `deals`, `activities`, `stage_changes`. Foreign keys are on. An activity has `contact_id` or `deal_id`, never both.
- All rules about stages, probabilities, close dates, customer status and deletes live in the backend, with unit tests. Stage changes from editing and from dragging go through one function.

### API

JSON under `/api`.

| Method and path | Does |
| --- | --- |
| `GET /api/health` | Reports that the API is up |
| `GET /api/organizations` | List, with contact count, open deal count and open value |
| `POST /api/organizations` | Create |
| `GET /api/organizations/{id}` | One, with its contacts and deals |
| `PUT /api/organizations/{id}` | Update |
| `DELETE /api/organizations/{id}` | Delete; 409 with a message if it has deals |
| `GET /api/contacts?status=` | `{items, counts}`: the list, optionally by status, with organization names, and the count for every status so the filter can show them all |
| `POST`, `GET`, `PUT`, `DELETE /api/contacts/{id}` | As above; `GET` includes organization, deals and counts for the delete message |
| `GET /api/contacts/{id}/timeline` | Contact timeline |
| `GET /api/deals` | List, with organization and contact names, expected revenue and late flag |
| `POST`, `GET`, `PUT`, `DELETE /api/deals/{id}` | As above; `PUT` applies the stage-change rules |
| `POST /api/deals/{id}/move` | Body `{stage, position}`: moves the card, applies the stage-change rules if the stage changed, renumbers both columns |
| `GET /api/deals/{id}/timeline` | Deal timeline |
| `POST /api/activities` | Create, on a contact or a deal |
| `PUT /api/activities/{id}`, `DELETE /api/activities/{id}` | Update (including marking done), delete |
| `GET /api/dashboard` | Every figure, chart series and list on the dashboard |

Errors return a JSON `detail` with a message the frontend can show as it is: 400 for invalid input or a broken rule, 404 for a record that doesn't exist, 409 for a refused delete.

### Frontend

React with TypeScript and Vite, in `frontend/`. Vite's dev server sends `/api` to the backend, on the port in `API_PORT` (default 8000). Libraries:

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

Colors are CSS custom properties in one file, with a second set of values for dark mode; Recharts reads them too. The mode is kept in `localStorage` and set on the page before React starts, so there is no flash. Dark mode needs no extra library.

The pipeline updates its own data at once when a card is dropped (an optimistic update), then saves. A drop first cancels any refresh of the board still under way, so the refresh can't put the card back.

### Commands

- `npm run dev` starts the backend (port 8000) and the frontend (port 5173) together.
- `npm test` runs the backend unit tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright Test with the installed Chrome). The end-to-end tests start their own servers on ports 8001 and 5174 with their own database, `data/e2e.db`.
- `npm run seed` resets the data to the sample data.
- `npm run check` runs every check and fails if any fails: Prettier and ESLint (recommended TypeScript, React Hooks and accessibility rules) for the frontend, ruff format and ruff check for the backend, a cyclomatic complexity of at most 15 per function (ESLint's `complexity`, ruff's C901), tsc and ty, gitleaks across every branch's history and the working tree (the git-ignored `.env` is allowed), then every test, with at least 80% line coverage from the backend and frontend unit tests.
- `npm run check:quick` runs the same checks without the end-to-end tests.
- `npm run format` fixes the formatting.

`docs/STATUS.md` explains how to install and run the app.

## Testing

- **Backend unit tests:** the stage-change rules, probability defaults and hand-set probabilities, close date on Won and Lost, customer status on Won, every delete rule, late and overdue logic, every dashboard figure against known data, the timelines' contents, the limits on input, and that data survives a restart.
- **Frontend unit tests:** money and date formatting (run west of UTC), table search and sort, pickers, form errors, delete messages, funnel geometry, the pipeline's column totals after a move, and every dark-mode text and background pair against the contrast rule.
- **End-to-end tests:** everything a salesperson does in a browser: landing on the dashboard with data, adding, searching, sorting, editing and deleting in each table, the status filter, the detail pages' links, dragging cards between and within columns and refreshing, a failed or overlapping move, adding a deal in a column, logging an activity and a follow-up and marking it done, the dashboard changing after a deal is won, the keyboard, and switching to dark mode and back, with the choice kept after a reload. Each also fails on any error in the browser console.
- **By eye:** before a change is called done, someone uses every section it touches in a real browser, in both modes, the way a salesperson would, compares it with the mockup and the brand, and checks the console. Passing tests is necessary, but it isn't enough.
