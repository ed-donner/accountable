# Spec: the Accountable MVP

This says what the MVP does and how it's designed. It builds on `docs/intent.md` (what and why) and `docs/TECH_STACK.md` (the stack).

## Concerns

### Decisions made

Settled before phase 1 of `docs/plan.md`, using the plan's suggested answers.

- **The design is mockup B, Current** (`docs/mockups/b-current.html`): a white sidebar, the open pipeline as one band of color, and solid column headings on the board. The dashboard follows its order, given under Screens.
- **Concerns 1 to 6 below are confirmed as written.**
- **The Won and Lost columns show every deal**, and each column scrolls by itself.
- **A deal added as Lost has no history, so the funnel counts it as reaching New only.**
- **When a stage and a close date or probability are saved together, what the user typed wins**, except that Won stays 100%, Lost stays 0% and a closed deal's date can't be in the future.

1. **The brand leaves two color questions open.**
   - **White text on Cerulean and Raspberry is hard to read when small.** Its contrast is 4.0 and 3.6, and WCAG AA (G5) asks for 4.5. Small white text goes on a darker shade of each instead.
   - **The brand has five colors for six stages.** Raspberry would be fifth, for Won, but it's also the alert color and would make a win look like a problem. Won uses Midnight, Lost uses gray, and Raspberry is kept for late, overdue and errors.
2. **The three assumptions in the intent are confirmed.** Only names are required, a contact's timeline includes the deals where they're the main contact, and a reopened deal keeps its close date. With the last one, a deal reopened a day or more after it closed shows as late immediately.
3. **"How much value reaches each stage" has several meanings.** Here, a deal counts in its current stage and every stage before it. A lost deal counts up to the stage it was lost from. The funnel covers all deals, whatever their date.
4. **The usual probabilities aren't in the intent.** The spec uses New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. Won and Lost are fixed, because any other figure would make expected revenue wrong.
5. **A follow-up has no text of its own.** The dashboard task shows the activity's description, so "Discussed pricing" may not say what to do next. A separate "next step" field would fix this, but it isn't in the intent, so it's left out.
6. **The empty start needs a command.** It's `npm run seed:empty`, now listed in `docs/TECH_STACK.md`.

### Risks

7. **Resetting can destroy real data.** `npm run seed` and `npm run seed:empty` erase everything without asking, as the intent describes. Before the week of real use, consider having them save a backup copy first.
8. **Sample data gets old.** Its dates are set relative to the day it's loaded, so after a few weeks most follow-ups are overdue. Run `npm run seed` shortly before a demo.
9. **There are no database migrations.** Changing the tables after a salesperson has entered real data would need a migration. Add a migration tool, such as Alembic, with the first such change.
10. **Six pipeline columns are tight on a small laptop.** They fit at 1280 pixels wide only with compact cards, as mockup B shows.
11. **The first start needs the internet** to download the packages, and needs Node.js and uv to be installed. After that the app works offline.

## Requirements

Success criteria (SC) refer to the numbered list in the intent.

### General

- **G1.** The app has five sections, always reachable from a sidebar: Dashboard, Organizations, Contacts, Deals and Pipeline. It opens on the Dashboard. (SC1)
- **G2.** Every record page has its own address, so refresh, back and forward work. An unknown address or deleted record shows a "not found" page with a way back.
- **G3.** Every change is saved in the database before the app reports it as saved. If saving fails, the app says so and keeps what the user typed. (SC2)
- **G4.** Every screen has loading, empty and error states. An error state offers a retry. An empty section explains itself and has a button to add the first record; a search or filter with no matches offers to clear it. (SC10)
- **G5.** Everything can be done with a keyboard, focus is always visible, and text and controls meet WCAG AA contrast. Color is never the only sign of a status.
- **G6.** The app supports current Google Chrome at 1280 pixels wide and up, in light mode.
- **G7.** With 500 of each kind of record, every screen is usable within 1 second, and searching, sorting and dragging show no visible delay on an ordinary laptop.
- **G8.** After the first start, nothing is loaded from the internet. Fonts and icons come with the app.

### Records

Names are required and can't be blank. Everything else is optional unless stated.

