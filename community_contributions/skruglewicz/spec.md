# Spec: the Accountable MVP

The requirements and the design for the MVP described in `docs/intent.md`, using the stack in `docs/TECH_STACK.md` and the `brand` skill. If this spec and the intent disagree, the intent wins.

## Concerns

### Decided

These were open questions. The choices below are agreed, and the rest of this spec follows them.

1. **There's no way to start with an empty database.** The app starts with sample data, and the only reset brings the sample data back. A real salesperson would have to delete every sample record by hand. *Decision: leave it out, since the salesperson is imagined. An `npm run seed -- --empty` option would be a small addition.*
2. **Six stages, five brand colors.** Raspberry is both the brand's fifth color and its alert color, so using it for a stage would confuse "Lost" with "late". *Decision: the four open stages take Sea Green, Marigold, Coral and Cerulean, Won is Midnight, Lost is a muted slate, and Raspberry only ever means late or overdue.*
3. **A mistaken drag inflates the funnel.** The funnel counts a deal up to the furthest stage it reached, so dragging one to Negotiation by accident and back still counts it there. *Decision: accept this. Fixing it would need an undo.*
4. **Whole dollars only.** The intent doesn't mention cents. *Decision: a deal's value is a whole number of US dollars, zero or more.*
5. **Closed deals could show misleading figures.** The intent doesn't stop a won deal from showing 60%, or from having a future close date that keeps it out of the monthly charts. *Decision: won and lost deals keep their probability fixed at 100% and 0%, and their close date can't be in the future.*

### Risks to watch

6. **The board with 1,000 cards is the main technical risk.** Won and Lost only ever grow, and drag-and-drop slows down when every card is on the page. Columns draw only the cards in view. Build and measure this early, before polishing the board.
7. **"One command" still needs two installs first.** Node.js and uv must already be on the computer, and the first run needs the internet to download packages. After that, `npm run dev` is the only command and works offline.
8. **White text on two brand colors is hard to read when small.** White on Cerulean has a contrast of 3.96:1 and on Raspberry 3.62:1, below the 4.5:1 accessibility guideline (WCAG AA). Small text uses the darker shades under "Look and feel".
9. **Sample data ages.** Its dates are set relative to the day it's loaded. After a few weeks untouched, most follow-ups are overdue and the current month looks empty. `npm run seed` refreshes it, and erases your own changes.
10. **Deleting and resetting are permanent.** The MVP has no undo and no backup. The delete message and `docs/STATUS.md` say so.
11. **There's no upgrade path for the database yet.** The first version creates its tables and nothing more. The first later change to the tables needs a migration tool (Alembic), or existing data won't open.
12. **One exception to "no raw SQL".** SQLite ignores links between tables unless each connection runs `PRAGMA foreign_keys=ON`, which SQLAlchemy Core can't express. It's one line, in one place.

## Requirements

"Today" is the date on the computer running the app. "Open" means any stage except Won or Lost.

### Everywhere

- R1. A menu leads to Dashboard (`/`), Organizations, Contacts, Deals and Pipeline. Every record has its own address, so refresh, Back and bookmarks work.
- R2. Changes are saved in the database before the app reports success. If a save fails, the form stays open with what was typed and a plain message.
- R3. Forms mark required fields and show each error beside its field.
- R4. Every page has a loading state, an error state with "Try again", and an empty state that offers the next step, such as "No deals yet. Add deal".
- R5. Everything works by keyboard, including moving cards on the board.

### Records

