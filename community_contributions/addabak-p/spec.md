# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design. The stack is in `docs/TECH_STACK.md`, and the look follows the brand skill (`.claude/skills/brand`). If this spec and the intent disagree, the intent is right and the spec gets fixed.

## Concerns

Each concern below needs a decision or carries a risk. Each has a proposed answer, and the rest of the spec follows that answer until someone decides otherwise.

1. **A reopened deal's close date. Decided:** the reopen dialog asks for a new expected close date (R15).
   - The field is optional. If it's left empty, the deal has no close date.
   - A deal with no close date shows a muted "No close date" label on its page, row and card.
   - It is not late (R12), and its value still counts in the open pipeline and expected revenue.
   - The date can be set later from Edit.
2. **What the organization timeline shows. Decided:** the intent says it "keeps the activities of its deleted contacts", and it shows everything linked to the organization, newest first:
   - activities logged on its contacts, including deleted ones (marked "Jane Doe, deleted")
   - activities logged on its deals
   - its deals' stage changes
3. **Kept activities of a deleted contact elsewhere in the app.** These activities are not deleted, so they still count as activities. Decided:
   - They still show in the dashboard's recent activity and follow-ups, linking to the organization instead of the contact.
   - They can still be edited, deleted and marked done from the organization timeline.
   - If the organization is deleted later, they are deleted with it (R18), since no other timeline shows them.
4. **Matching a deal's organization and main contact. Decided:** there's no hard rule. Both are optional, but at least one is required. A rule such as "the main contact must belong to the deal's organization" would break when a contact changes organization or has none. When an organization is chosen, the contact picker lists that organization's contacts first and then everyone else.
5. **A deal's first stage. Decided:** the funnel and the stage history need to know where a deal started, so creating a deal also records a history row with no from stage. The timeline shows it as "Added at Proposal".
6. **Duplicate warnings and deleted records. Decided:**
   - Matching ignores case and spaces at either end.
   - It ignores soft-deleted records and, when editing, the record itself.
   - The warning names the existing record and links to it. Saving is still allowed.
7. **Soft delete touches every query. Decided:** every read must leave out deleted rows, and one missed filter would show a deleted record. So:
   - All reads go through one helper per table that adds `deleted_at IS NULL`.
   - Indexes are partial (`WHERE deleted_at IS NULL`), so speed holds.
   - Tests seed deleted records and check that every list, search, board, timeline and dashboard figure leaves them out.
8. **Six stages, five brand colors. Decided:** the brand gives five colors for things side by side, but the pipeline has six stages. So:
   - New uses Sea Green, Qualified Marigold, Proposal Coral and Negotiation Cerulean.
   - Won uses a deep Sea Green (`#05A87D`) and Lost a neutral slate (`#8A9BA1`).
   - Raspberry is kept for alerts (late deals and overdue follow-ups), so it doesn't also mean a stage.
9. **Fonts and offline use. Decided:** the brand fonts come from Google Fonts, but the app must work without internet. We serve them from the app itself with the `@fontsource` npm packages, so nothing is fetched from Google at runtime.
10. **Small text in Sea Green and Marigold. Decided:** the brand says these are too bright for small text on light backgrounds. We add darker text shades: Sea Green text `#047857` and Marigold text `#8A5A00`. Both are about 4.5:1 or better on white. They get checked with a contrast tool during the build.
11. **Board speed at 2,000 deals. Decided:** showing every card in six columns at once could make dragging slow. So:
    - Each column draws only the cards on screen (virtualized lists), measured against success criterion 8.
    - If drag and drop doesn't work well with virtualization, the fallback shows the newest 200 cards in Won and Lost, with a "Show all" link. This fallback is agreed and is in the intent.
12. **What "the funnel" counts. Decided:** the value of deals that reached each stage in the last 12 months, worked out from the stage history. That's what a funnel usually shows. Each stage change in those 12 months counts the stage it reaches and any it skips on the way forward. A stage reached earlier than that doesn't count, even if the deal has moved since. The sample data therefore includes a full stage history. A one-line caption under the funnel says what it counts (R42).
13. **Activities follow the deal's current main contact. Decided:** an activity on a deal shows on its main contact's timeline. This is worked out each time the timeline is read, and the activity is not copied to the contact. If the main contact changes or is removed, the activities move with it.
14. **Money format. Decided:** the brand says money always shows its currency. We show `US$48,500` everywhere. Cards and chart axes may shorten it to `US$48.5K` or `US$1.2M`.
15. **"One command" still needs two tools installed. Decided:** `npm run dev` only works once Node.js and uv are installed. For a non-technical person (success criterion 1), `docs/STATUS.md` must give those two installs as plain steps before the command.
16. **Browsers. Decided:** the MVP supports desktop Chrome only, and the automated tests run in Chrome. Edge, Firefox and Safari can be added later (intent updated).
17. **Deleted data is still on disk. Decided:** soft delete keeps every deleted record, including names, emails, phone numbers and notes, in the database file. Anyone who can open that file can read them, and there's no way to remove them until purging comes in a later intent. This is accepted for the MVP and noted in `docs/STATUS.md` (S14).
18. **The reset command wipes all data. Decided:** `npm run seed` replaces every record with the sample data, and one mistyped command would lose real work. So it prints how many records will be replaced and asks you to type `yes`. Tests and scripts skip the question with `npm run seed -- --yes`.

