# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design that can be built and tested. The stack is in `docs/TECH_STACK.md` and the look follows the brand skill (`.claude/skills/brand`). Where this spec and the intent disagree, the intent wins and this spec gets fixed.

## Concerns (resolved)

These are the gaps, conflicts and risks found while writing the spec. Each one was reviewed with the product owner on 2026-12-26 and the decision below was agreed. The rest of the spec follows these decisions.

1. **Offline fonts.** The brand fonts come from Google Fonts, but the app has to work without an internet connection. *Decided:* bundle the fonts with the `@fontsource` npm packages so they're served locally. The app never loads anything from a CDN.
2. **Six stages, five brand colors.** The brand gives five colors in a fixed order for things side by side, but the pipeline has six stages. *Decided:* the four open stages take Sea Green, Marigold, Coral and Cerulean in brand order. Won takes Midnight, a solid "settled" color. Lost takes a muted grey-blue, Slate `#9AAEB4`, which is a tint of Midnight. Raspberry is kept for things that need attention: late deals, overdue follow-ups and delete buttons.
3. **White text on Cerulean and Raspberry fails contrast at small sizes.** It measures 3.96:1 and 3.62:1, against the 4.5:1 that WCAG AA asks for in body text. Sea Green, Marigold and Coral are also too light for text on white, as the brand says. *Decided:* the full brand colors are used for fills, chart marks and large or bold text, where 3:1 is enough. For small text and for buttons with white text, use the darkened "text" shades in the color table below, each checked at 4.5:1 or better on white and on the page background.
4. **Required links vs detach-on-delete.** The intent makes a contact's organization and a deal's organization and main contact required, but deleting can leave them empty. It also says the gap must be filled "the next time it's edited". *Decided:* only the full edit form enforces this. Quick changes are allowed while a gap is open: dragging a deal on the pipeline, changing its stage, marking a follow-up done and logging an activity. Otherwise dragging a deal with no main contact would be blocked, which would feel broken.
5. **"Pick one of their deals" isn't defined.** When an activity is logged on a contact, which deals can be picked? *Decided:* deals where the contact is the main contact, plus open deals at the contact's organization, with the main-contact ones listed first.
6. **The main contact can be at a different organization.** The intent doesn't say whether a deal's main contact must work at the deal's organization. *Decided:* the deal form lists contacts at the chosen organization by default. A "Show all contacts" switch allows anyone. The backend doesn't enforce a match, because a deleted or moved contact could break it anyway.
7. **How the funnel is counted.** "How much value reaches each stage" can be read more than one way. *Decided:* the value reaching a stage is the total value of deals currently at that stage or any later open stage, plus Won. Lost deals are left out. This needs no stage history, so it always matches the board.
8. **What counts as "upcoming".** *Decided:* the dashboard shows every follow-up that's overdue or due in the next 14 days and not done. Overdue come first, then by date. The first five show, and if there are more, a "Show all N" link (N being the total) expands the list in place (R10.5).
9. **Cancelling the lost reason.** Moving a deal to Lost asks for a reason. *Decided:* the dialog offers "Mark as lost" (with or without a reason) and "Cancel". Cancel puts a dragged card back where it came from, and leaves an edit form open with the stage unchanged.
10. **Stage-change entries are a fifth kind of record.** The intent lists four kinds of record, but timelines need a stored "Moved from Proposal to Negotiation" entry with a date. *Decided:* a `stage_changes` table that is never edited by hand. Deleting a deal deletes its stage changes, since they make no sense without it. Nothing else is ever deleted with a record, except the activities left with no links, as the intent says.
11. **"Today" and time zones.** Close dates, follow-ups, "late", "overdue" and the sample data all depend on today's date. *Decided:* dates are calendar dates with no time (`YYYY-MM-DD`), and "today" is the local date of the computer the app runs on. Activity times are local date-times. Since the browser and the server run on the same computer, they agree.
12. **A one-command start needs Node and uv.** "Someone non-technical can start Accountable with one command" assumes Node.js 24+ and uv are installed. *Decided:* `docs/STATUS.md` lists both, with a link to each installer. The first `npm run dev` installs the Python and npm dependencies and creates the database with the sample data. If uv or Node is missing, it fails with a plain message saying what to install.
13. **Won and Lost on the board.** The board's totals count open deals only. *Decided:* after the mockups, Won and Lost share one Closed column, split into a Won section and a Lost section, and the intent was changed to match. Dropping a card on a section sets that stage. The column shows the value won and lost but no expected revenue. To keep it readable, it shows only deals closed in the last 90 days, and says so. The deals table always shows every deal.
14. **Won/lost chart colors.** The first design had Won in Sea Green and Lost in Slate. The dataviz skill's color checker found that pair too hard to tell apart for colour-blind readers (ΔE 5.9). *Decided:* Won is Midnight and Lost is Slate in the bar chart (ΔE 39.9), which also matches their stage colors.
15. **The chosen design.** Three mockups were made, and the product owner chose a mix of them on 2026-12-26: mockup 2's top bar and dashboard, with mockup 3's headline tiles and pipeline board. *Decided:* `docs/mockups/mockup-4-combined.html` (and its `.png`) is the visual reference for the shell, the dashboard and the pipeline. Where it and this spec disagree, this spec wins. Mockups 1 to 3 are kept for the record only.
16. **Card order in the Closed column.** The visual design first said won cards show newest close first, but R7.4 says a card stays wherever it's dropped. *Decided (from the plan, 2026-12-26):* R7.4 holds for every column and section. The Won and Lost sections are ordered by position, like the open columns, and start out ordered newest close first (R11.3). Because the column hides deals closed more than 90 days ago, a drop index counts only the cards on show; the server places the card among them and keeps the hidden ones after.
17. **Five follow-ups, not eight.** Concern 8 first said "Show all" appears after 8, while R10.5 said five at a time. *Decided (from the plan, 2026-12-26):* five, then "Show all N". Concern 8 was fixed to match.
18. **No separate pipeline router.** The repository layout first named a `pipeline` router, but the API puts the move at `POST /api/deals/{id}/move`. *Decided (from the plan, 2026-12-26):* the move lives in the deals module (`crm/deals.py`) and calls the stage-move logic in `crm/pipeline.py`. There is no pipeline router.
19. **A hand-set probability in the deal form.** R5.8 keeps a probability the user edited in the form, but the backend can't tell from a save whether the user touched the field. *Decided (from the plan, 2026-12-26):* the form decides. When the stage changes in the form, the probability field takes the new stage's usual value; if the user then edits the probability, their value is kept. An edit made before the stage changes is replaced, as the intent says ("kept until the stage changes"). The form sends whatever the field holds. `PUT /api/deals/{id}` uses the probability it's sent. `POST /api/deals/{id}/move` and the deal page's stage selector always use the new stage's usual probability.
20. **Code layout for growth.** The first layout grouped code by technical layer (all routers together, all services together, one schemas file, one tables file, loose modules at the top of `app/`). That works for four record types, but Accountable will grow into a Business OS with ERP, and every new feature would touch four places while the shared files kept growing. *Decided (product owner, 2026-12-26):* group by domain and feature, with a small shared core, as in the repository layout below. Each feature keeps its models, queries and routes (backend) or its hooks, schema, pages and components (frontend) together. ERP will be a new `backend/app/erp/` and new frontend features; Supabase will change only `core/db.py`; sign-in will be a new module in `core/`. No extra abstractions are added for this: no base classes, repositories, generic CRUD helpers or barrel files.
21. **Where a card goes when its stage changes without a drag.** A drag says where the card lands, but the deal form, the deal page's stage selector and reopening a won or lost deal don't. *Decided (from the plan review, 2026-12-26):* the card goes to the top of its new column or section, the same as a deal added from a column (R7.7).
22. **Using the board with a keyboard.** R12.3 asks for everything to work with a keyboard, which includes the board. *Decided (from the plan review, 2026-12-26):* dnd-kit's keyboard support is switched on, so a focused card can be picked up with Space or Enter, moved with the arrow keys between and within columns and sections, dropped with Space or Enter, and put back with Escape. The deal page's stage selector stays a second keyboard path for changing a stage.
23. **The close date when the deal form moves a deal to Won or Lost.** R7.5 sets the close date to today on Won or Lost, but the edit form also sends a close date, so the backend can't tell whether the user meant the old date or typed a new one. *Decided (from the plan review, 2026-12-26):* the same rule as concern 19. When the stage in the form changes to Won or Lost, the form fills in today's date, which the user can still change before saving; `PUT /api/deals/{id}` saves the close date it's sent. A drag and the stage selector always set today.
24. **Choosing Lost in the deal form.** Concerns 9 and 23 left open when the reason is asked for and where it's kept. *Decided (from the plan review, 2026-12-26):* the reason dialog opens as soon as Lost is chosen in the form's stage field. "Mark as lost" sets the stage and fills the form's Lost reason field; Cancel puts the stage field back. While the stage is Lost, the form shows the Lost reason field, so an existing reason can be edited. `PUT /api/deals/{id}` carries `lost_reason`, which is saved only when the stage is Lost and cleared otherwise.
25. **Phone numbers made only of punctuation.** R5.5 allowed 7 to 20 characters of digits and punctuation, so `(((-)))` passed. *Decided (from the fourth review, 2026-12-26, when the owner asked for its findings to be fixed):* at least 7 of the characters must be digits, on both the backend and the form.
26. **A closed deal dated after today.** Concern 23 lets the form keep a close date after today on a Won or Lost deal, which then fell outside every month the dashboard shows. *Decided (from the fourth review, 2026-12-26, when the owner asked for its findings to be fixed):* it counts in the current month (R10.3a).
27. **Compact money outside charts and tiles.** R12.5 said cards show `$48,500`, but the visual design shows compact money on pipeline cards and column headers, and the funnel and global search's deal lines use it for space too. *Decided (from the fourth review, 2026-12-26, when the owner asked for its findings to be fixed):* compact money on pipeline cards, column headers, the funnel and global search; full money in tables, forms and record pages (R12.5).