| Record | Required | Optional |
|---|---|---|
| Organization | name | website, industry, notes |
| Contact | name, status (starts as lead) | email, phone, job title, organization |
| Deal | name, stage (starts as New), value, close date | organization, main contact, probability (starts at the stage's usual one) |
| Activity | type, description, when it happened (starts as now), one contact or one deal | follow-up date, done |

- R6. Names are trimmed and can't be blank. Two records may share a name.
- R7. Email must look like an email address. A website typed as `acme.com` is saved as `https://acme.com`; only `http` and `https` addresses are accepted.
- R8. Probability is a whole number from 0 to 100, fixed at 100 for won deals and 0 for lost ones. A won or lost deal's close date can't be in the future.
- R9. Industry is free text, with suggestions from the industries already in use.
- R10. Choosing a main contact fills in the deal's organization if it's empty. The two may differ.
- R11. An activity can't have happened in the future; the follow-up date is for what comes next. Removing or changing the follow-up date also clears "done".

### Tables

- R12. Organizations, Contacts and Deals are tables, 50 rows to a page, with a search box, sortable columns, an add button, and edit and delete on each row.

| Table | Columns | First sorted by |
|---|---|---|
| Organizations | name, industry, website, contacts (count), open deals (count), open value | name |
| Contacts | name, status, organization, job title, email, phone | name |
| Deals | name, organization, main contact, stage, value, probability, close date | close date, soonest first |

- R13. Search ignores case and matches any text column. Stage and status sort in their natural order, not alphabetically. Blanks sort last.
- R14. Contacts can be filtered by All, Lead, Qualified or Customer, each with its count. The filter works together with search.
- R15. Search, filter, sort and page are kept in the address, so Back returns to the same view.

### Record pages

- R16. An organization's page shows its details, contacts and deals.
- R17. A contact's page shows their details, organization, the deals where they're the main contact, and a timeline. The timeline holds their own activities plus the activities and stage changes of those deals, each naming its deal.
- R18. A deal's page shows its details, organization, main contact and timeline.
- R19. Timelines run newest first. Activities can be added, edited, deleted, and marked done or not done there. Stage changes can't be edited or deleted.
- R20. If a deal's main contact changes, its history moves to the new contact's timeline.

### Stage rules

The same rules apply however the stage changes: on the board, in the form, or when a deal is created.

| Stage | New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|---|
| Usual probability | 10% | 25% | 50% | 75% | 100% | 0% |

- R21. A stage change sets the usual probability and adds "Moved from X to Y" to the timeline. In the form, the new probability is filled in and can be changed before saving. Creating a deal adds no entry.
- R22. A probability set by hand stays until the stage next changes.
- R23. Moving to Won or Lost, including from one to the other, sets the close date to today. It can be edited afterwards, or in the same form.
- R24. Moving from Won or Lost to an open stage first asks for a new expected close date, today or later. Canceling leaves the deal where it was.
- R25. When a deal becomes won, its main contact becomes a customer. The same happens when a won deal is given a different main contact. Reopening a deal doesn't change the contact, and a status changed later by hand is kept.
- R26. An open deal is late from the day after its close date. The table, board and deal page show a "Late" badge with the number of days.

### Pipeline

- R27. One column per stage, in order. A card shows the deal's name, organization, value, probability and close date, and opens the deal when clicked.
- R28. A card can be dropped anywhere in any column and stays there after a refresh. Moving it within a column changes only its place.
- R29. Each column shows its number of deals, total value and expected revenue. The board shows the total and expected revenue of open deals.
- R30. Totals change as soon as the card lands. If the save fails, the card goes back and a message says so.
- R31. Each column has an "Add deal" button that opens the form at that stage. New deals, and deals whose stage was changed in a form, go to the top of their column.

### Dashboard

Expected revenue is value times probability. It's added up exactly and rounded to a dollar once, at the end, so column figures may differ from the board's by a dollar or two.

- R32. **Four headline figures:** revenue won this month, deals won this month, open pipeline and expected revenue. The first two compare with last month.
- R33. **Line chart:** revenue won per month over the last 12 months, including this one and any months with none. A deal belongs to the month of its close date.
- R34. **Bar chart:** number of deals won per month, over the same 12 months.
- R35. **Pipeline by stage:** total value and expected revenue of open deals in each open stage.
- R36. **Sales funnel:** the value of all deals that reached New, Qualified, Proposal, Negotiation and Won. A won deal counts in every stage. Any other deal counts up to the furthest open stage it reached, so a reopened deal no longer counts as won. A deal created as Lost counts only in New.
- R37. **Follow-ups:** overdue first, then upcoming, soonest first, each linking to its contact or deal. One due today is upcoming. The first eight show, with "Show all".
- R38. A follow-up marked done stays in the list, crossed out, until you leave the page. "Recently done" lists the last ten, so any can be marked not done again.
- R39. **Recent activity:** the ten latest activities and stage changes.
- R40. The dashboard is up to date each time it's opened or the window regains focus.

### Deleting

- R41. Deleting always asks first, names the record, and gives the real counts of what's affected.

| Deleting | Stays, with the link removed | Deleted too |
|---|---|---|
| Organization | its contacts and deals | nothing |
| Contact | their deals, with those deals' own activities | their own activities and follow-ups |
| Deal | its organization and contact | its activities, follow-ups and stage changes |
| Activity | its contact or deal | its follow-up |

Example: "Delete Priya Shah? 2 deals will stay, with no main contact. 4 activities will be deleted. This can't be undone."

### Sample data

- R42. About 25 organizations in at least 6 industries, 60 contacts, 70 deals and 150 activities, for an imagined business services company. Deals are worth $5,000 to $100,000.
- R43. It includes every status and stage, wins in each of the last 12 months, losses from different stages, deals closing over the next 3 months, 4 to 6 late deals, and follow-ups that are overdue, due today and due soon. Stage histories agree with each deal's stage and dates.
- R44. Names are made up, with `example.com` email addresses and websites. The data is the same on every load, apart from its dates.

### Running it

- R45. `npm run dev` installs anything missing, starts both servers and prints the address to open. If a port is taken, it stops and says which.
- R46. A new database is filled with sample data. An existing one is never changed at startup.
- R47. `npm run seed` replaces all data with the sample data, whether or not the app is running.
- R48. After the first run, nothing needs the internet, including fonts.
- R49. With 1,000 of each kind of record: pages show their data within 1 second, search and sort respond within 200 ms, and dragging a card has no visible stutter.

## Design

### Approach

| Choice | Picked | Why | Passed over |
|---|---|---|---|
| Where the rules live | Backend | One tested place for stage rules and figures | Frontend: rules repeated for board and form |
| Search, sort and filter | In the browser, on the full list | Instant, and simple at 1,000 records | Backend queries: needed only for much more data |
| Stage changes | Their own table | They have different fields and can't be edited | A fourth activity type: special cases everywhere |

### Structure

```
package.json          npm scripts and the workspace
pyproject.toml, uv.lock
scripts/              setup check run before dev, using only Node itself
backend/app/          main, config (database file, ports, today's date), db (tables), schemas,
                      rules (stage rules), timeline, dashboard (figures), seed (reset),
                      sample_data (the records)
backend/app/routes/   organizations, contacts, deals, activities, dashboard
backend/data/         accountable.db (ignored by git)
backend/tests/        also holds the test-only set of 1,000 of each kind of record
frontend/src/         pages, components, api, lib (formatting, stages)
frontend/src/components/   ui (shadcn/ui), board, dashboard, records
e2e/
```

- The backend runs as an app, not an installable package: uv manages its libraries, and the server and pytest are told that the code is in `backend/`.
- Each test tool looks only in its own folders, because the repo also holds `course/` and `community_contributions/`.
- The frontend keeps its own copy of the usual stage probabilities, so the form can fill them in. A browser test checks that they match the backend's.

The browser talks to Vite on port 5173, which passes `/api` to FastAPI on port 8000. Both listen only on this computer (`127.0.0.1`), and the backend rejects requests addressed to any other host name, because there's no sign-in to protect the data.

### Libraries

| Need | Library |
|---|---|
| Styling and accessible parts | Tailwind CSS 4, shadcn/ui on Radix |
| Pages and addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables, long columns | TanStack Table, TanStack Virtual |
| Charts | Recharts |
| Drag and drop | `@dnd-kit/core`; the newer `@dnd-kit/react` is still below version 1.0 |
| Forms | React Hook Form, Zod |
| Icons, messages | Lucide, Sonner |
| Fonts, stored with the app | Fontsource |
| Starting both servers | concurrently |

TanStack Table 9, React Router 8 and TypeScript 7 are recent major versions. Check their current documentation before using them.

### Data

All tables have `id`. The four record tables also have `created_at` and `updated_at`.

| Table | Columns |
|---|---|
| `organizations` | name, website, industry, notes |
| `contacts` | name, email, phone, job_title, status, organization_id |
| `deals` | name, organization_id, contact_id, stage, value (whole dollars), probability, close_date, position, furthest_stage |
| `activities` | type, contact_id, deal_id, description, occurred_at, follow_up_date, done_at |
| `stage_changes` | deal_id, from_stage, to_stage, changed_at |

- The database enforces the allowed stages, statuses and types, the number ranges, and that an activity has exactly one of contact or deal.
- Deleting a record clears `organization_id` and `contact_id` on contacts and deals, and deletes linked activities and stage changes. The database does this through its foreign keys.
- `position` is the card's place in its column. Each move renumbers the affected columns in the same transaction as the stage change, its timeline entry and any contact update, so all of it is saved or none of it.
- `furthest_stage` is the furthest open stage reached (New to Negotiation), kept for the funnel.
- Close and follow-up dates are plain dates. Moments (`occurred_at`, `changed_at`, `done_at`) are stored in UTC and shown in local time.
- `npm run seed` replaces the rows in one transaction and leaves the file in place, because Windows won't delete a file that's in use.

### API

JSON under `/api`.

| Request | Purpose |
|---|---|
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | List all, add |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, and the same for contacts and deals | Read, change, delete |
| `GET /{kind}/{id}/links` | Counts for the delete message |
| `GET /contacts/{id}/timeline`, `GET /deals/{id}/timeline` | Activities and stage changes, newest first |
| `POST /deals/{id}/move` | `stage`, `before_deal_id` (empty means last) and, when reopening, `close_date` |
| `POST /activities`, `PATCH` and `DELETE` `/activities/{id}` | Log, change or mark done, delete |
| `GET /dashboard` | Every figure and list on the dashboard |

- `PATCH` changes only the fields it's sent. When the stage changes, the rules fill in probability and close date unless they were sent too.
- The backend decides what's late or overdue, so every screen agrees.
- Invalid input returns 422 with a message per field, including a reopened deal with no close date. An unknown record returns 404.
- After a save, the frontend reloads everything that could have changed. Only board moves are shown before the save completes.

### Look and feel

The layout is settled by `docs/mockups/chosen.html`, with screenshots beside it. It combines two of the three mockups:

- **Menu and pipeline from mockup 3:** the menu runs across the top, with "Add deal" at its right. Each board column has a solid header in its stage color, and each card has a probability bar.
- **Dashboard from mockup 2:** it opens with one sentence in Instrument Serif about the follow-ups that are overdue and due today. Follow-ups and recent activity are on the left, with the headline figures and charts on the right.

The other pages use the same menu, panels and type. Mockup code is for looking at only; the app is built with the libraries above. All pages follow these rules, from the `brand` skill.

- **Fonts:** Instrument Sans for headings and body. JetBrains Mono for money, percentages, dates and counts. Instrument Serif for at most one accent line per page.
- **Surfaces:** page `#F0F4F5` with white, rounded panels. No outlines, no border on one edge of a panel, no line across the top of the page. Gradients at most as a faint fill under the line chart.
- **Text:** Midnight `#073B4C`, with `#4A6B78` for secondary text.
- **Buttons:** the main action is Sea Green with Midnight text, one per view. Delete is `#C81E4A` with white text.
- **Late and overdue:** a Raspberry badge with an icon and words, never a colored card edge.

| Use | Fill | Small text on white or page |
|---|---|---|
| New, main action | Sea Green `#06D6A0` | `#04795B` |
| Qualified | Marigold `#FFC145` | `#8A5A00` |
| Proposal | Coral `#F78C6B` | `#A8452A` |
| Negotiation, information | Cerulean `#118AB2` | `#0C6A8A` |
| Won | Midnight `#073B4C` | `#073B4C` |
| Lost | Slate `#4A6B78` | `#4A6B78` |
| Late, overdue, errors | Raspberry `#EF476F` | `#C81E4A` |

- The darker shades and slate are additions to the brand's palette. All reach at least 4.5:1 on white and on the page background. Text on a tinted badge must reach it too.
- Sea Green, Marigold and Coral are faint against white, so charts using them also label their values. Color is never the only signal.
- **Money** is shown as `$48,500`. Only chart axes shorten it, as `$48K`. **Dates** are shown as `25 Dec 2026`.
- **Words:** plain and short, no exclamation marks. "Add deal", "Mark done", "Late by 5 days".
- **Screens:** designed for 1280 to 1920 pixels wide. The board scrolls sideways if six columns don't fit.
- **Motion:** brief, and off when the computer asks for reduced motion.

## Testing

`npm test` runs all three suites and fails if any fails. The unit suites run side by side, then the browser tests. Tests use temporary databases and their own ports, and can set the date the backend treats as today.

- **Backend (pytest):** every stage rule from every route in, card positions, deletions and their counts, late and overdue on the days either side, each dashboard figure against a small hand-worked set of deals, sample data against R42 to R44, and changes surviving a restart.
- **Frontend (Vitest):** formatting, form checks, search, filter and sort, and board totals after a move.
- **Browser (Playwright, installed Chrome):** the journeys below, failing on any console error, plus R49 with 1,000 of each record.

| Success criterion in the intent | Covered by | Checked with |
|---|---|---|
| 1. Starts with one command | R42 to R48 | Browser test, and by hand from a fresh clone |
| 2. Add, find, sort, edit, delete | R2, R6 to R15, R41, R47 | Backend and browser tests |
| 3. Filter and linked records | R14, R16 to R18 | Browser test |
| 4. Pipeline and stage rules | R21 to R31 | Backend and browser tests |
| 5. Timelines and follow-ups | R11, R17 to R21, R37, R38 | Backend and browser tests |
| 6. Dashboard matches the data | R32 to R40 | Backend and browser tests |
| 7. Sharp and on brand | Look and feel | Every screen by eye, and a `web-design-guidelines` review |
| 8. Used end to end | Everything | A full walkthrough in a real browser, with a clean console |

## Not included

Everything listed as "Not in the MVP" in the intent. This spec also leaves out undo, backups, bulk actions, saved views and search across all sections.