## 1. Requirements

Requirements are numbered so tests and status notes can refer to them.

### 1.1 General

- R1. The app runs locally with `npm run dev` on Mac, Linux and Windows. It opens on the dashboard and needs no internet connection.
- R2. All data lives in one SQLite file. Every change is saved straight away and is still there after a refresh or a restart.
- R3. `npm run seed` deletes all data and loads the sample data. It first prints how many records will be replaced and asks you to type `yes` (concern 18); `npm run seed -- --yes` skips the question for tests and scripts. A new, empty database is filled with the sample data on first start.
- R4. Tests use their own database file and never touch the user's data.
- R5. The app is light mode only, laid out for screens 1280px wide and up, and still works at 1024px.
- R6. It works in current desktop Chrome. Edge, Firefox and Safari come later.
- R7. With 5,000 contacts and 2,000 deals:
  - typing in search updates the table within 100 ms
  - sorting a column takes under 100 ms
  - the pipeline board opens in under 1 second
  - dragging a card stays smooth

### 1.2 Records

| Record | Fields (* required) | Rules |
|---|---|---|
| Organization | name*, website, industry, notes | Has many contacts and deals. Duplicate name warns (R10). |
| Contact | name*, organization, email, phone, job title, status* (`lead`, `qualified`, `customer`; default `lead`) | An email must look like an email if given. Duplicate email warns (R10). |
| Deal | name*, organization, main contact, stage* (default `New`), value in USD (≥ 0, default 0), probability (0–100), close date, board position | At least one of organization and main contact (R9). |
| Activity | type* (`note`, `call`, `email`), contact or deal* (exactly one), description*, happened at* (default now), follow-up date, done (default false) | |
| Stage history | deal*, from stage, to stage*, changed at* | Written only by the system. Never edited or deleted (R14). |

- R8. Required fields are checked in the form and again by the API. A missing or wrong field shows a message next to that field.
- R9. A deal must have an organization, a main contact or both. Saving one with neither shows "Choose an organization or a main contact".
- R10. Adding or editing a contact whose email, or an organization whose name, matches an existing record shows a warning such as "Jane Doe already has this email", with a link (concern 6). The user can still save. If the warning hasn't been seen yet when they save, the save stops once to show it, and the button becomes "Save anyway".
- R11. Each stage has a usual probability: New 5, Qualified 10, Proposal 20, Negotiation 40, Won 100, Lost 0.
  - A new deal takes its stage's probability.
  - When the stage changes, the probability is reset to the new stage's value.
  - A probability set by hand is kept until the next stage change.
- R12. A deal is **late** when its stage is open (not Won or Lost), it has a close date, and that date is before today.

### 1.3 Stage changes and history

- R13. Moving a deal into Won or Lost sets its close date to today. The date can be edited afterwards. A Won or Lost deal always has a close date: if it's cleared, it is set to today.
- R14. Every stage change adds a stage history row (from stage, to stage, changed at now). This applies to changes from the board, the keyboard, the "Move to…" menu and the edit form. Creating a deal adds a row with no from stage (concern 5). Moving a card within its own column is not a stage change. The history has no edit or delete, in the app or the API.
- R15. **Reopening.** Moving a Won or Lost deal to an open stage first shows a dialog: "Reopen Acme Rollout? It will move from Won to Proposal and its close date will be cleared." The dialog has an optional "New expected close date" field, and the buttons "Reopen deal" and "Cancel".
  - Confirm: the stage changes, the history row is written, the close date is cleared, and it's replaced by the new expected close date if one was given. The probability follows R11.
  - Cancel: nothing changes, and a dragged card goes back where it was.
  - The API refuses a reopen that hasn't been confirmed (2.4).
- R16. Moving between Won and Lost is not a reopen. It sets the close date to today, as in R13.

### 1.4 Deleting

Nothing is ever permanently deleted. Deleting sets `deleted_at` on the record. A deleted record disappears from every table, search, picker, board, timeline and dashboard figure, including a deleted won deal's revenue. There is no restore screen.