## Requirements

Each requirement has an ID so the plan and tests can point to it. "Must" means the MVP isn't done without it.

### R1 Running the app

- R1.1 `npm run dev` starts the backend and frontend together on Mac, Linux and Windows, and prints the address to open, `http://localhost:5173`.
- R1.2 On first start, with no database file, the backend creates the database and fills it with the sample data. A database file that already exists is never refilled on start, even if every record in it has been deleted.
- R1.3 `npm run seed` deletes all data and reloads the sample data, with dates relative to today. It works whether or not the app is running. Open pages pick up the change the next time they load data.
- R1.4 Every change is saved to the database at once. It's still there after a refresh and after a restart.
- R1.5 The app makes no network requests beyond `localhost`.
- R1.6 `npm test` runs every frontend, backend and end-to-end test against a separate test database, and exits non-zero if any fail.

### R2 Layout and navigation

- R2.1 A top bar on every screen holds the Accountable wordmark and tabs for Dashboard, Organizations, Contacts, Deals and Pipeline, and shows which one is open.
- R2.2 The same top bar has the global search box (R8) on the right.
- R2.3 The dashboard is the landing page (`/`).
- R2.4 Every record page has its own URL, so a refresh or the browser's back button returns to the same place.
- R2.5 The layout is designed for screens 1280px wide and up and still works at 1024px. No phone layout.

### R3 Tables (Organizations, Contacts, Deals)

- R3.1 Each table has a search box that filters rows as you type, case-insensitively, across the text columns.
- R3.2 Clicking a column heading sorts by it. Clicking again reverses it. An arrow shows the sort. Default sorts: organizations and contacts by name; deals by close date, soonest first.
- R3.3 Each table has a "New …" button that opens the form for a new record.
- R3.4 Each row has Edit and Delete actions. Clicking anywhere else on the row opens the record's page.
- R3.5 All rows load at once, with no pagination. With a few hundred rows, search and sort respond with no visible delay.
- R3.6 A header shows the number of rows, for example "42 contacts" or "8 of 42 contacts" while filtered.
- R3.7 An empty table, or a search with no results, shows a short message and, if there are no records at all, the "New …" button.

