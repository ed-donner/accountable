# Spec: the Accountable MVP

The requirements and design for the MVP described in `docs/intent.md`, built with the technology in `docs/TECH_STACK.md` and the brand skill. The intent says what we want and why. This says exactly how it behaves and how it's put together.

D1 to D6 are the decisions and R1 to R10 are the requirements, so plans, tests and reviews can point to them. SC1 to SC11 are the success criteria in the intent. An ID never changes: a new item takes the next number.

## Concerns

None are open. These were raised and settled on Dec 30, 2026.

### Decisions

- **D1. Close date of a reopened deal:** when a won or lost deal goes back to an open stage, it gets back the expected close date it had before it closed. Dragging a card to Won by mistake and back again then does no harm. If that date has passed, the deal shows as late. A contact who became a customer stays a customer.
- **D2. Reset and start-empty commands:** both ask first, and only go ahead if you type `yes`, because they delete the salesperson's own data.
- **D3. Follow-ups have no text of their own:** an activity keeps one description, and the box asks "What happened, and what's next?" so the dashboard can say what to do. A separate "Next step" field was considered and left out.
- **D4. What the sales funnel counts:** deals that are open now or closed in the last 12 months, with a lost deal counted up to the stage it was in when it was lost.
- **D5. Six stages, five brand colors:** the four open stages take the brand's first four colors in order (Sea Green, Marigold, Coral, Cerulean), Won is Midnight, Lost is gray, and Raspberry is kept for late and overdue. Sea Green for Won was considered and left out, because it departs from the brand's order.
- **D6. Small text on Cerulean and Raspberry:** white on the exact brand colors has a contrast of 3.96 and 3.62 to 1, below the 4.5 that the usual accessibility standard (WCAG AA) asks for. Charts, icons and shapes use the exact colors, and slightly darker shades go behind or are used for small text.

### Good to know

- **The first start needs more than one command's worth of setup.** Node.js and uv must be installed, and the first `npm run dev` downloads the app's libraries, so it needs the internet once. After that, Accountable works offline.
- **Follow-ups more than 7 days away aren't listed on the dashboard,** as the intent says. The follow-ups panel shows how many there are, so they aren't forgotten.
- **Sample data ages.** Its dates are set around the day it's created, so after a few weeks most sample follow-ups are overdue. `npm run seed` makes it fresh.
- **Marigold and Coral look alike side by side,** so a stage is always shown with its name, never by color alone.
- **`docs/TECH_STACK.md` lists three commands.** This spec adds a fourth, `npm run clear`, to start empty.
- **Fonts are settled** (open question in the intent). All three are free to include, so they ship inside the app and nothing is fetched from Google.

## Requirements

### R1. Records

Fields marked * are required. Everything else can be left empty.

| Record | Fields |
|---|---|
| Organization | name*, website, industry, notes |
| Contact | name*, status* (Lead, Qualified, Customer; starts as Lead), email, phone, job title, organization |
| Deal | name*, stage* (starts as New), value*, probability, close date, organization, main contact |
| Activity | type* (Note, Call, Email), description*, when it happened* (starts as now), follow-up date, done |

- An activity belongs to one contact or one deal, never both.
- Value is in US dollars, zero or more. Typing `12500`, `12,500` or `$12,500.50` all work.
- Probability is a whole number from 0 to 100. Won is always 100 and Lost is always 0, so it can only be edited on an open deal.
- An email has to look like an email address. A website without `https://` gets it added, and only web addresses are accepted.
- A date needs its year in full. Typing `26` isn't taken as 2026 or as the year 26: a message beside the field asks for the year.
- "When it happened" can't be in the future. Something still to do is a follow-up.
- Two records can have the same name.
- Choosing a main contact fills in the deal's organization if it's empty.

### R2. How deals behave

These rules are the same whether a deal is changed on the board or in a form.