- R17. Every delete asks first, in a dialog that says what else will happen. If that can't be worked out, the dialog says so, offers "Try again" and doesn't allow the delete.
- R18. **Organization.**
  - Its contacts and deals stay, with no organization.
  - Any of its deals that has no main contact is deleted too, with its activities.
  - The kept activities of its deleted contacts (R19) are deleted too, and the dialog gives their number.
  - The dialog lists those deals by name before the Delete button, and gives the number of contacts and deals that will lose their organization.
- R19. **Contact.**
  - With an organization: the contact is deleted. Its activities are kept and show on the organization's timeline, marked with the contact's name (concerns 2 and 3).
  - Without an organization: the contact and its activities are deleted.
  - Either way, the contact's deals stay, with no main contact. Any of those deals with no organization is deleted too, with its activities.
  - The dialog says what happens to the activities and lists the deals that will be deleted.
- R20. **Deal.** The dialog says how many activities the deal has and, if the deal is open, warns that it is still open. If the user goes ahead, the deal and its activities are deleted. Its stage history stays in the database.
- R21. **Activity.** It is deleted after a short confirm.
- R22. The API applies R18–R21 in one transaction, so a failed delete changes nothing.

### 1.5 Tables (Organizations, Contacts, Deals)

- R23. Each table has:
  - a search box, which matches any text column, ignores case and updates as you type
  - sortable column headings, where clicking again reverses the order
  - an "Add" button
  - Edit and Delete on each row
- R24. Clicking a row opens that record's page.
- R25. The Contacts table has a status filter: All, Lead, Qualified, Customer.
- R26. A late deal stands out in the Deals table with a Raspberry "Late" badge next to its close date.
- R27. Columns:
  - Organizations: Name, Industry, Website, Contacts, Open deals.
  - Contacts: Name, Organization, Job title, Email, Phone, Status.
  - Deals: Name, Organization, Main contact, Stage, Value, Probability, Expected revenue, Close date.
  - An empty organization or main contact shows "None" in muted text.

### 1.6 Record pages

- R28. **Organization page**: details, its contacts, its deals with stage and value, and a timeline as in concern 2.
- R29. **Contact page**: details and a link to the organization, if any. It also shows the deals where they are the main contact, and a timeline, newest first. The timeline includes activities logged on the contact and on those deals, and each deal activity is labelled with the deal's name.
- R30. **Deal page**: details (a late deal is marked), a stage control, a timeline that includes stage changes, newest first, and a "Stage history" table (from, to, date).
- R31. On contact and deal pages, "Log activity" opens a form with type, description, happened at and an optional follow-up date. Each timeline entry except stage changes has Edit, Delete and, if it has a follow-up, Mark done.

### 1.7 Pipeline

- R32. There is one column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- R33. A card shows:
  - the deal name, organization and value
  - the close date, or "No close date"
  - a Late badge (R12) when it applies
  - the main contact's name
- R34. Drag a card to another column to change its stage, or within a column to change its place.
  - Dragging works with a real mouse or trackpad: press on a card, move it, and let go. While dragging, the card fades in place, the column under the pointer is outlined in Cerulean, and a Cerulean line shows where the card will land. (The first mockups were static pictures and couldn't be dragged. Mockup D's board can, and the app must.)
  - It stays exactly where it was dropped, including after a refresh.
  - The move shows at once. If saving fails, the card goes back and an error message shows.
  - Dropping a Won or Lost card on an open column asks first (R15).
- R35. Keyboard: each card can be focused.
  - The arrow keys go from card to card, and to the first card when nothing has focus. Enter opens the deal.
  - Space picks it up, the arrow keys move it, Space drops it and Escape cancels. While a card is picked up, a line above the board says where it is and which keys to use.
  - Each card also has a "Move to…" menu with the six stages.
- R36. The board header shows "Open pipeline" and "Expected revenue" as a small label above a large JetBrains Mono figure, next to the Add deal button (as in mockup A). Each column header shows its count, total value and expected revenue. All of these update as soon as a card moves.
- R37. There is one "Add deal" button, at the top right of the board, and none in the columns. It opens the new-deal form with a Stage field (default New). The new card goes to the top of its stage's column.
- R55. **Board search.** A search box above the board, with the Late count next to it, filters the cards as you type. It matches the deal name, organization or main contact and ignores case.
  - While it filters, each column count shows "3 of 8", a note says "Showing 4 of 55 deals", and an empty column says "No matching deals".
  - Column and board totals always cover all deals, not just the ones shown.
  - Filtered cards can still be dragged and moved.
- R38. Clicking a card opens the deal page.

### 1.8 Dashboard

