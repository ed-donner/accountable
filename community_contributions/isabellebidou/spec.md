# Spec: the Accountable MVP

Requirements and design for the MVP described in `docs/intent.md`, built on the stack in `docs/TECH_STACK.md` and the brand skill. If this file and `intent.md` disagree, `intent.md` wins and this file gets fixed.

## Concerns

Each has the decision this spec takes. Change the decision and the spec follows.

1. **Fonts need the internet.** The brand fonts come from Google Fonts, but the app must work offline. Decision: install them as npm packages (`@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`) and serve them from the app.
2. **Brand colors fail contrast as text.** Measured against white: Sea Green 1.9:1, Marigold 1.6:1, Coral 2.4:1. They are fine as fills with Midnight text (5.1 to 7.5:1) and not usable as text. Cerulean and Raspberry with white text reach only 4.0:1 and 3.6:1, which passes for bold or large text but not for small regular text. Decision: use the darkened text colors listed under Design, and keep text on Cerulean and Raspberry fills at 14px bold or larger.
3. **Six stages, five brand colors.** The brand names five colors for series. Decision: New, Qualified and Proposal use Sea Green, Marigold and Coral; Negotiation uses Cerulean; Won uses Midnight; Lost uses a grey (`#8DA2A9`). Raspberry is kept for alerts (late, overdue, needs contact) so a stage never looks like a warning.
4. **"Value that reaches each stage" is not recorded.** The app stores each deal's current stage, not the path it took. Decision: the funnel shows, for each stage, the value of deals now at that stage or any later one, Lost deals left out. A deal in Proposal counts toward New, Qualified and Proposal. Won is the last bar. If a true funnel is wanted, deals would need a full stage history, which is more than the MVP needs.
5. **Stage changes are logged as activities, but activities have three types.** Decision: a stage change is stored as an activity of a fourth, system type `stage_change`. People cannot add one or edit one. It is deleted with its deal like any other activity. It shows in timelines and in recent activity, and never as a follow-up.
6. **A deal must have an organization, yet deleting an organization leaves deals without one.** Decision: the database allows it, and the screens show "No organization". The edit form requires an organization, so the next time someone edits that deal they must pick one. Deleting an organization does not block on this.
7. **Deals with no main contact.** The main contact is optional when creating a deal, but the flag is described only for deleted contacts. Decision: any deal without a main contact is flagged "Needs contact", however it got there, and open and closed deals alike. This is the literal reading of success criterion 3. The sample data includes one such deal so the flag is visible from the first start.
8. **Contact timelines.** "Everything that has happened with them" could mean only the contact's own activities. Decision: a contact's timeline also shows activities on deals where they are the main contact, labelled with the deal name. Deleting the contact deletes only the activities logged on the contact itself.
9. **Sample data goes stale.** Late deals, overdue follow-ups and "last 6 months" are relative to today. Decision: the seed script writes dates relative to the day it runs. `npm run seed` refreshes them. The first start seeds automatically.
10. **Money must always show its currency.** That makes long numbers in narrow places, such as column totals and chart axes. Decision: full figures read "$48,000 USD" in tables, cards and totals. Chart axes use a compact form ("$48k") with "USD" in the axis title.
11. **Deals are stored in whole dollars.** No cents. Probabilities are whole percents. This is enough for a pipeline and avoids rounding questions.
12. **Closing and reopening.** Moving a deal to Won or Lost sets its close date to today. Moving it back to an open stage keeps that date until someone edits it, since the app cannot know the new expected date. Because the date is then in the past, the deal shows as late. That is accepted.
13. **Running it needs more than Node.** `npm run dev` also needs `uv` and Python 3.12 installed, and the end-to-end tests need Google Chrome. The README is not ours to edit, so `docs/STATUS.md` lists these prerequisites.

## Requirements

### Records and rules