| Record | Fields |
| --- | --- |
| Organization | Name, website, industry, notes |
| Contact | Name, email, phone, job title, organization, status (Lead, Qualified or Customer; starts as Lead) |
| Deal | Name, organization, main contact, stage (starts as New), value in US dollars (starts as $0), probability, close date |
| Activity | Type (Note, Call or Email), one contact or one deal, description, when it happened (starts as now), follow-up date, done |

- **R1.** An email must look like an email address. A website may be typed without `https://`, and only `http` and `https` links can be opened.
- **R2.** A deal's value is zero or more, with up to two decimals. Probability is a whole number from 0 to 100.
- **R3.** An activity's type and time are required, and its time can't be in the future. "Done" only applies when there's a follow-up date.
- **R4.** Names don't have to be unique.
- **R5.** Choosing a main contact on a deal with no organization fills in the contact's organization. The two are allowed to differ.

### Tables: Organizations, Contacts and Deals

- **T1.** Each table has a search box, headings that sort on click (ascending, then descending), an add button, and edit and delete on each row. (SC2)
- **T2.** Search ignores case and matches any part of any text shown in the row.
- **T3.** Stages sort in pipeline order and statuses from Lead to Customer. Blank values always come last.
- **T4.** Contacts can be filtered by status, with a count beside each one. Search, sort and filter work together and survive a refresh. (SC3)
- **T5.** Clicking a record's name opens its page.

| Table | Columns | First sorted by |
| --- | --- | --- |
| Organizations | Name, industry, website, contacts, open deals, open value | Name |
| Contacts | Name, organization, job title, email, phone, status | Name |
| Deals | Name, organization, main contact, stage, value, probability, close date | Close date |

### Record pages

- **P1. Organization:** its details, contacts and deals, with buttons to add a contact or deal already linked to it.
- **P2. Contact:** their details, a link to their organization, their deals and their timeline.
- **P3. Deal:** its details, links to its organization and main contact, and its timeline. The stage can be changed here too.
- **P4.** Every record page has edit and delete. After deleting, the user returns to that table.

### Deals and stages

These rules apply wherever a stage changes: by dragging, on the deal's page or in its form.

- **D1.** A deal takes its new stage's usual probability. In the form, the user can then change it before saving. A probability set by hand is kept until the next stage change. (SC4)
- **D2.** Won is always 100% and Lost always 0%, and neither can be edited.
- **D3.** A deal moving to Won or Lost gets today as its close date. This can be edited, but a closed deal must have a close date, and it can't be in the future. (SC9)
- **D4.** A deal moving to Won makes its main contact a customer. Reopening the deal doesn't undo this. (SC9)
- **D5.** Reopening a deal keeps its close date and gives it the new stage's probability.
- **D6.** Each stage change adds a timeline entry such as "Moved from Proposal to Negotiation". These entries can't be edited or deleted, and creating a deal or moving it within a column doesn't add one. (SC5)
- **D7.** A deal created as Won or Lost follows D2 to D4, except that a close date the user enters is kept.
- **D8.** A deal is late when it's open and its close date is before today. Late deals carry a "Late" label with the number of days, in the table, on the card and on the deal's page. (SC4)
- **D9.** Expected revenue is value times probability, added up exactly and rounded only for display.

### Pipeline

- **L1.** Six columns, one per stage, in order. Each card shows the deal's name, organization, value, probability and close date. Clicking a card opens the deal. (SC4)
- **L2.** A card can be dropped anywhere in any column, and stays there after a refresh.
- **L3.** The board shows total value and expected revenue for open deals only. Each column shows its count, total value and expected revenue.
- **L4.** The card and figures update as soon as the card is dropped. If saving fails, they go back and a message says why.
- **L5.** Each column has an add button that opens the deal form with that stage chosen. New deals go to the top of their column.
- **L6.** A deal whose stage is changed elsewhere goes to the top of its new column.
- **L7.** Cards can be moved with the keyboard, and each move is announced to screen readers.

### Activities and follow-ups

- **A1.** An activity can be logged from any contact or deal page, and edited or deleted from its timeline. (SC5)
- **A2.** Timelines run newest first by when things happened, and mix activities with stage changes.
- **A3.** A contact's timeline includes entries from the deals where they're currently the main contact, each labeled with its deal.
- **A4.** A follow-up is overdue when its date is before today, and otherwise upcoming, with "Today" labeled. It can be marked done, or not done again, from the dashboard and the timeline.