- R39. KPI tiles (this month's figures are the same as the charts' last month, so a won deal dated after today isn't counted yet):
  - revenue won this month, compared with last month (labelled "Last month (November)")
  - deals won this month
  - open pipeline value
  - expected revenue (value × probability, open deals)
- R40. Line chart: revenue won per month over the last 12 months, by close date.
- R41. Bar chart: deals won per month over the last 12 months.
- R42. Funnel: the value reaching each stage (concern 12). A one-line caption under it says what it shows: "Value of deals that reached each stage in the last 12 months".
- R43. Pipeline visual: a stacked bar of open value by stage, in the stage colors, with links into the board.
- R44. Follow-ups, in two lists:
  - Overdue: the follow-up date is before today and it's not done.
  - Upcoming: due from today to 7 days from now, and not done.
  - Each item has a Mark done button and a link to its contact, deal or organization (concern 3).
- R45. Recent activity: the latest 10 activities and stage changes.
- R54. **Dashboard search.** A search box at the top right of the dashboard, next to Log activity and Add deal, finds deals, organizations and contacts as you type.
  - It matches names, and also organization names and emails, ignoring case. The matching text is highlighted.
  - Results are grouped under Deals (up to 4), Organizations (up to 3) and Contacts (up to 3). Each shows a second line of context, such as "Halden Logistics · Proposal", and deals also show their value.
  - `/` focuses the box, the arrow keys move through the results, Enter opens the chosen record and Escape closes the list. If nothing matches, it says so.
  - Deleted records never appear.
- R46. Every figure is calculated from current, non-deleted data. A deal marked Won or a new follow-up shows the next time the dashboard is displayed.

### 1.9 Accessibility

- R47. Everything can be done from the keyboard, and the focus is always visible (a 2px Cerulean ring). On the tables and the board, `/` goes to the search box. On the tables, Down goes from the search box to the rows, and Up and Down move between them.
- R48. Every form field has a visible label, and errors and duplicate warnings are linked to their field.
- R49. Text contrast is at least 4.5:1 (3:1 for large text and chart marks).
- R50. Dialogs trap focus, close with Escape, and return focus to the button that opened them. A cancelled reopen returns focus to the card.
- R51. Charts have a short text summary and a "Show as table" option.

### 1.10 Sample data

- R52. Dates are relative to the day the seed runs, so the data never looks old. The sample data includes:
  - about 25 organizations across 6 or more industries
  - about 80 contacts across all three statuses, a few of them with no organization
  - about 60 deals at every stage, a few with no main contact or no organization:
    - won and lost deals spread over the past 12 months
    - open deals closing over the next 4 months
    - 4–6 deals running late
    - one reopened deal
  - a stage history for every deal that matches its current stage
  - about 150 activities: some follow-ups overdue, some due this week and some done
  - one deleted contact with kept activities, so an organization timeline shows the feature
- R53. A separate script, `npm run seed:large`, loads 5,000 contacts and 2,000 deals for speed testing. It is not the default.

## 2. Design

### 2.1 Architecture

```
frontend/  React + Vite + TypeScript  ──JSON over /api──▶  backend/  FastAPI
                                                                    │
                                                         SQLAlchemy Core
                                                                    │
                                                         data/accountable.db (SQLite)
```

- Vite sends `/api` on to FastAPI during development, so the browser only talks to one address.
- The database file path comes from `ACCOUNTABLE_DB` and defaults to `data/accountable.db`. Tests set it to a temporary file. `data/` is git-ignored.
- `npm run dev` uses `concurrently` to start `uv run uvicorn backend.app.main:app --reload` and `vite`.
- The rules (R9–R22) live in `backend/app/services/`, and the routers only call them.

### 2.2 Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables (search, sort) | TanStack Table, with TanStack Virtual for long lists |
| Drag and drop with keyboard support | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Charts | Recharts |
| Forms and checks | React Hook Form + Zod |
| Accessible dialogs, menus, selects | Radix UI primitives |
| Fonts offline | `@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` |
| Dates | date-fns |
| Backend checks | Pydantic (with FastAPI) |
| Start both servers | concurrently |

### 2.3 Data model (SQLite)

```
organizations(id PK, name NOT NULL, website, industry, notes,
              created_at, updated_at, deleted_at NULL)

contacts(id PK, organization_id FK→organizations NULL, name NOT NULL, email, phone,
         job_title, status NOT NULL CHECK IN ('lead','qualified','customer'),
         created_at, updated_at, deleted_at NULL)

deals(id PK, organization_id FK NULL, main_contact_id FK→contacts NULL,
      name NOT NULL, stage NOT NULL CHECK IN ('new','qualified','proposal','negotiation','won','lost'),
      value_cents INTEGER NOT NULL DEFAULT 0, probability INTEGER NOT NULL,
      close_date DATE NULL, position REAL NOT NULL,
      created_at, updated_at, deleted_at NULL,
      CHECK (organization_id IS NOT NULL OR main_contact_id IS NOT NULL))

activities(id PK, type NOT NULL CHECK IN ('note','call','email'),
           contact_id FK NULL, deal_id FK NULL,  -- exactly one is set (CHECK)
           description NOT NULL, happened_at DATETIME NOT NULL,
           follow_up_date DATE NULL, done BOOLEAN NOT NULL DEFAULT 0,
           created_at, updated_at, deleted_at NULL)

deal_stage_history(id PK, deal_id FK→deals NOT NULL,
                   from_stage NULL, to_stage NOT NULL, changed_at DATETIME NOT NULL)
```

- Foreign keys are switched on (`PRAGMA foreign_keys=ON`), with `ON DELETE RESTRICT` everywhere. Rows are never physically deleted, so nothing cascades.
- Soft-deleted rows keep their links. A deleted contact keeps its `organization_id`, which is how the organization timeline finds its kept activities (R19).
- Unlinking on delete (R18, R19) sets `organization_id` or `main_contact_id` to NULL on the live rows. The deals left with neither are soft-deleted in the same transaction, together with their activities.
- `deal_stage_history` has no `updated_at` or `deleted_at`, and the API has no route that changes it.
- Money is stored in whole cents to avoid rounding errors.
- **Card order** uses `position`, a number that is unique within a stage. A dropped card gets the midpoint of its new neighbours (at the top, less than the first card; at the bottom, more than the last). If two neighbours get too close, that column is renumbered 1, 2, 3, … in the same request.
- Indexes, all partial on `deleted_at IS NULL` except the history:
  - `contacts(organization_id)`, `contacts(lower(email))`, `organizations(lower(name))`
  - `deals(organization_id)`, `deals(main_contact_id)`, `deals(stage, position)`
  - `activities(contact_id)`, `activities(deal_id)`, `activities(follow_up_date, done)`
  - `deal_stage_history(deal_id, changed_at)`, `deal_stage_history(changed_at)`

### 2.4 API

All paths start with `/api`. Lists return every non-deleted row, without paging. At 5,000 contacts that's well under 1 MB, and searching and sorting happen in the browser (R7).

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations`, `GET/PUT/DELETE /organizations/{id}` | CRUD. `GET` one includes contacts and deals. `DELETE` soft-deletes per R18. |
| `GET /organizations/{id}/delete-check` | Counts of contacts and deals to unlink, the deals that will be deleted, and the number of deleted contacts' activities that will go too. |
| `GET /organizations/{id}/timeline` | The timeline in concern 2, newest first. |
| `GET /organizations/duplicates?name=&exclude_id=` | Matching live organizations (R10). |
| `GET/POST /contacts`, `GET/PUT/DELETE /contacts/{id}` | CRUD. `GET /contacts?status=lead` filters. `DELETE` per R19. |
| `GET /contacts/{id}/delete-check` | Whether the activities are kept or deleted, deals to unlink and deals that will be deleted. |
| `GET /contacts/{id}/timeline` | The contact's activities plus those on deals where they are the main contact, newest first. |
| `GET /contacts/duplicates?email=&exclude_id=` | Matching live contacts (R10). |
| `GET/POST /deals`, `GET/PUT/DELETE /deals/{id}` | CRUD. A stage change through `PUT` applies R11 and R13–R16. |
| `GET /deals/{id}/delete-check` | The activity count and whether the deal is open. |
| `GET /deals/{id}/timeline` | Activities and stage history, newest first. |
| `GET /deals/{id}/history` | The stage history (read only). |
| `POST /deals/{id}/move` `{stage, before_id?, after_id?, confirm_reopen?, new_close_date?}` | Board move: new stage and place, in one transaction. Returns the updated deal. |
| `POST/PUT/DELETE /activities[/{id}]` | Activities. `DELETE` soft-deletes. |
| `POST /activities/{id}/done` | Marks a follow-up done. |
| `GET /dashboard` | All dashboard figures in one response, calculated with today in the server's local time zone. |

- A reopen through `move` or `PUT` without `confirm_reopen: true` gets `409 {"needs_confirmation": "reopen"}` and changes nothing.
- Errors have one shape: `{ "error": "message", "fields": {"name": "Required"} }`. The codes are `422` for invalid data, `404` for not found or deleted, and `409` for an unconfirmed reopen.
- A request for a deleted record gets `404`, so an old link shows "This record no longer exists".

### 2.5 Screens and layout

- **App shell** (the rail from mockup B):
  - A narrow navigation rail on the left, 88px wide, in Midnight (`#073B4C`), with a Sea Green "A" mark at the top.
  - Below it are the five sections, each an icon with a short label under it in Sea Mist. The active one has a Sea Green rounded square behind its icon, and its label is white.
  - The main area sits on the `#F0F4F5` page background, with a page title and the main action at the top right.
- **Tables**:
  - Each table sits on a white rounded panel, with search and filters on top and a sticky header row.
  - Rows are 48px high. Numbers, money and dates are right-aligned in JetBrains Mono.
  - Row actions (Edit, Delete) show on hover and on keyboard focus, and can always be reached with Tab.
- **Record pages**:
  - A header with the name, key facts and actions (Edit, Delete, Log activity).
  - Below it, two columns: details and linked records on the left, the timeline on the right.
- **Timeline**:
  - Each entry has an icon for its type, the description, a relative time ("3 days ago", with the exact date on hover), and the follow-up date with its state.
  - Overdue shows in Raspberry, upcoming in Cerulean and done in slate.
  - Stage changes show smaller, with the two stage color dots. A reopen reads "Reopened: moved from Won to Proposal".
  - On the organization timeline, an entry from a deleted contact shows "Jane Doe, deleted" in muted text.
- **Pipeline** (the board from mockup B, with mockup A's header and search):
  - Header: the title and a one-line hint on the left. On the right, Open pipeline and Expected revenue (R36), then the only Add deal button (R37).
  - Below the header: the search box (R55) and a "Late" chip with the number of late deals.
  - Six columns, 264px wide, scrolling sideways, each with its own vertical scroll. Each column is a rounded panel tinted with its stage color at about 15%.
  - Each column header shows the stage name and count, with the total value in large JetBrains Mono and the expected revenue under it.
  - Cards are white and rounded. They show the name, organization, value, probability as a number and a thin bar in the stage color (open stages only), the main contact with initials, and the close date or a Late badge. A ⋯ button on each card opens the "Move to…" menu (R35).
  - While dragging, the card fades in place, the target column is outlined in Cerulean and a Cerulean line marks the drop point. After a move, a toast says what happened, for example "Moved Route planning from Proposal to Negotiation".
- **Dashboard** (mockup A's layout, plus search):
  - Header: the title, and the date in Instrument Serif. On the right, the search box (R54), Log activity and Add deal.
  - Row 1: four KPI tiles.
  - Row 2: the revenue line chart (wide) and the deals-won bar chart.
  - Row 3: the funnel and the pipeline visual.
  - Row 4: follow-ups (overdue, then upcoming) and recent activity.
- **Forms** are modal dialogs.
  - Organization and contact pickers are searchable selects, and both can be cleared.
  - On a deal, choosing an organization lists its contacts first in the main contact picker (concern 4).
  - A duplicate warning shows under its field in Marigold text with a warning icon, after the field loses focus.
- **Delete and reopen dialogs**: the title asks the question, the body lists the consequences as short lines, and the confirm button says what it does ("Delete contact", "Reopen deal"). Delete buttons are Raspberry with white text.
- **Empty states**: short plain lines, such as "No deals at this stage" or "No follow-ups due this week".
- **Errors**: a toast at the bottom right for failed saves, plus the field messages from R8. If refreshing a page fails, the page and any open form stay, and a toast says it may be out of date.

### 2.5a Chosen design: mockup D

The project owner compared three mockups (A, B and C in `docs/mockups/`) and chose a combination, built as **mockup D**, and approved it on 2026-12-14. It is the reference for the look of the app:

- `docs/mockups/d-dashboard.html` and `d-dashboard.png`: the dashboard. `d-dashboard-search.png` shows the search results.
- `docs/mockups/d-pipeline.html` and `d-pipeline.png`: the pipeline board, with working drag and drop, the "Move to…" menu, board search and the reopen dialog. `d-pipeline-reopen.png` shows the reopen dialog.

The decisions are:

- the left rail from mockup B
- the dashboard from mockup A, with a search box added (R54)
- the board from mockup B, with mockup A's search box (R55) and mockup A's Open pipeline and Expected revenue figures (R36)
- one Add deal button at the top of the board, and none in the columns (R37)
- drag and drop must work with a real mouse (R34)

Mockups A, B and C are kept for reference only.

### 2.6 Visual design (from the brand skill)

**Fonts**

- Instrument Sans for all headings and body text.
- Instrument Serif only for the dashboard greeting line or an empty-state quote.
- JetBrains Mono for money, numbers, dates and IDs.
- Sizes are 28, 22, 18, 15 and 13px, with body text at 15px.

**Color tokens (CSS custom properties)**

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Panels and cards |
| `--ink` | `#073B4C` | Text (Midnight) |
| `--ink-muted` | `#073B4C` at 65% | Secondary text, "None", "No close date" |
| `--primary` | `#06D6A0` | Main buttons (Midnight text), active nav, New stage |
| `--primary-text` | `#047857` | Sea Green as text on light |
| `--secondary` | `#FFC145` | Qualified stage, chart series 2 |
| `--secondary-text` | `#8A5A00` | Marigold as text on light, duplicate warnings |
| `--tertiary` | `#F78C6B` | Proposal stage, chart series 3 |
| `--info` | `#118AB2` | Negotiation stage, links, focus ring, upcoming, reopen button |
| `--alert` | `#EF476F` | Late, overdue, delete buttons (white text) |
| `--won` | `#05A87D` | Won stage |
| `--lost` | `#8A9BA1` | Lost stage |

- Dark-mode values (`#04232E` background, black panels, Sea Mist `#CDD8DB` text) are defined as tokens but not switched on, so dark mode can come later.

**Shapes and depth**

- Panels have a 14px radius, cards 10px and buttons 8px.
- Panels have no outlines, there are no borders on one edge of a panel, and there's no line across the top of the page. Panels are set apart by the background color and a soft shadow.

**Gradients**

- The only gradient is a faint fill under the line in the revenue chart.

**Charts**

- Charts use the stage colors, with 1px light gridlines and labelled axes.
- Money axes use `US$` with K and M.
- Tooltips show the exact value.

**Late and overdue**

- These are shown with a Raspberry badge with white text, never by color alone. The badge always says "Late" or "Overdue".

### 2.7 Writing style in the app

- Plain business English, short labels and no exclamation marks.
- Buttons are verbs: "Add deal", "Log activity", "Mark done", "Delete contact", "Reopen deal".
- Delete dialogs say what will happen, for example:
  - "Delete Northwind? Its 3 contacts and 2 deals will stay, with no organization. 1 deal with no main contact will be deleted: Northwind renewal."
  - "Delete Jane Doe? Their 5 activities will stay on Northwind's timeline. Their 2 deals will have no main contact."
  - "Delete Acme Rollout? It has 4 activities, which will be deleted too. This deal is still open."
- Duplicate warnings say what matched: "Jane Doe already has this email." or "An organization called Northwind already exists."
- Money always shows its currency: `US$48,500`.

### 2.8 Testing

- **Backend (pytest)**:
  - CRUD and required fields for each record, including R9.
  - Duplicate checks, including case and deleted records (R10).
  - Probability, close-date and reopen rules (R11, R13–R16), including the `409` for an unconfirmed reopen.
  - Stage history rows for every kind of stage change, and no route that changes them.
  - Every delete rule (R18–R22), including the deals that end up with neither link.
  - Every list, timeline and dashboard figure leaves out deleted records (concern 7).
  - Board positions, timeline merging and dashboard figures, checked against a known dataset with a fixed "today".
- **Frontend (Vitest)**:
  - Money and date formatting, the late rule and the follow-up grouping.
  - Board totals after a move, the reopen dialog, and form checks.
- **Security**: see 3.3.
- **End to end (Playwright, Chrome)**: one test per success criterion 1–6, plus:
  - a keyboard-only stage change and a keyboard reopen
  - dragging with real mouse steps (press, move in steps, release) between columns and within a column, then checking the new stage, the position after a refresh and the updated totals (R34, R36)
  - the board search and the dashboard search, including "n of m" counts and the keyboard keys (R54, R55)
  - each delete dialog, then a check that the record is gone from every screen
  - a speed check on the large seed for criterion 8
  - a check that the browser console has no errors on each screen
- Criterion 9 is a checklist in `docs/STATUS.md`, covering every section and action, each screen and the browser console, done in Chrome in two passes:
  1. **The agent** drives the running app in a real browser (Playwright MCP), works through the checklist, takes a screenshot of each screen and checks it by eye, and reads the console. It fixes what it finds and repeats until the checklist passes, then records the results in `docs/STATUS.md`.
  2. **The project owner** works through the same checklist by hand and signs off the MVP. Anything they find is fixed, and the agent's pass is run again before the owner checks again.

### 2.9 Repository layout

```
package.json            npm scripts and workspaces
pyproject.toml, uv.lock
backend/app/            main.py, db.py (tables), routers/, services/ (rules), seed.py
backend/tests/
frontend/src/           api/, components/, features/{dashboard,organizations,contacts,deals,pipeline}/, styles/tokens.css
e2e/
data/                   SQLite file (git-ignored)
```

## 3. Security

Outside access is not allowed in the MVP: the app can be used only from this computer, and never from other computers or other websites. There's no sign-in, so security rests on that, and on handling input safely. Sign-in and permissions come with Supabase in a later intent. Security requirements are numbered S1, S2 and so on, so tests and status notes can refer to them.

### 3.1 Requirements

**Not reachable from other computers or other websites**

- S1. **Local machine only.** The backend and Vite listen on `127.0.0.1` only, never on `0.0.0.0`, so other computers on the network can't reach them. `docs/STATUS.md` says that anyone who can use this computer can use the app.
- S2. **No cross-origin access.**
  - The backend sends no CORS headers, so the browser stops other websites from reading the API's answers.
  - A request whose `Origin` header is present and isn't the app's own address gets `403`, whatever its method.
- S3. **Trusted host check.** The backend accepts only a `Host` of `localhost` or `127.0.0.1` (with its port), and anything else gets `400`. This stops a web page reaching the API through a lookalike domain name pointed at this computer (DNS rebinding).
- S4. **JSON request bodies only.** Every request with a body must have `Content-Type: application/json`, and anything else gets `415`. Plain HTML forms on other websites can't send JSON, and a cross-site script that tries is stopped by the browser's CORS check.

**Safe content**

- S5. **Website links are http or https only.** A saved value can't run a script when it's clicked.
  - The API refuses an organization website that doesn't start with `http://` or `https://` (`422`, "Website must start with http:// or https://").
  - If you type a website with no scheme, such as `acme.com`, the form adds `https://`.
  - The page makes a link clickable only if it starts with `http://` or `https://`, and opens it in a new tab with `rel="noopener noreferrer"`.
- S6. **No unsafe content in the page.** React escapes everything it shows, and `dangerouslySetInnerHTML` is never used. The frontend sets a Content Security Policy that allows only the app's own scripts, styles, fonts and API.
- S7. **Database safety.** Every query goes through SQLAlchemy Core with bound parameters. There's no raw SQL and no SQL built from strings.
- S8. **Input checks.** The API checks every request body with Pydantic, whatever the form has already checked:
  - lengths: names up to 200 characters, descriptions and notes up to 10,000, emails and websites up to 320
  - types and ranges: value ≥ 0 and below US$1 trillion, probability 0–100, valid dates and stages
  - unknown fields are refused (`422`)
- S9. **Errors don't leak details.** The API returns the error shape in 2.4, never a stack trace or SQL. The details go to the backend's console log only.

**Data, dependencies and secrets**

- S10. **The database file stays out of git.** `data/`, `*.db`, `*.sqlite` and SQLite's `-wal` and `-journal` files are git-ignored, so business data is never committed. Tests use a database in a temporary folder.
- S11. **No internet traffic.** The app makes no outside requests at runtime: no fonts, analytics, tracking or update checks.
- S12. **Logs.** Logs don't include record contents such as names, emails or notes.
- S13. **No secrets.** The MVP needs no keys or passwords. Any `.env` file is git-ignored, ready for Supabase later.
- S14. **Deleted data on disk.** `docs/STATUS.md` says that deleted records stay readable in the database file until purging comes (concern 17).
- S15. **Dependencies.** Versions are pinned in `package-lock.json` and `uv.lock`. Before sign-off, `npm audit` and `uvx pip-audit` show no high or critical issues, or each one is noted in `docs/STATUS.md` with the reason it's accepted.

### 3.2 Design

| Need | Where |
|---|---|
| S1 | `npm run dev` starts `uvicorn ... --host 127.0.0.1`. `vite.config.ts` sets `server.host` and `preview.host` to `127.0.0.1` with `strictPort`. |
| S2, S4 | One FastAPI middleware in `backend/app/security.py` checks `Origin` and `Content-Type` before any route runs. No `CORSMiddleware` is added. |
| S3 | Starlette's `TrustedHostMiddleware` with `allowed_hosts=["localhost", "127.0.0.1"]`. |
| S5 | A shared `website` Pydantic type in the backend, and one `safeHref()` helper in the frontend that every link to a website goes through. |
| S6 | A `Content-Security-Policy` header set by Vite, with `default-src 'self'`, `connect-src 'self'`, and no outside sources. Vite's development reload needs a small allowance, which is only present in development. |
| S9 | One exception handler that turns any unexpected error into `500 {"error": "Something went wrong. Try again."}` and logs the details. |
| S10, S13 | `.gitignore` at the repo root. |

The order of the middleware is: trusted host check, then the origin and content-type check, then the routes.

### 3.3 Tests

- **Backend (pytest)**:
  - A foreign `Origin` gets `403` on every method, and the app's own origin and no origin are allowed (S2).
  - A foreign `Host` gets `400` (S3).
  - A body without `Content-Type: application/json`, such as a form post, gets `415` and changes nothing (S4).
  - A `javascript:`, `data:` or `ftp:` website gets `422`, and `http://` and `https://` websites are saved (S5).
  - Over-long, out-of-range and unknown fields get `422` (S8).
  - A forced error returns the plain error shape, with no stack trace or SQL (S9).
- **Frontend (Vitest)**: `safeHref()` returns no link for anything but `http://` or `https://`, and the form adds `https://` to a bare domain (S5).
- **End to end (Playwright, Chrome)**:
  - A website saved directly in the database as `javascript:alert(1)` shows as plain text and can't be clicked (S5).
  - No request leaves `127.0.0.1` while every screen is used (S11).
  - The response headers include the Content Security Policy (S6).
- **Before sign-off**:
  - `git check-ignore data/accountable.db` confirms the database is ignored (S10).
  - The app can't be opened from another computer on the network (S1).
  - `npm audit` and `uvx pip-audit` results are recorded (S15).