| When | Then |
|---|---|
| A deal changes stage | Its probability becomes the new stage's usual one: New 5%, Qualified 20%, Proposal 40%, Negotiation 70%, Won 100%, Lost 0%. "Moved from Proposal to Negotiation" is added to its timeline. |
| It moves to Won or Lost | Its close date becomes today. The date can be edited, but not emptied or set to a future date. |
| It's won | Its main contact becomes a customer. |
| It's already won, and gets a different main contact | They become a customer too. |
| It moves back to an open stage | Its close date goes back to the expected one it had before. A main contact who became a customer stays one. |
| It's added straight into Won or Lost | The same as moving there, without a timeline entry. |
| Its probability is set by hand | It's kept until the stage changes. |

- A deal is **late** when it's open and its close date is before today. A deal with no close date is never late.
- **Expected revenue** is value times probability, added up over open deals.
- Stage entries in a timeline are a record of what happened, so they can't be edited or deleted. They go when the deal goes.

### R3. Deleting

Deleting always asks first and says what will happen, with the real names and numbers:

| Deleting | The message says |
|---|---|
| An organization | Its 3 contacts and 2 deals stay, with no organization. |
| A contact | Their 2 deals stay, with no main contact. Their 5 activities are deleted, including 1 open follow-up. |
| A deal | Its 6 activities are deleted, and its value no longer counts in the dashboard's figures. |
| An activity | It's removed from the timeline, along with its follow-up if it has one. |

### R4. Tables

Organizations, Contacts and Deals each have a table with a search box, an Add button, sortable headings, and Edit and Delete on every row. Clicking a row opens the record.

| Table | Columns | Search looks in | Starts sorted by |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Open deals | name, industry, website | name |
| Contacts | Name, Status, Job title, Organization, Email, Phone | all columns | name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | name, organization, main contact, stage | close date, latest first |

- Search finds part of a word, ignores capitals and updates as you type.
- Clicking a heading sorts up, then down. Stages and statuses sort in their own order, not alphabetically. Empty values come last.
- Contacts has a status filter: All, Lead, Qualified, Customer, each with its count.
- 50 rows to a page, with the number of matching records shown.
- Going back from a record returns to the table with the same search, filter, sort and page.
- Late deals carry a "Late" tag beside the close date.

### R5. Record pages

- **Organization:** its details, its contacts and its deals. Contacts and deals can be added from here, already linked.
- **Contact:** their details, organization, deals and timeline.
- **Deal:** its details, organization, main contact and timeline.

**The timeline** is newest first. A contact's timeline also includes the entries of every deal where they're the main contact now, each labelled with the deal's name and linked to it.

**Logging an activity** happens in a box that's always open at the top of the timeline: choose Note, Call or Email, fill in one box that asks "What happened, and what's next?", and pick a follow-up date if there is one (Tomorrow, In 3 days, In a week, or a date). When it happened is already set to now. One click saves it. This is how a call with a follow-up is logged in under 30 seconds. Leaving the screen with something typed in the box asks first.

Activities can be edited, deleted, and their follow-up marked done or not done, in the timeline. A follow-up in another year says so, such as "Wed, Mar 15, 2028", unless it's in the next 7 days.

### R6. Pipeline

- Six columns, one per stage. Each column shows its number of deals, total value and expected revenue. The top of the board shows the total value and expected revenue of open deals only.
- The Won and Lost columns hold deals closed in the last 90 days and are headed "Won, last 90 days" and "Lost, last 90 days".
- A card shows the deal's name, organization, value, probability and close date, with a "Late" tag if it's late. Clicking it opens the deal.
- A card can be dropped anywhere in any column and stays there. A deal that's added, or changes stage in a form, goes to the top of its column.
- Figures change the moment a card is dropped. If the change can't be saved, the card goes back and a message says so.
- Each column has an Add deal button that starts the form at that stage.
- Cards can also be moved with the keyboard.

### R7. Dashboard

The figures always match the records, and they're up to date each time the dashboard opens.