### Dashboard

- **B1. Headline figures:** open pipeline, expected revenue, revenue won this month compared with last month, and deals won this month.
- **B2. Line chart:** revenue won for each of the last 12 months, including this one.
- **B3. Bar chart:** number of deals won for the same 12 months. Both use the close date of Won deals, and months with no wins show as zero.
- **B4. Sales funnel:** for each stage from New to Won, the value and number of deals that reached it, as concern 3 defines.
- **B5. Open pipeline:** the value and expected revenue in each open stage. This links to the Pipeline.
- **B6. Follow-ups:** all that aren't done, with overdue first and then by date. Each shows its description and its contact or deal, links to it, and can be marked done.
- **B7. Recent activity:** the 10 latest activities and stage changes, each linking to its record.
- **B8.** Every figure comes from the saved data and is up to date whenever the dashboard is opened, including after a change on another screen. (SC6)
- **B9.** Charts show exact figures on hover, and the same figures are available as text for screen readers.

### Deleting

Deleting always asks first, in a dialog that names the record and gives the real counts. For example: "Delete Northwind? Its 3 contacts and 2 deals will be kept, with no organization." There's no undo.

| Deleting | What's kept | What's deleted with it |
| --- | --- | --- |
| Organization | Its contacts and deals, with no organization | Nothing |
| Contact | Its deals, with no main contact, and those deals' activities | Activities logged on the contact |
| Deal | Its organization and contact | Its activities and stage changes |
| Activity | Its contact or deal | Its follow-up |

### Data and commands

- **C1.** `npm run dev` starts everything from a fresh copy of the repo and prints the address to open. If Node.js, uv or a free port is missing, it says so in plain words. (SC1)
- **C2.** A new database is filled with sample data once. Restarting never adds to it or changes it. (SC2)
- **C3.** `npm run seed` replaces all data with sample data. `npm run seed:empty` replaces it with nothing, and it stays empty after a restart. Both work whether or not the app is running, and an open page shows the result after a refresh. (SC2, SC10)
- **C4.** Sample data has about 25 organizations in at least 6 industries, 60 contacts, 50 deals and 120 activities. It has wins in each of the last 12 months, deals in every stage, 3 to 5 late deals, and follow-ups that are overdue, due today and upcoming. It obeys every rule above, uses invented companies and people, and uses `example.com` addresses.

## Design

### Architecture

```
Browser: React app -> /api -> FastAPI -> services -> SQLAlchemy Core -> SQLite file
```

- In development, Vite serves the frontend on port 5173 and passes `/api` to FastAPI on port 8000. Both listen only on this computer (`127.0.0.1`), because there's no sign-in.
- The rules live in the backend, in the services layer. Routes only check input and shape output. The frontend repeats a rule only to preview it, such as a form's probability or the totals after a drop.
- Database access stays in one layer and uses only features that SQLite and Postgres share, so moving to Supabase changes the connection and not the rules.

```
frontend/src/   api/  components/  features/{dashboard,organizations,contacts,deals,pipeline,activities}/
backend/        main.py  routes/  services/  db/  sample_data.py  tests/
e2e/            Playwright tests
scripts/        dev.mjs
data/           accountable.db (ignored by git)
```

`scripts/dev.mjs` uses only what comes with Node.js, so it can install missing packages and then start both servers. Stopping it stops both.

### Libraries

| Need | Choice |
| --- | --- |
| Pages and addresses | React Router |
| Fetching and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Forms and checking input | React Hook Form with Zod |
| Drag and drop | dnd-kit |
| Charts | Recharts |
| Dialogs, menus and pickers | Radix UI, styled with Tailwind CSS |
| Icons | Lucide |

### Data model

All tables have an integer `id` and a `created_at`. Times are stored in UTC and dates as plain dates. "Today" is the date on the user's computer.