Columns:

| Table | Columns |
|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count), Open value |
| Contacts | Name, Organization, Job title, Email, Phone, Status |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date |

- R3.8 Contacts has a status filter: All, Lead, Qualified, Customer, with a count on each. It combines with the search.
- R3.9 Deals has a stage filter: All open (the default), All, and one for each stage.
- R3.10 A late deal (still open after its close date) shows a Raspberry "Late" badge next to its close date.
- R3.11 Missing links show as plain text in a muted color: "No organization", "No main contact".

### R4 Record pages

- R4.1 **Organization page:** name, industry, website (opens in a new tab), notes. The open pipeline value and expected revenue. A list of its contacts and a list of its deals, each linking to their pages, with "New contact" and "New deal" buttons that fill in this organization. A combined timeline (R6) of every activity linked to its contacts or deals and every stage change on its deals.
- R4.2 **Contact page:** name, status, job title, email (`mailto:` link), phone, organization (link, or "No organization"). The deals they're the main contact on. Their timeline. A "Log activity" button.
- R4.3 **Deal page:** name, stage, value, probability, expected revenue, close date (labelled "Expected close" while open and "Closed" when Won or Lost), organization and main contact (links or gaps), the lost reason when Lost, and a Late badge when late. A stage selector that changes the stage on the spot, as a drag does. Its timeline. A "Log activity" button.
- R4.4 Each record page has Edit and Delete buttons. After a delete, the app returns to that record's table.

### R5 Forms and validation

- R5.1 New and edit forms open in a dialog over the current screen. Saving closes it, shows a short confirmation ("Deal saved") and updates every screen that shows the record.
- R5.2 Required fields are marked. Saving with one missing, or with a badly formatted email, website or phone, keeps the dialog open and says what's wrong next to the field, such as "Enter an email address".
- R5.3 Required fields:
  - Organization: name.
  - Contact: name, email, organization.
  - Deal: name, organization, main contact, stage, value, close date.
  - Activity: type, description, date and time, and at least one of contact or deal.
- R5.4 The backend checks the same rules and rejects invalid data with a 422 and a message per field, so the rules can't be skipped. Quick changes (concern 4) are checked only on the fields they change.
- R5.5 Formats: email is `name@domain.tld`. A website is a domain or URL; `https://` is added if missing. A phone has 7 to 20 characters of digits, spaces, `+`, `-`, `(`, `)` and `.`, at least 7 of them digits (concern 25). A value is a whole number of dollars from 0 to 100,000,000. A probability is a whole number from 0 to 100.
- R5.6 A record with a gap (concern 4) opens its edit form with the empty field marked, and can't be saved until it's filled.
- R5.7 New deal defaults: stage New (or the column it was added from), the stage's probability, close date 30 days from today.
- R5.8 Changing the stage in the deal form sets the probability to the new stage's usual value, replacing any earlier edit. A probability edited after the stage changes is kept. A probability set by hand is kept until the stage next changes (R7.3). The form works this out and sends the final probability; the backend saves what it's sent (concern 19).
- R5.9 Text fields have sensible length limits: names 120 characters, notes and descriptions 5,000.

### R6 Activities and timelines

- R6.1 "Log activity" is available on contact and deal pages. The form has: type (Note, Call, Email, chosen with three buttons), description, date and time (default: now), contact, deal, and an optional follow-up date.
- R6.2 Logged from a deal: the deal is filled in, and the contact is filled with the deal's main contact (can be changed or cleared).
- R6.3 Logged from a contact: the contact is filled in, and the deal is optional, picked from the list in concern 5.
- R6.4 A timeline lists entries newest first. Each entry shows an icon for its type, the description, the date, and links to the other records it's linked to (for example, on a contact's timeline: "on Acme renewal"). A follow-up shows its date and a "Done" checkbox. An overdue follow-up is marked in Raspberry.
- R6.5 The same activity appears on the timeline of every record it's linked to, and on the organization timeline of those records' organizations, once only even if it's linked through both a contact and a deal.
- R6.6 Activities can be edited and deleted from any timeline they appear on. Deleting asks first.
- R6.7 Stage-change entries appear on the deal's timeline and its organization's, and in the dashboard's recent activity, as "Moved from Proposal to Negotiation", plus "Reason: …" for Lost when a reason was given. They can't be edited or deleted.
- R6.8 Marking a follow-up done, from a timeline or the dashboard, saves at once and removes it from the dashboard's follow-ups. It can be unmarked from the timeline.

### R7 Pipeline

- R7.1 A board with one column for each open stage, left to right: New, Qualified, Proposal, Negotiation. Then a Closed column with a Won section above a Lost section, showing deals closed in the last 90 days (concern 13).
- R7.2 Each card shows the deal's name, value, organization, the main contact's initials, close date and, for open deals, probability. A late deal shows a "Late" badge with its close date. A lost deal shows its lost reason. Clicking a card opens the deal's page.
- R7.3 Dragging a card to another column, or to the Won or Lost section, changes the deal's stage, sets its probability to the new stage's usual value and records a stage change. The figures update at once, before the server replies. If the server rejects the move, the card goes back and an error message says why.
- R7.4 A card can be dropped anywhere in any column or section, including higher or lower in its own, and stays exactly there after a refresh. This holds for the Won and Lost sections too (concern 16). Moving within a column or section doesn't count as a stage change.
- R7.5 Moving to Won or Lost (by drag, the stage selector or the form) sets the close date to today. Moving to Lost first asks for a reason (concern 9). Moving out of Won or Lost leaves the close date as it is and clears the lost reason. In the deal form, choosing Won or Lost fills in today's date, which can still be changed before saving (concern 23).
- R7.6 A summary above the board shows open deals: count, total value and expected revenue. Each open column's header shows its count, total value and expected revenue, and a bar showing its value against the largest open column. The Closed column's header shows the value won and lost with a bar splitting the two, and each section shows its count and value (concern 13). All of them update as soon as a card moves.
- R7.7 Each open column has an "Add deal" button that opens the new deal form with that stage set. The new deal goes to the top of the column. A deal created anywhere else (the Deals table, an organization page) also goes to the top of its stage's column.
- R7.8 A deal's new position is saved by the server, which renumbers the cards in the affected columns, so positions never collide. In the Won and Lost sections, the drop index counts only the cards on show, and deals hidden by the 90-day limit stay after them (concern 16). A stage change made without a drag (the deal form, the stage selector, reopening) puts the card at the top of its new column or section (concern 21). Deleting a deal renumbers the rest of its column, so positions have no gaps.

