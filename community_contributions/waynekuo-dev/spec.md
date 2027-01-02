# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design for the build. It follows `docs/TECH_STACK.md` and the brand skill (`.claude/skills/brand`). Where the intent is clear, this spec repeats it only as much as the build needs; where it isn't, the spec makes a decision and says so.

## Concerns

Each concern has a recommendation, which this spec follows. The student agreed to all seven recommendations.

1. **Six stages, five brand colors.** The brand gives five colors for things side by side, and the pipeline has six stages. Raspberry is also the brand's alert color, and late deals and overdue follow-ups need an alert color. Recommendation: New Cerulean, Qualified Marigold, Proposal Coral, Negotiation Midnight, Won Sea Green, Lost Sea Mist grey. Raspberry is kept only for things that need attention.
2. **The funnel can't place lost deals.** "How much value reaches each stage" needs to know how far a lost deal got before it was lost, and the intent doesn't record that. Recommendation: each deal keeps the furthest stage it has reached. The funnel then counts every deal, open, won or lost, in each stage up to its furthest one, which also shows where deals drop out.
3. **Stage, history and system entries.** The automatic entries ("Moved from Proposal to Negotiation", "Became a customer") are a record of what happened. Recommendation: they are stored as activities of a fourth type, "update", which can't be chosen in the form and can't be edited or deleted by hand. They go when their deal or contact goes, like any activity.
4. **An activity follows the deal's main contact at the time it's logged.** If a deal's main contact changes later, earlier activities stay with the person they were logged against. A deal with no main contact links its activities to the deal only. Editing an activity can change its contact and deal by hand.
5. **Reopening a closed deal.** Moving a Won or Lost deal back to an open stage keeps the close date it was given (today, at the time), sets the probability to the new stage's usual one, and leaves the contact a customer (status is never lowered). The close date can be edited to a new expected date. Recommendation: no other special handling.
6. **"One command" assumes some setup.** Node.js and uv must be installed, and `npm install` run once, before `npm run dev` works. Recommendation: `docs/STATUS.md` gives these three steps in plain words, and `npm run dev` runs `uv sync` itself, so the Python side needs no separate step.
7. **Sample data dates are set when the data is seeded.** The sample data is built around the day it's created, so after some weeks the follow-ups and late deals drift into the past. Running `npm run seed` builds it again around the new date.

## Requirements

### General

- R1. One user, no sign-in. Runs at `http://localhost:5173` after `npm run dev`; the API runs at `http://localhost:8000` and the frontend reaches it through Vite's proxy at `/api`.
- R2. No internet connection is needed to use the app. Fonts are bundled with the app (Fontsource packages), not loaded from Google Fonts.
- R3. Every change is saved to the SQLite file at once. A browser refresh or a restart shows it.
- R4. "Today" is the local date of the computer the app runs on. Dates without a time (close dates, follow-up dates) are stored and shown as plain dates, never converted between time zones.
- R5. Money is in US dollars, whole dollars only, shown as `$48,000` in tables and cards and `$1.2M` or `$310K` in large dashboard figures, with the full amount in a tooltip. Table headings and figure labels say "(USD)" once, so the currency is always on screen.
- R6. Light mode only, designed for screens 1280 pixels wide and up. It still works down to 1024 pixels.
- R7. The browser console has no errors or warnings in normal use.

### Records and fields

Required fields are marked with *. Everything else is optional.

**Organization**: name*, website, industry, notes. Industry is free text with suggestions from the industries already used.

**Contact**: name*, status* (Lead, Qualified or Customer; new contacts default to Lead), email, phone, job title, organization.

**Deal**: name*, stage*, value* (whole dollars, 0 or more), organization, main contact, probability (0 to 100, whole numbers), close date. Also kept: the furthest stage reached (concern 2) and the deal's place in its column.

**Activity**: type* (Note, Call or Email; Update is for system entries only), description*, date and time it happened* (defaults to now), contact and/or deal (at least one), follow-up date, done.

Validation, done in both the form and the API:

- An email, when given, must look like `name@domain.tld`.
- A website, when given, must look like a web address. `acme.com` is accepted and saved as `https://acme.com`.
- Names and descriptions can't be blank or only spaces.
- The API rejects invalid data with a 422 and a message per field; the form shows each message under its field.

### Stage rules

Stages in order: New, Qualified, Proposal, Negotiation, Won, Lost. The usual probabilities are 10, 25, 50, 75, 100 and 0 percent.

- S1. When a deal's stage changes, by drag or by form, its probability becomes the new stage's usual one. In the form, choosing a new stage fills in the usual probability, which can be changed before saving; the saved value is kept until the stage changes again.
- S2. A new deal starts with its stage's usual probability unless one is typed in. A saved deal whose probability is cleared also takes its stage's usual one.
- S3. Each change of stage adds an Update activity on the deal, "Moved from Proposal to Negotiation", linked to the deal's main contact too, so it shows in both timelines and in the dashboard's recent activity.
- S4. Moving to Won or Lost sets the close date to today. It can be edited afterwards.
- S5. Moving to Won makes the main contact a Customer if they aren't one, and adds an Update activity on the contact, "Became a customer (won Acme renewal)". Status is never lowered.
- S6. A deal is late when its stage is open (not Won or Lost), it has a close date, and that date is before today. A deal with no close date is never late.
- S7. The furthest stage reached is updated whenever a deal moves to a later open stage or to Won. Moving to Lost leaves it as it was.

### Delete rules

Every delete asks first in a dialog that names the record and says, with counts, what happens to linked records. The API gives the counts through a preview endpoint, so the dialog is always right.

- D1. Organization: its contacts and deals are kept and lose the link. "3 contacts and 2 deals will stay, without an organization."
- D2. Contact: their deals are kept and lose their main contact. Activities linked only to this contact are deleted. Activities also linked to a deal stay on the deal. "2 deals will stay, without a main contact. 6 activities will be deleted. 4 activities stay on their deals."
- D3. Deal: activities linked only to this deal are deleted. Activities also linked to a contact stay on the contact.
- D4. Activity: just the activity. Update activities have no delete button (concern 3).
- D5. Each delete runs in one database transaction.

### Sections

**Navigation.** A Midnight bar across the top shows the Accountable name, then Dashboard, Organizations, Contacts, Deals and Pipeline, with an "Add deal" button on the right. The current section is filled in Sea Green. Every record page has a URL (`/contacts/12`), so back, forward and refresh work.

**Tables (Organizations, Contacts, Deals).** Each has:

- a search box that filters as you type, case-insensitive, across the text columns (name, email, organization name, industry and so on);
- headings that sort on click (ascending, then descending), with an arrow showing which;
- an "Add" button opening the form in a side panel;
- edit and delete on each row, and a click anywhere else on the row opens the record's page;
- a count, "12 organizations", and an empty state when the search finds nothing.

Columns:

- Organizations: name, industry, website, contacts (count), open deals (count), open value.
- Contacts: name, status (badge), organization, job title, email, phone. Status filter above the table: All, Lead, Qualified, Customer, each with its count.
- Deals: name, organization, main contact, stage (badge), value, probability, expected value, close date. Late deals have a Raspberry "Late" badge beside the date.

All data is loaded at once (about 40 contacts), so search, sort and filter run in the browser with no paging.

**Organization page.** Its details with edit and delete, then its contacts and its deals as small tables, each with an "Add" button that fills in the organization.

**Contact page.** Details with edit and delete, a link to the organization, the contact's deals, and the timeline. "Log activity" opens the activity form with this contact filled in.

**Deal page.** Details with edit and delete, links to organization and main contact, a stage control that changes the stage under the same rules as a drag, and the timeline. "Log activity" fills in the deal and its main contact.

**Timeline.** Newest first by the date and time it happened. Each entry shows an icon for its type, the description, the date, the other linked record ("on Acme renewal" or "with Dana Reyes") and, if it has one, the follow-up date with a "Mark done" button. Overdue follow-ups that aren't done show in Raspberry. Note, Call and Email entries have edit and delete.