| Record | Fields | Required |
| --- | --- | --- |
| Organization | name, website, industry, notes | name |
| Contact | name, email, phone, job title, organization, status (lead, qualified, customer) | name, status |
| Deal | name, organization, main contact, stage, value (USD), probability, close date | name, organization, stage, value |
| Activity | type (note, call, email), contact or deal, description, date, follow-up date, done | type, one of contact or deal, description, date |

- An activity belongs to exactly one contact or one deal.
- A deal's main contact is chosen from the contacts of the deal's organization. Changing the organization clears a main contact that no longer fits. Moving a contact to another organization does the same on the deals they lead, which are then flagged "Needs contact".
- Stage probabilities: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A deal takes the new stage's probability whenever its stage changes, in the form or by dragging. A probability typed by hand, including one typed together with a new stage, stays until the next stage change.
- A Won or Lost deal keeps its close date if the field is left blank while editing.
- Open deals are those in New, Qualified, Proposal or Negotiation. Expected revenue is value times probability, summed over open deals.
- A deal is late when it is open, has a close date and that date is before today.
- A deal is flagged "Needs contact" when it has no main contact.
- Value must be zero or more. Probability is 0 to 100. Emails are checked for a valid form when filled in. Dates are plain dates with no time zone.
- Deleting follows "Deleting records" in `intent.md`. The confirmation shows counts that the server computes before the delete.

### Sections

- **Dashboard** (landing page): see Dashboard design. All figures come from the data and update after any change.
- **Organizations**: table (name, industry, website, contacts, open deals). Detail page: fields, its contacts, its deals.
- **Contacts**: table (name, organization, job title, email, status) with a status filter. Detail page: fields, organization, timeline, deals where they are the main contact, and a log-activity action.
- **Deals**: table (name, organization, main contact, stage, value, probability, close date). Late and "Needs contact" deals are marked in the row. Detail page: fields, timeline, log-activity action.
- **Pipeline**: one column per stage, cards in order. Board and column totals of value and expected revenue count open deals only; Won and Lost columns show their own value total.
- **Every table**: search box (matches any text column), sort by clicking a heading, add, edit and delete per row. No pagination.
- **Activities**: logged from a contact or deal page. Editable and deletable, except system `stage_change` entries. A follow-up is a task on the dashboard until marked done, and can be marked done from the dashboard or the timeline.

### Outside the app's features

- Runs locally with `npm run dev`. `npm run seed` resets to sample data. `npm test` runs everything.
- Data persists in a local SQLite file. Tests use their own database file.
- Works offline in the latest Chrome. Light mode only. Designed for 1280px and up; 1024px must not break. Below 720px (phones) the rail becomes a bottom bar and the page is one column.

## Design

### Architecture

- `frontend/`: React, TypeScript, Vite. Talks to the backend over JSON on `/api`. In development Vite proxies `/api` to the backend, so there is no CORS setup.
- `backend/`: FastAPI, SQLAlchemy Core with no raw SQL, SQLite. The backend listens on `127.0.0.1` only and answers only to the host names `127.0.0.1` and `localhost`, since there is no sign-in yet.
- `e2e/`: Playwright Test using installed Chrome. It starts the app on a separate port and a separate database file.
- Libraries, per the stack's "don't hand-roll" rule: TanStack Table (sorting, search), dnd-kit (pipeline drag and drop), Recharts (charts), TanStack Query (data fetching and refreshing after changes), React Router (pages).
- Backend modules stay short: `db.py` (tables, connection), one router file per record type, `seed.py`, `rules.py` (stage probabilities, late and open definitions, stage-change logging).

### Data model (SQLite)