| Table | Columns |
| --- | --- |
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `status`, `organization_id` |
| `deals` | `name`, `stage`, `value_cents`, `probability`, `close_date`, `position`, `organization_id`, `contact_id` |
| `activities` | `type`, `description`, `occurred_at`, `follow_up_date`, `done`, `contact_id`, `deal_id` |
| `stage_changes` | `deal_id`, `from_stage`, `to_stage`, `changed_at` |
| `app_meta` | `key`, `value`: records that the database has been set up |

- Links to organizations and main contacts are cleared when the record is deleted (`ON DELETE SET NULL`). Activities and stage changes are deleted with their record (`ON DELETE CASCADE`).
- SQLite ignores these rules unless told otherwise. Turn them on for each connection with `sqlite3`'s `setconfig`, which needs no raw SQL.
- Checks in the database enforce the allowed stages, statuses and types, the range of probability, and that an activity has exactly one of `contact_id` and `deal_id`.
- Money is stored as whole cents to avoid rounding errors.
- `position` orders cards within a stage. A move renumbers the affected columns.
- A stage change, its timeline entry, the new positions and the contact's status are saved in one transaction, so they all happen or none do.
- The sample data and the `app_meta` marker are also saved in one transaction. Startup loads sample data only if the marker is missing, which is how an empty database stays empty.
- The seed commands clear and refill the tables instead of deleting the file, because Windows won't delete a file that's in use.

### API

JSON under `/api`. Lists return every record, which suits 500 of each; searching and sorting happen in the browser.

| Method and path | Purpose |
| --- | --- |
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | List or add |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Open, edit or delete one, with its linked records |
| `GET` `/organizations/{id}/delete-impact`, and the same for contacts and deals | Counts for the delete dialog |
| `POST` `/deals/{id}/move` | Change stage or place: `{stage, before_id}`, where `before_id` is the card below, or null for the bottom |
| `GET` `/contacts/{id}/timeline`, `/deals/{id}/timeline` | Activities and stage changes, newest first |
| `POST` `/activities`; `PATCH`, `DELETE` `/activities/{id}` | Log, edit, mark done or delete |
| `GET` `/dashboard` | Every dashboard figure in one response |

- Invalid input returns 422 with a message for each field, which the form shows beside it. A missing record returns 404.
- A deal's response includes `expected_cents`, `is_late` and `days_late`, so every screen agrees.
- The client sends card moves one at a time, in order, so quick drags can't be saved out of order.
- After any change, the client refetches the affected lists, timelines and dashboard.

### Screens

| Address | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Table, record page |
| `/contacts`, `/contacts/:id` | Table, record page |
| `/deals`, `/deals/:id` | Table, record page |
| `/pipeline` | Board |

- **Frame:** a fixed sidebar with the five sections, and a header with the page title and its main action.
- **Dashboard:** headline figures across the top, then the open pipeline as a band of color with one block per open stage, then the line chart beside the bar chart, then the funnel across the full width, then follow-ups beside recent activity. Headline figures and the revenue chart are visible at 1280 by 800 without scrolling.
- **Pipeline:** board totals above six equal columns, which fit at 1280 pixels without sideways scrolling. Column headings stay visible while cards scroll. A gap shows where a dragged card will land.
- **Tables:** search, filter and add sit above the table, and the headings stay visible. Money and numbers are right-aligned.
- **Record pages:** details on the left, timeline or linked records on the right, with the activity form at the top of the timeline.
- **Forms:** adding and editing use a panel that slides in from the right, so the user keeps their place. Closing it with unsaved changes asks first. Organization and contact pickers can be searched.
- **Messages:** a short message confirms each save or delete. Errors stay until dismissed.
- **Formats:** money as `$12,500`, with cents only when there are any; dates as `21 Dec 2026`.

### Brand

From the `brand` skill, which wins if the two ever differ. The darker shades, tints and grays below aren't in the skill. They were chosen for this spec, and each text color has at least 4.5 contrast on the backgrounds given.

**Colors**

| Color | Base | Text on it | Darker shade | Tint | Used for |
| --- | --- | --- | --- | --- | --- |
| Sea Green (primary) | `#06D6A0` | Midnight | `#067A5D` | `#DAF9F1` | Main buttons, selected items |
| Marigold (secondary) | `#FFC145` | Midnight | `#8A5A00` | `#FFF6E3` | Second color in a set |
| Coral (tertiary) | `#F78C6B` | Midnight | `#B0431F` | `#FEEEE9` | Third color in a set |
| Cerulean (information) | `#118AB2` | White, large only | `#0D6E8F` | `#DBEDF3` | Links, information, focus ring |
| Raspberry (alert) | `#EF476F` | White, large only | `#C42350` | `#FDE3E9` | Late, overdue, errors, delete |