**Pipeline** (mockup B's board). Six columns of equal width, left to right in stage order. Each column header is a rounded block filled in its stage color, showing the stage, the number of deals, the total value and the expected revenue (Won and Lost show their total only). Beside the page title, rounded figure blocks show the open pipeline's total value, its expected revenue (New to Negotiation only) and the number of late deals.

- Each card is a white rounded panel showing the deal name, organization, value in large figures, a thin probability bar in the stage color, the close date and the probability. A late deal shows its date in Raspberry and a Late badge in place of the probability. Clicking a card opens the deal.
- Won and Lost show their latest deals by close date, with "Show N more" to see the rest.
- While a card is dragged, a Sea Green outlined space shows where it will land.
- Dragging a card to another column changes its stage (stage rules apply) and puts it where it was dropped. Dragging within a column changes its place. The board and column totals change at once; the change is sent to the API, and the board goes back with a message if the save fails.
- Cards can also be moved with the keyboard (dnd-kit's keyboard sensor).
- Each column has an "Add deal" button that opens the deal form with that stage chosen; the new deal goes to the top of the column, or, in Won and Lost, to its place by close date, latest first.

**Dashboard** (mockup C). A title line with today's date and the greeting in Instrument Serif on the right. Below it, a main area and a column 380 px wide on the right.

Main area, top to bottom:

- Four figures: open pipeline value with the count of open and late deals (in a Midnight panel), expected revenue, won this month with a small bar for each of the last 12 months, and won in the last 12 months with the counts won and lost and the win rate.
- Pipeline by stage: a row of six tiles. The four open stages are filled in their stage colors and show the count, value and expected revenue. Won and Lost are pale tiles, set a little apart, with their count and value over the last 12 months.
- Revenue won by month (left) and the sales funnel (right). Revenue is a line chart over the last 12 months ending with this month, by close date of Won deals. The funnel is centred bars that narrow from New to Won, showing the value of deals that reached each stage (concern 2) and their count, with a line underneath saying how much of New's value is won.
- Deals won and lost by month: a full-width bar chart for the same 12 months, Won next to Lost.

Right-hand column:

- Follow-ups in two groups, "Overdue" in Raspberry and then "Next 7 days", each with its count, soonest first within each group. Each shows the description, who or what it's for and the date, with a "Mark done" checkbox that removes it from the list. "Show N more" opens the rest when there are more than 8.
- Recent activity: the 10 latest activities, Update entries included, each with its time, a type label (Update, Call, Email, Note) and a link to its contact or deal.
- Every figure comes from the API, which works them out from the data. After any change elsewhere, the dashboard shows new figures the next time it's opened.

### Sample data

Created when the database file is new, and again by `npm run seed`, which deletes all data first. A fixed random seed makes it the same each time apart from dates, which are set around today.

- 12 organizations in at least 6 industries (software, manufacturing, healthcare, retail, logistics, finance and so on), with believable names and websites that aren't real companies.
- 40 contacts: about 18 leads, 10 qualified and 12 customers, most at an organization and 3 with none.
- 30 deals: about 10 won and 4 lost with close dates spread over the past 12 months (at least one in this month), 16 open across New to Negotiation with close dates over the next 3 months, of which 3 are late. Values from $2,000 to $120,000. Each has a furthest stage that fits its story.
- 80 activities over the past 12 months, including the stage-change entries, with about 5 follow-ups overdue, 6 due in the next 7 days, some later and some done.

## Design

### Architecture

```
frontend/  React + Vite + TypeScript  (port 5173, proxies /api to 8000)
backend/   FastAPI + SQLAlchemy Core   (port 8000)
data/      accountable.db              (git-ignored)
e2e/       Playwright tests
```

- The backend owns every rule (stage changes, deletes, figures). The frontend never works out a rule's result on its own, except to show a drag at once before the API answers.
- The database path comes from the `ACCOUNTABLE_DB` setting, defaulting to `data/accountable.db`. Tests set it to a file of their own.
- Tables are created at start-up with SQLAlchemy's `metadata.create_all`; if the database is empty, the sample data is loaded.

Libraries:

| Need | Library |
|---|---|
| Data fetching and caching | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (core and sortable) |
| Routing | React Router |
| Forms and validation | React Hook Form with Zod |
| Icons | Lucide |
| Dates | date-fns |
| Fonts | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| Running both servers | concurrently |
| Backend | FastAPI, Uvicorn, SQLAlchemy, Pydantic, email-validator |

### Database

```
organizations  id, name, website, industry, notes, created_at, updated_at
contacts       id, name, email, phone, job_title, status, organization_id -> organizations (SET NULL), created_at, updated_at
deals          id, name, stage, value, probability, close_date, furthest_stage, position,
               organization_id -> organizations (SET NULL), contact_id -> contacts (SET NULL), created_at, updated_at
activities     id, type, description, occurred_at, follow_up_date, follow_up_done,
               contact_id -> contacts, deal_id -> deals, created_at, updated_at
               check: contact_id or deal_id is set
```

- SQLite foreign keys are turned on for every connection.
- `position` is the deal's place within its stage, 0 at the top. A move renumbers the deals in the columns it touched.
- Activity deletes follow D2 and D3 in code, in the same transaction as the contact or deal delete: clear the link where the other link is set, delete the rest.

### API

All under `/api`, JSON in and out.

| Method and path | Does |
|---|---|
| `GET/POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | List with contact and deal counts; create; get with its contacts and deals; update; delete |
| `GET /organizations/{id}/delete-preview` | Counts for the delete dialog |
| `GET/POST /contacts`, `GET/PUT/DELETE /contacts/{id}`, `GET /contacts/{id}/delete-preview` | Same for contacts; the list takes `?status=` |
| `GET /contacts/{id}/timeline` | Activities, newest first |
| `GET/POST /deals`, `GET/PUT/DELETE /deals/{id}`, `GET /deals/{id}/delete-preview` | Same for deals; each deal includes `is_late` and `expected_value` |
| `POST /deals/{id}/move` | Body `{stage, position}`: stage rules plus placing it in the column |
| `GET /deals/{id}/timeline` | Activities, newest first |
| `GET /pipeline` | Deals by stage in order, with each column's totals and the open totals |
| `POST /activities`, `PUT/DELETE /activities/{id}` | Update entries can't be created, changed or deleted here |
| `POST /activities/{id}/done` | Body `{done: true}` marks a follow-up done, `{done: false}` not done. The body is required, so other web pages can't call it |
| `GET /dashboard` | Every dashboard figure, chart series and list in one answer |

A `PUT` to a deal that changes its stage applies the same rules as `move`.

### Look and feel

The brand skill comes first. These are the choices for the MVP.

**Type.** Instrument Sans for everything, 14 px body, 13 px table text, headings at 20, 24 and 32 px with semibold weight. JetBrains Mono for money, percentages, counts and dates in tables, cards and figures, with tabular numbers so columns line up. Instrument Serif only for one accent: the greeting on the dashboard ("Good morning. Here's where sales stand.").

**Color tokens.**

| Token | Value | Use |
|---|---|---|
| `--page` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Panels, cards, tables, dialogs |
| `--ink` | `#073B4C` Midnight | Text, top bar background |
| `--ink-muted` | Midnight at 65% | Secondary text |
| `--bar-ink` | `#CDD8DB` Sea Mist | Text on the top bar |
| `--primary` | `#06D6A0` Sea Green | Main buttons (Midnight text), Won |
| `--primary-text` | `#037A5B` darkened Sea Green | Sea Green as small text or icons on white |
| `--secondary` | `#FFC145` Marigold | Qualified |
| `--secondary-text` | `#8A6100` darkened Marigold | Marigold as text |
| `--tertiary` | `#F78C6B` Coral | Proposal |
| `--tertiary-text` | `#B4532F` darkened Coral | Coral as text |
| `--info` | `#118AB2` Cerulean | New, focus rings, fills (white text) |
| `--info-text` | `#0C6E8F` darkened Cerulean | Links and Cerulean as small text |
| `--alert` | `#EF476F` Raspberry | Late and overdue badges, delete buttons (white text) |
| `--alert-text` | `#C42450` darkened Raspberry | Overdue dates and error messages as text |
| `--muted-stage` | `#CDD8DB` Sea Mist | Lost |

Every text color above reaches at least 5:1 contrast on white. Cerulean and Raspberry themselves are only about 4:1, so they're used as fills or large text, and their darker versions for small text.

**Stage colors** (concern 1): New Cerulean, Qualified Marigold, Proposal Coral, Negotiation Midnight, Won Sea Green, Lost Sea Mist. Used for badges, the pipeline's column headers and probability bars, and the dashboard's stage tiles. The funnel uses one color, Cerulean, with Won in Sea Green. Badges are a soft tint of the color with dark text.

**Surfaces.** Panels are white, rounded (12 px), with a soft shadow and no outline. No borders on one edge, no rule across the top of the page. Table rows are separated by spacing and a light row tint on hover, not lines. Gradients only, if anywhere, as a faint fill under the revenue line.

**Layout.** A Midnight top bar, 64 px high, with Sea Mist text and the current section filled in Sea Green with Midnight text. Content uses the full width below it on the page background, with 32 px gutters. Each section has a header line with its title, the count and the Add button on the right.

**Chosen mockup.** The student chose mockup C's dashboard and top bar (`docs/mockups/c-top-bar.html`) with mockup B's pipeline board (`docs/mockups/b-open-canvas.html`), because they like things to be colorful: C's dashboard has the row of stage tiles in their colors, and B's board has headers filled in each stage's color and a colored probability bar on every card. Where a choice comes up in the build, lean towards the brand colors over plain white and grey. `docs/mockups/chosen.html` and its screenshot `chosen.png` show the two together, and the build follows them. Only one navigation can be used, so the pipeline sits under C's top bar, without B's sidebar and its overdue note. The other screens (tables and record pages) follow C's denser style: 12 px corners, 8 px buttons. The pipeline keeps B's rounder cards (14 px corners) and stage-colored headers. C's top bar shows a search box, but a search across the whole app isn't in the intent, so it's left out; each table keeps its own search.

**Charts** (following the dataviz skill when built): one color per series, as in mockup C: the revenue line in darkened Cerulean over a faint Cerulean fill, Won bars in Sea Green next to Lost bars in Sea Mist, and Raspberry kept out of the charts. Every chart has a heading and labelled axes, so no color carries meaning on its own. Light grid lines, no chart borders, tooltips with full dollar amounts, and axis numbers in JetBrains Mono.

**Words.** Short labels in plain business English: "Add deal", "Log activity", "Mark done", "Delete contact?". No exclamation marks. Empty states say what to do: "No deals yet. Add one to start your pipeline."

**Feedback.** Saving shows a short message at the bottom of the screen ("Deal saved"). Errors say what went wrong and keep the form open with what was typed.

## Testing

`npm test` runs all three kinds and fails if any fails. Tests use their own database file and never touch `data/accountable.db`.

- **Backend (pytest):** stage rules S1 to S7, delete rules D1 to D5 including the counts in the previews, validation, moves and position renumbering, dashboard figures against a small known data set (including the 12-month window and the 7-day follow-up window), and the sample data's counts and spread.
- **Frontend (Vitest):** money and date formatting, late-deal display, table search and sort, the stage-to-probability fill in the deal form, and form validation messages.
- **End to end (Playwright with installed Chrome):** the app starts on the dashboard with sample data; add, search, sort, edit and delete for each table, with the delete dialog's counts; contact status filter; drag a deal between and within columns and check the totals, the stage, the probability and that it stays after a refresh; win a deal and see the close date, the contact's new status and the timeline entries; log an activity with a follow-up on a deal, see it on both timelines and on the dashboard, mark it done; and no console errors on any page.

Success criterion 8 in the intent, a person using it end to end in a real browser, comes after the tests pass.