- `organizations`: id, name, website, industry, notes.
- `contacts`: id, name, email, phone, job_title, status, organization_id (nullable).
- `deals`: id, name, organization_id (nullable), contact_id (nullable), stage, value (integer), probability (integer), close_date (nullable), position (integer, order within its stage).
- `activities`: id, type (note, call, email, stage_change), contact_id (nullable), deal_id (nullable), description, occurred_at, follow_up_date (nullable), done (boolean). A check allows exactly one of contact_id and deal_id.
- Foreign keys are enforced. Organization delete sets `organization_id` to null on contacts and deals. Contact delete sets `contact_id` to null on deals and deletes its activities. Deal delete deletes its activities. The backend does these in one transaction.

### API

REST over JSON. List endpoints return everything, since volumes are small, and the frontend searches and sorts in the browser.

- `GET/POST /api/organizations`, `GET/PUT/DELETE /api/organizations/{id}`. Same for `contacts`, `deals` and `activities`.
- `GET /api/{record}/{id}/impact` returns the counts for the delete confirmation.
- `GET /api/contacts/{id}/timeline` and `GET /api/deals/{id}/timeline` return activities newest first, each with the name of its deal when it has one. A contact's timeline also includes activities on the deals where they are the main contact.
- `PATCH /api/activities/{id}/done` with `{done}` marks a follow-up done or not done.
- `POST /api/deals/{id}/move` with `{stage, position}`. Sets the stage and probability if the stage changed, sets the close date for Won and Lost, renumbers positions, and logs the `stage_change` activity, all in one transaction. Moving within a column changes only the position.
- `POST /api/deals` with a stage adds the deal at the end of that column. A stage change made through `PUT` in the edit form goes through the same rule code, so the form and the board behave the same.
- `GET /api/dashboard` returns all dashboard figures computed on the server, so the page and the tests share one definition.
- Errors are `{detail}` with status 422 for invalid input and 404 for a missing record. The frontend shows them in the form that caused them. A screen whose data cannot be loaded says so, rather than looking empty.

### Look and feel

**Type.** Instrument Sans for headings and body. JetBrains Mono for numbers, money, dates and ids, so columns of figures line up. Instrument Serif only for the dashboard's greeting line. Base size 15px, table text 14px.

**Color.**

| Use | Value |
| --- | --- |
| Page background | `#F0F4F5` |
| Panels and cards | white, rounded 12px, no outline, a soft shadow |
| Ink | Midnight `#073B4C` |
| Primary button | Sea Green `#06D6A0` fill, Midnight text |
| Secondary button | white fill, Midnight text |
| Delete confirmation button | Raspberry `#EF476F` fill, white bold text |
| Text for green, amber, coral, red meaning | `#067A5E`, `#8A5A00`, `#B4452A`, `#C42A53` (all 4.8:1 or better on white and page) |

Stage colors for charts, column heads and badges: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won Midnight, Lost grey. Badges use a tinted fill with Midnight text and a small colored dot. Contact status badges use the same fills: lead Coral, qualified Marigold, customer Sea Green. Alerts (late, overdue, needs contact) use Raspberry. There are no single-edge borders, no top-of-page line and no gradient fills.

**Tone.** Plain business English, short labels, no exclamation marks. Empty states say what to do: "No deals yet. Add the first one." Money always carries "USD".

### Layout

- The chosen direction is mockup 3 (`docs/mockups/mockup-3-editorial.html`, with screenshots beside it). Where this file and the mockup differ in look, the mockup wins.
- A floating icon rail on the left, 96px wide, in a rounded white panel: the Accountable mark, then icons for Dashboard, Organizations, Contacts, Deals, Pipeline. Each icon has a text label as its tooltip and accessible name. The current section is a Midnight rounded square with a white icon.
- A content area with a page title, the primary action on the right, and the content in panels on the page background.
- Tables sit in a panel with the search box above and the "Add" button at the top right. Row actions (edit, delete) are icon buttons at the row end. Row click opens the detail page.
- Add and edit use a side panel that slides in from the right, so the table stays visible. Delete uses a centered dialog that names the record and the consequences.
- Detail pages have a header panel with the record's fields, then panels for linked records and the timeline, which is newest first, with a type icon, text, date and follow-up state.