### R8 Global search

- R8.1 The header search box searches organization, contact and deal names as you type, from the first character, case-insensitively, matching anywhere in the name.
- R8.2 Results show in a dropdown grouped by kind, up to 5 per kind, each with a little context (a contact's organization, a deal's stage and value).
- R8.3 Clicking a result opens its page and clears the box. With no results, it says "No matches".

### R9 Deleting

- R9.1 Every delete asks first in a dialog that names the record and says what will happen to linked records. The dialog shows only the lines that apply, with real counts, for example:
  - "4 contacts and 3 deals will be left with no organization." (organization)
  - "2 deals will be left with no main contact." (contact)
  - "5 activities will be deleted because they're linked to nothing else." (contact or deal)
  - "This can't be undone."
- R9.2 The backend works out the counts (`GET …/delete-preview`) so the dialog matches what will happen.
- R9.3 The delete removes only the record, its stage changes (for a deal) and activities left with no link, in one transaction. Other records lose their link but stay.

### R10 Dashboard

- R10.0 **Summary headline** at the top of the dashboard: today's date, then one sentence built from the data, such as "Good afternoon. December is up 21% on November, with 4 follow-ups waiting on you." The greeting follows the time of day (morning before 12:00, afternoon before 18:00, then evening). It says "down" when this month is behind last month, leaves out the comparison when last month had no wins, and says "and nothing is overdue" when no follow-up is overdue.
- R10.1 **Headline figures**, four tiles across the top, each with a small visual:
  - Open pipeline: total value of open deals, with the count and the number late. A thin bar split by stage shows where the value sits.
  - Expected revenue: sum of value × probability over open deals. A thin bar shows it as a share of the open value, with the percentage.
  - Won this month: revenue won since the 1st of this month, with the change against last month. A sparkline shows revenue won over the 12 months.
  - Win rate: won ÷ (won + lost) by count, over deals closed in the last 12 months, with the counts. A thin bar splits won and lost. With no deals closed in that time, the tile says "No closed deals yet".
  - When last month had no wins, "Won this month" leaves out the change, as the summary headline does.
- R10.2 **Revenue won** line chart: revenue won per month, by close date, for the 12 months ending with this month. The current month's point is drawn as partial (hollow).
- R10.3 **Deals won and lost** bar chart: deals won and deals lost per month, side by side, same 12 months.
- R10.3a A Won or Lost deal counts in the month of its close date; one whose close date is after today (the form allows it, concern 23) counts in the current month, since it has already closed (concern 26).
- R10.4 **Pipeline by stage**: a funnel of the four open stages and Won, one segment per stage, narrowing from each stage's value to the next, with the value reaching it (concern 7) and its deal count beside it.
- R10.5 **Follow-ups**: overdue and upcoming follow-ups (concern 8), the first five, with a "Show all N" link when there are more, each with its date, description, linked record and a Done checkbox. Overdue ones are marked "Overdue" in Raspberry.
- R10.6 **Recent activity**: the latest activities and stage changes, newest first, each linking to its record. Five show across the panel as a horizontal timeline.
- R10.7 Every figure comes from the backend's dashboard endpoint and reflects the data as it is when the dashboard loads. Marking a deal Won, or adding a follow-up, shows on the dashboard the next time it's opened.
- R10.8 Hovering a chart mark shows a tooltip with its month and exact figures.

### R11 Sample data

- R11.1 The sample data is made by code, with a fixed random seed, so it's the same every time apart from its dates, which are relative to the day it's created.
- R11.2 It contains about:
  - 16 organizations across industries such as fintech, healthcare, logistics, retail, manufacturing, education, media and professional services, with plausible made-up names. No real company names.
  - 50 contacts, 2 to 5 per organization, about 40% leads, 25% qualified and 35% customers, plus 2 contacts with no organization to show the gap.
  - 45 deals from $5,000 to $200,000: about 20 open across all four open stages, 4 or 5 of them late, closing over the next 4 months; about 18 won and 7 lost, closed over the past 12 months, with a lost reason on most lost deals. Every month of the last 12 has at least one win, so the charts have no holes.
  - 150 activities spread over the past 12 months, mostly linked to a contact and a deal, with about 8 follow-ups due in the next 2 weeks, 4 overdue, and some done.
  - Stage changes for every deal not at New, with dates in order and before the close date.
- R11.3 Card order on the board starts out sorted by close date in each column: soonest first in the open columns, newest first in the Won and Lost sections.

### R12 Quality

- R12.1 No errors or warnings in the browser console during normal use.
- R12.2 Every screen loads in under a second on the sample data.
- R12.3 Everything can be reached and used with a keyboard (tab, enter, escape), including moving cards on the board (concern 22), focus is always visible, and text meets WCAG AA contrast. This doesn't add keyboard shortcuts, which are out of scope.
- R12.4 Copy follows the brand tone: plain business English, short labels, no jargon, no exclamation marks.
- R12.5 Money is always shown with its currency: `$48,500` in tables, forms and record pages; `$1.2M` or `$48.5K` in chart axes, headline tiles, the dashboard funnel, pipeline cards, pipeline column headers and global search's deal lines (concern 27).

## Design

### Architecture

```
Browser (React SPA, :5173) --/api--> FastAPI (:8000) --SQLAlchemy Core--> SQLite file
```