| Panel | What it shows |
|---|---|
| Four headline figures | Open pipeline (value and number of deals). Expected revenue. Won this month (revenue and number of deals, with last month's revenue beside it). Follow-ups (number overdue, and due in the next 7 days). |
| Revenue won this month | Line chart, and the first chart on the dashboard: this month's revenue adding up day by day, from the 1st to today. Each deal won is a point with its name and value, so the line shows what the month is made of. It ends at the same figure as Won this month. |
| Revenue won by month | Bar chart: revenue won each month, for this month and the 11 before it. |
| Deals won by month | Line chart: number of deals won each month, over the same 12 months. |
| Open pipeline | One bar per open stage: total value, with the expected revenue marked within it. Links to the board. |
| Sales funnel | Total value of the deals that reached each stage, from New to Won. |
| Follow-ups | Overdue first, oldest at the top, then those due from today to 7 days from now. Each shows its description, its contact or deal, and when it's due ("3 days overdue", "Today", "Sat, Jan 2"). Ticking one marks it done and offers Undo. The last line gives the number due later. |
| Recent activity | The latest 10 activities and stage changes, each linked to its contact or deal. |

On the Revenue won this month chart:

- Its title names the month, such as "Revenue won in December". The rest of the month is left empty, because it hasn't happened yet.
- Two or more deals won on the same day share one point.
- Names are shown where there's room. Hovering over any day shows its deals and the total so far.
- When nothing has been won yet this month, the line stays at zero and the panel says "No deals won yet this month".

The funnel counts deals that are open now, or that closed in the same 12 months as the monthly charts:

- An open deal has reached its current stage and every stage before it.
- A won deal has reached every stage.
- A lost deal has reached the stage it was in when it was lost, and every stage before that.

So the funnel's Won figure always equals the total of the Revenue won by month chart.

### R8. Empty, loading and error states

- With no data, every screen still makes sense: it says what will appear there and offers the button that adds the first record.
- A search with no matches says so and offers to clear the search.
- A field with a problem says what's wrong beside it, and nothing already typed is lost.
- If the app can't reach its data, a message says so, with a Try again button. What was already on screen stays, with the message above it.
- A link to a deleted record says it no longer exists and links back to the table.

### R9. Data and commands

| Command | What it does |
|---|---|
| `npm run dev` | Installs anything missing, starts Accountable and prints the address to open. |
| `npm run seed` | Deletes everything and puts the sample data back. |
| `npm run clear` | Deletes everything and leaves Accountable empty. |
| `npm test` | Runs all the tests, on a database of their own. |

- `seed` and `clear` say how many records they'll delete, and only go ahead if you type `yes`. Adding `-- --yes` skips the question, for tests and scripts. If they can't ask and the flag is missing, they stop and change nothing.
- The first time Accountable starts, it creates its database with the sample data. After `npm run clear` the database still exists, only empty, so the sample data doesn't come back at the next start.

**Sample data:** about 25 organizations across 8 industries, 60 contacts at every status, 80 deals and 200 activities, for a company that sells services to other businesses. Deals are worth $2,000 to $100,000. Dates are set around today, so whatever day it's created there are deals won in each of the 12 months (this one included), deals lost, deals due in the months ahead, 3 or 4 late deals, and follow-ups both overdue and due this week. All people and companies are invented, with `example.com` addresses.

### R10. Quality

- **Speed:** with 2,000 contacts, 500 organizations and 1,000 deals, every screen shows its data within 1 second, and search, sorting and dropping a card respond within 0.2 seconds.
- **Offline:** once installed, nothing is loaded from the internet.
- **Private:** the app only accepts connections from the computer it runs on.
- **Accessible:** everything works with the keyboard, focus is always visible, text meets 4.5 to 1 contrast, and color is never the only signal.
- **Browser:** the current Google Chrome, on screens 1280 pixels wide or more, with no errors in the console.

## Design

### Look and feel

The brand skill has the final say. This is how it applies here.

**Fonts:** Instrument Sans for headings, labels and text. JetBrains Mono for money, percentages, counts and chart figures. Instrument Serif in one place only, a short line at the top of the dashboard. All three come from Fontsource packages.

**Surfaces:** page `#F0F4F5`, with white panels that have rounded corners and no outline. No borders on one edge, and gradients used sparingly if at all.

**Colors:**

| Use | Color |
|---|---|
| Main text | Midnight `#073B4C` |
| Quieter text, such as labels and dates | `#4A6B78` |
| Main button and current section | Sea Green `#06D6A0` with Midnight text |
| Links | dark Cerulean `#0F779A` |
| Late and overdue tags, and delete buttons | dark Raspberry `#D91342` with white text |
| Outline of form fields | `#6F8894` |
| Keyboard focus | Cerulean `#118AB2` ring |

| Stage | Color | Contact status |
|---|---|---|
| New | Sea Green `#06D6A0` | Lead |
| Qualified | Marigold `#FFC145` | Qualified |
| Proposal | Coral `#F78C6B` | |
| Negotiation | Cerulean `#118AB2` | |
| Won | Midnight `#073B4C` | Customer |
| Lost | Gray `#78909B` | |

- A stage or status is shown as a colored dot beside its name in Midnight text.
- A stage has the same color everywhere. The three charts of revenue and deals won use Won's Midnight.
- Every color is defined once, by purpose, so dark mode can be added later without touching each screen.

**Charts:** each has a title that says what it shows, one vertical scale and light grid lines. Exact figures appear on hover. Bars for stages carry their name and value as text, because Sea Green, Marigold and Coral are pale on white. The current month is labelled "so far". Months shorten to one letter when there isn't room for three.

**Words and numbers:** plain business English with short labels, and no exclamation marks. Buttons say what they do: "Add deal", "Log call", "Delete contact". Money is `$12,500`, with cents only when there are some, and `$12.5K` only on chart scales. Dates are `Dec 30, 2026`. Changes save with a brief message, such as "Deal saved".

### Layout

- Navigation on the left with the name Accountable and the five sections in order: Dashboard, Organizations, Contacts, Deals, Pipeline. It's plain text on the page background, with the current section in a Sea Green pill.
- Adding and editing happen in a dialog over the current screen, with the required fields first. Enter saves and Escape closes. If something has been typed, closing asks first.
- The dashboard puts the headline figures first. Below them, follow-ups are on the left and the charts on the right, so both are visible on a laptop screen without scrolling.

| Address | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/12` | Table, record |
| `/contacts`, `/contacts/34` | Table, record |
| `/deals`, `/deals/56` | Table, record |
| `/pipeline` | Board |

### The chosen design

Agreed on Dec 31, 2026. The app follows `docs/mockups/mockup-4-combined.html`, shown in `mockup-4-combined-dashboard.png` and `mockup-4-combined-pipeline.png` beside it. It joins the dashboard from mockup 2 (Planner) with the board from mockup 3 (One screen). Where a mockup and this spec differ, the spec wins.

**Dashboard, from mockup 2.** It's built around the day, so it answers "what needs doing?" as well as "how are sales going?".

- The four headline figures sit straight on the page, without panels.
- Follow-ups read like a diary page: today's date in large figures, a strip from today to 7 days from now with a dot for each follow-up due, then the follow-ups grouped under Overdue, Today, Tomorrow and each later date.
- The charts beside it run in this order: Revenue won this month, Open pipeline, then Revenue won by month next to Deals won by month.
- Open pipeline is a row of blocks, one per open stage. A wider block is worth more, and the solid part, filled from the bottom, is expected revenue.
- The funnel is a stack of centered bars. It sits below, next to recent activity.

**Change asked for:** the first chart is now a line chart of the latest month's revenue. Open pipeline moved to second place, and the funnel moved down to make room.

**Board, from mockup 3.** It's compact, so it shows the most deals at once.

- Each column is a panel tinted with its stage's color, with its figures at the top and Add deal below them.
- A card has three short lines: name, organization, then value, probability and close date. The Late tag sits beside the name.
- Columns scroll on their own, so the headings stay in view. On narrower screens the close date drops to a line of its own.

Mockup 1 (Flow) and the rest of mockups 2 and 3 stay in `docs/mockups/` as a record of what was considered.

### How it's built

```
Browser: React app  ->  /api  ->  FastAPI  ->  SQLAlchemy Core  ->  SQLite file
frontend/                         backend/                          data/accountable.db
```

- **The backend owns the rules.** Everything under "How deals behave" lives in one place there, used by both the forms and the board, so the two can't disagree. Each change is saved completely or not at all.
- **The dashboard's figures are calculated in the backend,** from the records, each time they're asked for. No totals are stored.
- **The tables load all their rows and search, sort and page in the browser.** At these sizes that's quick, and search feels instant.
- **The board works out its figures from its cards in the browser,** so they change on the drop, and the backend confirms the change.
- **"Today"** is the computer's local date and comes from one function, which the tests can set.

| Job | Library |
|---|---|
| Pages and addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | `@hello-pangea/dnd`, made for boards of cards in columns, with keyboard support |
| Dialogs and menus | Radix UI |
| Forms | React Hook Form |
| Styling | CSS Modules, with the brand's colors as CSS variables |
| Database changes between versions | Alembic, so an update never loses the salesperson's data |

### Data

Every table also has `id`, `created_at` and `updated_at`. Times are stored in UTC and shown in local time.

| Table | Columns |
|---|---|
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `status`, `organization_id` |
| `deals` | `name`, `stage`, `value_cents`, `probability`, `expected_close_date`, `closed_date`, `last_open_stage`, `position`, `organization_id`, `main_contact_id` |
| `activities` | `type` (note, call, email or stage change), `description`, `happened_at`, `follow_up_date`, `follow_up_done`, `contact_id`, `deal_id` |

- **Two close dates:** the app shows one Close date. For an open deal it's `expected_close_date`, and for a won or lost one it's `closed_date`. Keeping both is what lets a reopened deal get its old date back.
- **`last_open_stage`** is the open stage a deal is in, or was last in. The funnel uses it for lost deals. A deal added straight into Won or Lost has New.
- **`position`** is the card's place in its column.
- **Value is stored in cents,** as a whole number, so totals are exact.
- **The database enforces the links itself.** Deleting an organization or contact empties the link on what stays, deleting a contact or deal deletes its activities, and an activity must have a contact or a deal, but not both.

### API

All addresses start with `/api`, and data is JSON.

| Address | Does |
|---|---|
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | List, add |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Open with its linked records, edit, delete |
| `GET` `/contacts/{id}/timeline`, `/deals/{id}/timeline` | The timeline, newest first |
| `POST` `/activities` and `PATCH`, `DELETE` `/activities/{id}` | Log, edit, mark done, delete |
| `GET` `/pipeline` | The board's columns and cards |
| `POST` `/deals/{id}/move` | Move a card: the new stage, and the card it was dropped above (none means the end of the column) |
| `GET` `/dashboard` | All the dashboard's figures |

- A problem with a field comes back with the field's name and a message fit to show beside it.
- Moving a card names the card below it instead of a number, so the hidden older deals in Won and Lost can't put it in the wrong place.

### Room to grow

- **Sign-in and sharing:** every read and write goes through the backend, which is where an owner and a permission check would be added.
- **Shared database:** SQLAlchemy Core and Alembic work with Supabase's PostgreSQL as well as SQLite, and nothing relies on SQLite alone. "Today" would then need each person's time zone.
- **ERP:** each area has its own folder in the backend and the frontend, so a new one, such as invoices, sits beside the others and links to the same organizations and deals.

## Not included

Everything listed under "Not in the MVP" in the intent. Also left out, to keep this version focused: a history of edits to records, undo for anything except marking a follow-up done, a warning about duplicate names, and adding an organization or contact from inside the deal form.