### Dashboard

The page opens with a headline in Instrument Serif ("Here is how sales are going.") and the date.

Top row, four solid-fill stat tiles: revenue won (Sea Green), open pipeline (Marigold), expected revenue (Coral) and deals won (Cerulean, white text). Revenue won and deals won cover the last 6 months. Each shows its figure in JetBrains Mono.

Then, in a grid:

- **Revenue won by month**: wide line chart, last 6 months, Midnight line with a pale fill, markers on points, value labels, tooltip with the month and "USD" amount.
- **Deals won by month**: bar chart, same months, Coral bars, with the count labelled on each bar.
- **Open pipeline**: donut of open value by stage, in stage colors, with the open total in the middle and a legend of each stage's value.
- **Sales funnel**: vertical columns for New to Won, as defined in concern 4, each in its stage color with its value above it.
- **Follow-ups**: overdue first (Raspberry date), then upcoming, with a "Mark done" action and a link to the record.
- **Recent activity**: the latest 10 activities including stage changes, with the record they belong to.
- **Needs contact**: a short list of deals with no main contact, each linking to the deal. The panel is hidden when the list is empty.

Chart rules: direct labels where they fit, no 3D, no gradient fills, gridlines in a pale grey, axis text 12px in Midnight, color is never the only way to tell series apart (legends and labels are always present).

### Pipeline board

- Six columns side by side that share the width (at least 190px each, so all six fit at 1440px), scrolling sideways only on narrower screens. Each column is a rounded panel tinted in its stage color, and a strip above the board shows the open value split by stage. A column head shows the stage name with its color dot, the card count, the column's value and expected revenue. The board head shows the open totals.
- A card shows deal name, organization, value, probability, close date and the main contact's name. A late deal shows its date in Raspberry with a "Late" tag. A deal with no main contact shows a "Needs contact" tag.
- dnd-kit with sortable lists. A card can be dropped between any two cards in any column, or in an empty one. The card moves at once in the interface, then `POST /deals/{id}/move` confirms; on failure the card goes back and an error message shows.
- Each column has an "Add deal" button at its bottom that opens the add panel with the stage fixed to that column.
- Totals are computed in the browser from the same list the board shows, so they change the instant a card moves.

### Sample data

Written by `backend/seed.py` with dates relative to today: 10 to 12 organizations across at least five industries, about 30 contacts spread over lead, qualified and customer, about 30 deals (at least 3 in each stage, several Won and Lost spread over the past 6 months, several expected in the coming months, at least 3 late, at least 1 with no main contact), and about 60 activities including follow-ups due in the next days and some overdue. Deals not at New, Qualified or Proposal have matching stage-change entries in their timelines. The data is written once and uses a fixed random seed so that every reset gives the same shape.

### Testing

- pytest for the backend: rules (probability by stage, late, open, close date on Won and Lost), move and reorder, delete consequences and counts, dashboard figures against a small known data set, seed output.
- Vitest for the frontend: money and date formatting, totals and funnel helpers, table search and sort.
- Playwright against a separate database: one test per success criterion in `intent.md`, including drag within and between columns with a refresh after, delete confirmations, the flag in all three places, follow-ups on the dashboard, and a check that the browser console has no errors on every screen.
- The final check from criterion 8 is done by hand in Chrome, screen by screen.

### Build order

Each step is finished and checked before the next one starts.

1. Repo skeleton: npm workspace, FastAPI app with a health route, Vite app, `npm run dev`, `npm test` with one test per layer.
2. Data model, rules, seed and `npm run seed`.
3. Organizations end to end (API, table, form, delete confirmation, detail page). This sets the pattern for the rest.
4. Contacts, then Deals, with the flag and late marking.
5. Activities and timelines, including stage-change entries.
6. Pipeline board.
7. Dashboard.
8. Polish pass against the brand, end-to-end tests for each criterion, and the by-hand run in Chrome.