- Vite's dev server serves the frontend and sends `/api/*` to the backend, so the browser sees one address and there's no CORS setup.
- The root `package.json` runs `concurrently` to start `uv run uvicorn backend.app.main:app --port 8000` and `npm run dev -w frontend`.
- The database file lives at `data/accountable.db` (git-ignored). The `ACCOUNTABLE_DB` environment variable overrides the path; the tests set it to a temporary file.
- Tables are created with SQLAlchemy Core's `metadata.create_all` on start. There are no migrations yet. When the schema changes during the MVP, `npm run seed` rebuilds the database: inside the existing file and in one transaction, it drops and re-creates every table and reloads the sample data. It never deletes the file, so it works while the app is running, including on Windows.

### Repository layout

The code is grouped by domain and feature, not by technical layer (concern 20). The MVP is one domain, CRM. Later domains, such as ERP, sit next to it.

```
package.json              root scripts and npm workspace
pyproject.toml, uv.lock   Python project
backend/
  app/
    main.py               builds the app, includes each domain's router, startup (create tables; seed only if the database file is new, R1.2)
    core/                 needed by every domain; never imports from one
      config.py           environment variables
      db.py               engine, metadata, connection dependency, SQLite pragma
      clock.py            today() and now()
      validators.py       email, website and phone rules
    crm/                  the MVP
      __init__.py         the CRM router, combining the feature routers
      tables.py           the five CRM tables
      stages.py           stage constants
      records.py          find, get_or_404 and require_exists, the record lookups every feature module makes
      organizations.py    one module per feature: its Pydantic models, queries and routes
      contacts.py
      deals.py            including the pipeline move
      activities.py
      pipeline.py         stage moves and positions, used by deals.py
      deleting.py         delete rules and previews across record types
      timelines.py
      search.py
      dashboard.py
      seed.py             sample data, also run by `npm run seed`
  tests/
    core/, crm/           pytest, mirroring app/
frontend/
  src/
    main.tsx
    app/                  App, routes, query client, the shell (top bar, tabs)
    shared/               no domain knowledge; never imports from a feature
      api.ts              fetch wrapper, 422 to field errors
      format.ts           money and dates
      validators.ts       email, website and phone rules, matching the backend's
      DataTable.tsx       table with search, sort, filters, count and row actions
      ui/                 buttons, badges, dialogs, fields, skeletons, empty and error states
    features/             one folder per feature: its API hooks and types, Zod schema, pages and components
      organizations/
      contacts/
      deals/              including stage constants, the deal form and the lost-reason dialog
      activities/         activity form, timeline, deal picker
      pipeline/           board, columns, cards, board calculations
      dashboard/          dashboard page, charts, summary headline
      search/             global search
    styles/               tokens and global CSS
  Unit tests (Vitest) sit beside the file they test, as `*.test.ts(x)`.
e2e/                      Playwright Test
data/                     SQLite file (git-ignored)
```

Rules that keep it modular without extra layers:

- Imports go one way. Backend: `main` → domains → `core`. Frontend: `app` → `features` → `shared`. Features may import each other where it's natural, such as the deal page using the activities timeline.
- A feature is one module until it's too long to read comfortably, roughly 400 lines; then it becomes a package of the same name (`crm/deals/routes.py`, `crm/deals/schemas.py`) without changing anything else.
- Logic gets its own module only when several features share it (`pipeline.py`, `deleting.py`, `timelines.py`). Otherwise queries live beside the routes that use them.
- No base classes, repository layers, generic CRUD helpers or barrel `index.ts` files.

### Libraries