- **Darker shades** are for colored text on white, the page background or the color's own tint, and for buttons and labels with small white text. "Large" means at least 24 pixels, or 19 pixels bold.
- **Ink** is Midnight `#073B4C` on light backgrounds and Sea Mist `#CDD8DB` on dark ones. Secondary text is `#4A6B78`.
- **Labels** for stages, statuses and lateness use the darker shade on the tint, and always include the word.

| Item | Color |
| --- | --- |
| New, Qualified, Proposal, Negotiation | Sea Green, Marigold, Coral, Cerulean, in that order |
| Won | Midnight with white text |
| Lost | Gray: `#4A6B78` on `#F0F4F5` |
| Lead, Qualified, Customer | Cerulean, Marigold, Sea Green |
| Late, overdue | Raspberry |

**Charts**

- The revenue line is dark Sea Green, because the base color is too faint for a line on white. The deals won bars are Sea Green, and the funnel and open pipeline use the stage colors.
- Bars and funnel stages are labeled with their figures, so nobody has to rely on a pale color. Axis text is secondary ink and gridlines are faint.
- Fills are flat, or a tint under the line. No gradients.

**Fonts**

| Font | Used for |
| --- | --- |
| Instrument Sans | Headings and body |
| JetBrains Mono | Figures: headline numbers, money, percentages, dates in tables, chart axes |
| Instrument Serif | A tagline or quote only, such as the welcome line on the empty dashboard |

- The three fonts come from their Fontsource packages, not from Google's servers, so they work offline (G8).
- Sizes: 14 pixels for body and tables, 12 at the smallest, 16 for panel headings, 24 for page titles and 32 for headline figures.
- A number inside a sentence stays in Instrument Sans.

**Surfaces**

- The page background is `#F0F4F5`. Panels and cards are white with 12-pixel rounded corners, a very soft shadow and no outline.
- No panel or card has a border on one edge, including to show a card's stage or lateness, and there's no line across the top of the page.
- Buttons and inputs have 8-pixel corners. Inputs do have an outline, `#6B8791`, so they can be seen on white.
- Spacing is in steps of 4 pixels: 24 between panels and 20 inside them, with 12 inside pipeline cards.
- The sidebar is white with Midnight text, and the current section has a Sea Green tint.

**Logo**

The brand has no logo, so the name "Accountable" is set in Instrument Sans, semibold. Don't invent a symbol for it.

**Wording**

- Use plain business English with short labels, no jargon and no exclamation marks: "Add deal", "Deal saved", "No follow-ups due".
- Say what happened and what to do next: "Couldn't save the deal. Check that Accountable is still running, then try again."
- Money always shows its currency, including in charts and short forms: `$12,500`, `$1.2M`.

**Design tokens**

Colors, fonts, sizes, corners and shadows are defined once as CSS variables in the Tailwind theme, and named for their job (`surface`, `ink`, `alert`). Screens use only those names, so a later dark mode changes one file.

## Testing

`npm test` runs all three kinds, and needs nothing else running. Each run uses temporary databases and its own ports, never `data/accountable.db`.

- **Backend (pytest):** every rule in "Deals and stages" and "Deleting"; the dashboard figures against a small set of records worked out by hand; month ends and year ends; that sample data obeys the rules; and that a restart neither refills an empty database nor changes a used one. Tests set "today" themselves.
- **Frontend (Vitest):** search, sort and filter; form checks; totals after a move; going back after a failed save; and formats.
- **End to end (Playwright, in Chrome):** each success criterion from 1 to 6, plus 9 and 10. This includes dragging within and between columns and then refreshing, a restart, both seed commands, and failing on any browser console error.
- **By hand:** criteria 7, 8, 11 and 12 need a person. Use the whole app in a real browser, check every screen by eye at 1280 and 1920 pixels, and watch a new user try it without help. Criterion 13 comes after release.