| Need | Library |
|---|---|
| Routing | React Router v7 (v6 prints upgrade warnings to the console, which R12.1 doesn't allow) |
| Server data and caching | TanStack Query |
| Tables (sort, filter) | TanStack Table |
| Forms and validation | React Hook Form with Zod |
| Dialogs, dropdowns, tooltips, popovers, selects | Radix UI primitives |
| Drag and drop | dnd-kit (`@dnd-kit/core`: draggable cards and droppable columns and sections), with its keyboard sensor and a custom coordinate getter (concern 22) |
| Charts | Recharts |
| Dates | date-fns |
| Icons | lucide-react |
| Toasts | Sonner |
| Fonts | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| Backend | FastAPI, Pydantic, SQLAlchemy Core, uvicorn |
| Tests | Vitest with Testing Library, pytest with FastAPI's TestClient, Playwright Test |

Styling is plain CSS modules with CSS custom properties for the design tokens. That's enough for this size of app and adds no dependency.

### Data model

All IDs are integers. `created_at` and `updated_at` are local date-times set by the backend. Dates are `YYYY-MM-DD`.

**organizations**

| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| name | text, not null | |
| website | text, null | normalised to start with `https://` |
| industry | text, null | free text, with a suggestion list in the form |
| notes | text, null | |
| created_at, updated_at | datetime | |

**contacts**

| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| name | text, not null | |
| email | text, null in the database | required by the form and API on save; null only on old data |
| phone | text, null | |
| job_title | text, null | |
| organization_id | int FK → organizations, null, ON DELETE SET NULL | required on save (R5.6) |
| status | text, not null | `lead`, `qualified`, `customer` |
| created_at, updated_at | datetime | |

**deals**

| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| name | text, not null | |
| organization_id | int FK, null, ON DELETE SET NULL | required on save |
| contact_id | int FK → contacts, null, ON DELETE SET NULL | the main contact; required on save |
| stage | text, not null | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| value | int, not null | whole US dollars |
| probability | int, not null | 0–100 |
| close_date | date, not null | expected while open, actual when Won or Lost |
| lost_reason | text, null | |
| position | int, not null | order within its stage column, 0 at the top |
| created_at, updated_at | datetime | |

**activities**

| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| type | text, not null | `note`, `call`, `email` |
| description | text, not null | |
| occurred_at | datetime, not null | |
| contact_id | int FK, null, ON DELETE SET NULL | |
| deal_id | int FK, null, ON DELETE SET NULL | at least one of contact_id, deal_id |
| follow_up_date | date, null | |
| follow_up_done | bool, not null, default false | |
| created_at, updated_at | datetime | |

**stage_changes**

| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| deal_id | int FK, not null, ON DELETE CASCADE | |
| from_stage | text, not null | |
| to_stage | text, not null | |
| lost_reason | text, null | copied when to_stage is `lost` |
| changed_at | datetime, not null | |

SQLite foreign keys are switched on for every connection (`PRAGMA foreign_keys=ON`), with a busy timeout of a few seconds. Python's built-in SQLite driver doesn't start transactions the way SQLAlchemy expects (it begins one only before the first write, so reads and table changes fall outside it). `core/db.py` therefore uses SQLAlchemy's documented pysqlite recipe: the driver's own transaction handling is switched off and every transaction starts with `BEGIN IMMEDIATE`. That makes a reset by `npm run seed` atomic (the app never sees missing tables), makes a move's read-then-renumber atomic, and means a second writer waits at `BEGIN`, where the busy timeout applies, instead of failing part-way. At one user's scale, one writer at a time costs nothing. The delete services still null the links and remove orphaned activities explicitly, in one transaction, so the rules are in tested code and not only in the schema.

Derived values, never stored: expected revenue (`value × probability / 100`, rounded to whole dollars), late (`stage` open and `close_date < today`), overdue (`follow_up_date < today` and not done).

Stage constants live in one place on each side (`backend/app/crm/stages.py`, `frontend/src/features/deals/stages.ts`) with key, label, usual probability, color and whether it's open.

### API

JSON over `/api`. Errors use FastAPI's standard shape. A 422 carries a message per field, and the form shows each one next to its field.

| Method and path | Purpose |
|---|---|
| `GET /api/organizations` | all, with contact count, open deal count and open value |
| `POST /api/organizations` | create |
| `GET /api/organizations/{id}` | one, with its contacts, deals and open figures |
| `PUT /api/organizations/{id}` | update |
| `GET /api/organizations/{id}/delete-preview` | counts for the delete dialog |
| `DELETE /api/organizations/{id}` | delete (R9) |
| `GET /api/organizations/{id}/timeline` | combined timeline |
| `GET/POST /api/contacts`, `GET/PUT/DELETE /api/contacts/{id}`, `…/delete-preview`, `…/timeline` | same pattern; list includes organization name |
| `GET/POST /api/deals`, `GET/PUT/DELETE /api/deals/{id}`, `…/delete-preview`, `…/timeline` | same pattern; list includes organization and contact names and expected revenue |
| `POST /api/deals/{id}/move` | `{stage, index, lost_reason?}`: change stage and/or position. `index` is the card's final position in the destination list as the board shows it (for Won and Lost, visible cards only), counted after the card is taken out of its old place: 0 is the top. Applies R7.3–R7.5 and R7.8, records a stage change if the stage changed, and returns the updated deal |
| `POST /api/activities`, `PUT/DELETE /api/activities/{id}` | create, update, delete |
| `PATCH /api/activities/{id}/follow-up` | `{done}` |
| `GET /api/search?q=` | up to 5 per kind |
| `GET /api/dashboard` | every dashboard figure in one response |

`PUT /api/deals/{id}` with a changed stage goes through the same stage-move service as `move`, so the lost reason, position and stage-change rules are the same however the stage changes. The differences are the probability and the close date: `move` always sets the new stage's usual probability and, for Won or Lost, today's date, while `PUT` saves the probability and close date the form sends (concerns 19 and 23).

A timeline response is a list of entries, newest first: `{kind: "activity" | "stage_change", id, at, …}`, with each activity's linked contact and deal names included. Entries with the same time are ordered newest record first, so the order never changes between loads.

The dashboard response:

```json
{
  "open": {"count": 21, "value": 1480000, "expected": 612500},
  "won_this_month": {"count": 2, "value": 96000, "last_month_value": 71000},
  "win_rate": 0.72,
  "months": [{"month": "2026-01", "won_count": 2, "won_value": 84000, "lost_count": 1}],
  "funnel": [{"stage": "new", "count": 21, "value": 1480000}],
  "follow_ups": [{"activity_id": 7, "date": "2026-12-20", "overdue": true, "description": "…", "contact": {…}, "deal": {…}}],
  "recent": [{"kind": "stage_change", "at": "…", "text": "Moved from Proposal to Negotiation", "deal": {…}}]
}
```

### Frontend behaviour

- TanStack Query caches each list and record. After any save, move or delete, every active query is refetched (lists, records, timelines, dashboard), so every screen agrees without keeping a list of which queries each change affects. A delete first leaves the deleted record's page and drops that record's own queries, so nothing asks for a record that no longer exists.
- The pipeline uses optimistic updates. The board reorders and the totals recalculate from local state right away. On error the old state comes back and an error toast shows. Board moves are sent one at a time, in the order they were made (a TanStack Query mutation scope), and the board refetches only after the last pending move settles, so quick moves in a row never snap back or reach the server out of order.
- Table search, sort and filters run in the browser on the loaded rows. Their state goes in the URL query string (`?q=acme&status=lead&sort=name`), so a refresh keeps it.
- Global search waits 150 ms after typing stops, then calls `/api/search`.
- Forms use one Zod schema per record type, matching the backend's rules. The backend stays the authority. The email, website and phone rules (R5.5) are written once on each side (`core/validators.py`, `shared/validators.ts`) rather than taken from a library such as `email-validator`, so both sides accept exactly the same input.
- Money and dates are formatted in one module (`shared/format.ts`) with `Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0})`. Dates show as `Dec 26, 2026`, or `Today`, `Yesterday` and `Tomorrow` when close.

### Visual design

The brand skill takes priority over everything below. The visual reference is `docs/mockups/mockup-4-combined.html` (concern 15).

**Feel.** Calm, precise and confident: a light, airy workspace on the pale page background, white rounded panels with no outlines, Midnight ink, and the brand colors used for meaning (stages, status, alerts) rather than decoration. Numbers are set in JetBrains Mono so figures line up and read like data. An editorial touch on the dashboard: its summary headline is set large in Instrument Serif. That's the only Instrument Serif in the app.

**Color tokens**

| Token | Value | Use |
|---|---|---|
| `--page` | `#F0F4F5` | page background |
| `--panel` | `#FFFFFF` | panels, cards, dialogs, table backgrounds |
| `--ink` | `#073B4C` Midnight | text, icons, the active tab |
| `--ink-muted` | `#4F6D78` | secondary text, gaps such as "No organization" (5.5:1 on white, 5.0:1 on the page background; the mockups' `#5B7A85` was only 4.15:1 on the page background) |
| `--ink-on-dark` | `#CDD8DB` Sea Mist | text on Midnight fills where white is too stark |
| `--line` | `#E3EAEC` | table row dividers, input borders |
| `--sea-green` | `#06D6A0` | primary buttons (Midnight text), New stage, Customer, positive change |
| `--sea-green-text` | `#037C5C` | Sea Green as small text on light backgrounds |
| `--marigold` | `#FFC145` | Qualified stage, Lead status, the second chart series |
| `--marigold-text` | `#896825` | Marigold as small text |
| `--coral` | `#F78C6B` | Proposal stage, the third chart series |
| `--coral-text` | `#A05A45` | Coral as small text |
| `--cerulean` | `#118AB2` | Negotiation stage, Qualified status, links, focus rings |
| `--cerulean-text` | `#0E7699` | links and small Cerulean text |
| `--raspberry` | `#EF476F` | Late and Overdue badges, error borders |
| `--raspberry-text` | `#C33A5B` | error messages, delete button fill (white text) |
| `--slate` | `#9AAEB4` | Lost stage (Midnight text) |

Stage colors: New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean, Won Midnight, Lost Slate (concern 2). Contact status colors: Lead Marigold, Qualified Cerulean, Customer Sea Green. Badges are pill-shaped, with a tinted background (the color at 9% opacity on white; 18% was too strong for the darker text shades to reach 4.5:1, which the contrast test checks) and the `-text` shade for the label, so they meet contrast at small sizes.

Gradients: none, except an optional soft fill under the revenue line in the line chart (Sea Green at 25% fading to 0%).

**Type**

| Role | Font | Size and weight |
|---|---|---|
| Page title | Instrument Sans | 28px, 600 |
| Panel title | Instrument Sans | 16px, 600 |
| Body, labels, table text | Instrument Sans | 14px, 400 or 500 |
| Small text, table headings | Instrument Sans | 12px, 500, uppercase with 0.04em spacing for table headings |
| Headline figures | JetBrains Mono | 26px, 600 |
| Money, counts, percentages, dates in tables and cards | JetBrains Mono | 13–14px, 500, tabular figures |
| Accent | Instrument Serif | 40px, line height 1.12; used once, for the dashboard's summary headline (R10.0), with the change ("up 21%") in italic Sea Green text `#037C5C` |

**Shape and spacing.** 8px spacing grid. Panels have 16px corners and 24px padding; pipeline column headers have 12px corners. Cards and inputs have 8px corners. Buttons and badges are fully rounded. Depth comes from the white-on-pale contrast plus a very soft shadow (`0 1px 2px rgba(7,59,76,.06)`) on cards being dragged and on dialogs only. No borders on one edge of a panel, and no rule across the top of the page.

**App shell.** A white top bar, 68px high, across the full width. On the left, the Accountable wordmark (Instrument Sans 19px, 600, Midnight, with a small Midnight rounded square holding a Sea Green dot). Next to it, the five sections as text tabs: muted text, and the active one in white on a Midnight pill. On the right, the global search, 340px wide, on the page color. Below the bar, the page content on the page background with 32px side padding, up to 1440px wide. Pages other than the dashboard start with their 28px title.

**Buttons.** Primary: Sea Green fill, Midnight text ("New deal", "Save"). Secondary: white fill, Midnight text, `--line` border. Destructive: `--raspberry-text` fill, white text ("Delete"). Icon buttons in table rows are Midnight at 60% and become 100% on hover, each with a tooltip.

**Dashboard.**

```
SATURDAY, DECEMBER 26
Good afternoon. December is up 21% on November,           (Instrument Serif, 40px)
with 4 follow-ups waiting on you.
┌──────────────┬──────────────┬──────────────┬──────────────┐
│ Open pipeline│ Expected rev.│ Won this mon.│ Win rate     │  headline tiles
│ ▬▬▬▬ by stage│ ▬▬▬── share  │ ∿∿ sparkline │ ▬▬▬▬─ won/lost│
└──────────────┴──────────────┴──────────────┴──────────────┘
┌──────────────────────────────────────────────────────────┐
│ Revenue won, last 12 months (line, full width)           │
└──────────────────────────────────────────────────────────┘
┌──────────────────┬──────────────────┬────────────────────┐
│ Pipeline by stage│ Deals won and    │ Follow-ups         │
│ (funnel)         │ lost (bars)      │ (5, then Show all) │
└──────────────────┴──────────────────┴────────────────────┘
┌──────────────────────────────────────────────────────────┐
│ Recent activity (horizontal timeline of 5)               │
└──────────────────────────────────────────────────────────┘
```

- Summary headline (R10.0): the date as a small uppercase eyebrow in muted text, then the sentence in Instrument Serif 40px on the page background, not in a panel, up to about 980px wide.
- Headline tiles: white, 16px corners. A 12px muted label, the figure in JetBrains Mono 26px, the small visual (an 8px rounded bar, or a 140px sparkline in Sea Green), then a 12px line of detail. "Late" counts are in Raspberry text; the month-on-month change is Sea Green text with ▲ when up, Raspberry text with ▼ when down.
- Line chart: full width, 300px high. Sea Green 3px line with 5px points, soft area fill, light horizontal gridlines only, y axis in compact money, x axis as month abbreviations (`Jan`, with the year shown under January). The latest point is hollow and labelled with its value.
- Bar chart: Won in Midnight, Lost in Slate (concern 14), grouped per month, 4px rounded tops, legend top right, months as single letters.
- Funnel: one trapezoid per stage in the stage's color (Negotiation in `--cerulean-text` so its white label passes contrast), each narrowing to the next stage's width, the stage name centred inside, and the value (JetBrains Mono) and deal count on the right.
- Follow-ups: a list with a checkbox, description (one line, cut short with an ellipsis), contact and deal in muted text, and the date on the right. Overdue rows carry a Raspberry "Overdue" badge and their date in Raspberry text. When there are more than five, a "Show all 8" link (with the real total) in `--cerulean-text` below.
- Recent activity: five entries side by side on a horizontal line, each with a 34px round type icon (stage changes in solid Midnight), the day and time, the text, and the deal and organization in muted text.

**Tables.** Each table sits in one white panel. The panel's header row has the search input on the left, filter chips next to it (Contacts and Deals), the row count, and the primary "New …" button on the right. Rows are 48px with a `--line` divider between rows and a `--page` tint on hover. Status and stage show as badges. Money and dates are right-aligned in JetBrains Mono. Row actions show on hover and on keyboard focus.

**Record pages.** A header panel with the name (28px), badges (status or stage, Late), key facts in a row (value, probability, expected revenue, close date for a deal; organization, job title, email, phone for a contact), and the buttons Log activity (primary), Edit and Delete. Below it, two columns: on the left (about 40%), panels for details and linked records; on the right (about 60%), the timeline panel.

**Timeline.** A vertical list. Each entry has a 32px round icon with a tinted fill by type (Note Marigold, Call Sea Green, Email Cerulean, stage change Midnight), the description, the date and links in muted text, and edit and delete on hover. Follow-ups show a line under the description: a checkbox, "Follow up Dec 30", and Overdue in Raspberry when late. A thin `--line` connector joins the icons.

**Pipeline.** Full width. A title row: "Pipeline", then three white figure chips (open deals, open value, expected revenue, in JetBrains Mono), and the "New deal" button on the right. Below, five columns of equal width: New, Qualified, Proposal, Negotiation and Closed.

- Open column header: a white panel with a 9px dot in the stage color, the stage name, the count and a "+" button to add a deal; then "Value" and "Expected" figures in mono, left and right; then a 4px bar in the stage color showing the column's value against the largest open column.
- Closed column header: "Closed · last 90 days", the value won and lost, and a bar split Midnight and Slate. Below it, a "Won · 6" section heading with its value, the won cards (in their saved order, which starts newest close first; concern 16), then a "Lost · 2" heading and the lost cards.
- Cards: white, 8px corners, 10px by 12px padding. First line: the deal name (600, cut short with an ellipsis) and the value in compact mono on the right. Second line: the organization, muted. Third line: the main contact's initials in a small round avatar, then for open deals a 36px probability bar in the stage color with the percentage in mono, and the close date on the right. A late deal shows "Late · Dec 18" as a Raspberry badge instead of the date. A lost deal adds "Reason: …" in muted text.
- Dragging: the card lifts with a soft shadow and a slight tilt (2°), a 3px Cerulean line shows where it will land, and the space it left is a faint tinted block. The column or section under the pointer gets a faint tint of its stage color.

**Dialogs.** Centered, 520px wide (640px for deals), white, 12px corners, over a Midnight scrim at 40%. Title, fields in one column (two for short pairs such as value and probability), and the buttons at the bottom right: Cancel (secondary) and Save (primary). Escape and Cancel close without saving. Delete dialogs use the destructive button and list the consequences as plain sentences.

**Global search.** A rounded input with a search icon and the placeholder "Search organizations, contacts and deals". Results show in a popover under it, grouped under small headings (Organizations, Contacts, Deals), with each kind's icon.

**Empty, loading and error states.** Loading uses grey skeleton blocks the shape of the content, not spinners. Empty states use one plain sentence and a button ("No deals yet." · "New deal"). A failed request shows a toast: "Couldn't save the deal. Try again." A page that can't load shows a short message in its panel with a Retry button.

**Copy examples.** "New organization", "Log activity", "Mark as lost", "Why was it lost? (optional)", "No organization", "Follow up", "Overdue", "Late", "Deal moved to Won", "Delete Northwind Freight? 4 contacts and 3 deals will be left with no organization. This can't be undone."

### Testing

- **Backend (pytest):** validation rules for each record type, including gaps and quick changes. The delete rules and their previews: unlinking, orphaned activities, stage-change cascade. Stage moves: probability, close date on Won and Lost, the lost reason, stage-change records, keeping a hand-set probability until the stage changes, and positions after moves within and between columns. Dashboard figures against a small known dataset. Sample data: counts, every stage and status present, dates relative to a fixed "today".
- **Frontend (Vitest):** money and date formatting, stage constants, Zod schemas, board total calculations, the deal-picker list from concern 5.
- **End to end (Playwright Test, installed Chrome):** one spec per success criterion in the intent. Start on the dashboard with sample data. Create, search, sort, edit and delete on each table, surviving a reload. The delete dialog's counts. The contact status filter. Global search. Required-field errors. Drag a card between columns, within a column and onto the Won and Lost sections of the Closed column, then reload. The Lost reason dialog and Cancel. Logging an activity from a deal and seeing it on the contact and organization timelines. Marking a follow-up done on the dashboard. Every test fails on any browser console error or warning, or any request beyond localhost. The full list of tests, with the requirement IDs each one proves, is in `docs/plan.md`.
- The end-to-end tests start their own backend and frontend on spare ports with a fresh temporary database. A test-only `ACCOUNTABLE_NOW` (a local date and time) sets the moment the server's clock starts from; the clock then runs on, so timestamps stay in order. Each test reads the server's current time from `GET /api/health` and starts the browser's clock there, so the two agree even late in the run, and dates in assertions are stable.

### Out of scope

As in the intent: keyboard shortcuts, sign-in and several users, dark mode and phone layouts, AI features, email, calendar and phone integrations, other currencies, reports beyond the dashboard, tags and custom fields, editable pipeline stages, import and export. Also left out of the MVP: undo, bulk actions, column choosers and saved views.
