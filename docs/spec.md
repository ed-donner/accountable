# Accountable MVP specification

## Concerns

- The brand fonts come from Google Fonts, and the app must start and run offline after setup. Bundle the font files and their licenses with the frontend so the browser can load them locally.
- A pipeline move can change card order, probability, close dates, timeline history, and dashboard figures in one action. Save the move in one database transaction and return the saved state so every view can recover cleanly if the save fails.
- Overdue states, the default actual close date, and monthly sales depend on the local calendar. Keep calendar dates separate from timestamps and verify the behavior around midnight and month boundaries.
- The first launch adds sample records, and `npm run seed` replaces the current database contents with sample data. Document that effect next to the command and use a separate database for tests.

## Scope and users

Accountable is a local sales CRM for internal sales staff and managers in small businesses. It helps someone open a customer organization, see its contacts and deals, understand each deal's stage and value, review what happened, and see what needs doing next. The MVP supports one person on their own laptop or desktop, across industries and sales processes. [Product intent](intent.md)

The five sections are Dashboard, Organizations, Contacts, Deals, and Pipeline. Shared access, sign-in, hosted use, and user attribution are later scope. The MVP also excludes dark mode, phone layouts, AI features, email, calendar and phone integrations, additional currencies, reports beyond the dashboard, tags, custom fields, stage configuration, and import or export.

## Screen and interaction design

**Selected mockup: Follow-up Desk (mockup 2).** Use it as the visual reference for the Dashboard and Pipeline. The Dashboard keeps overdue follow-ups and recent activity visible beside sales figures. The Pipeline uses tinted stage headers and a neutral board so the stage, totals, and overdue cards are easy to scan. [HTML mockup](mockups/follow-up-desk.html) · [Chrome screenshot](mockups/follow-up-desk.png)

Use a persistent left navigation ordered Dashboard, Organizations, Contacts, Deals, and Pipeline. Dashboard opens at `/`. The other sections use `/organizations`, `/contacts`, `/deals`, and `/pipeline`, with addressable record details under each record's list route. The header identifies the current page and places its main action beside it. Keep links between related records so a salesperson can work from a customer organization through to a deal or activity.

Record lists and linked-record tables share the same controls. Put search, any filters, and the add action above the table. Search is case-insensitive and matches visible text, including related names, within the current list scope. Clicking a sortable data heading toggles ascending and descending order and shows the direction. Each row has edit and delete actions and a link through its name to the detail page. Forms show field errors beside the relevant input, preserve entered values on a failed save, and close or navigate only after confirmation from the API. Empty sections and empty search results explain how to add a record or clear the search. A failed load offers a retry.

| Section | Layout and behavior |
| --- | --- |
| Dashboard | Place open pipeline value and expected revenue in two summary cards across the top. In the wider left column, stack the monthly Won line chart, open-stage value bar chart, and compact pipeline overview. In the right column, place follow-ups above recent activity, with links back to the relevant record. Give the overdue follow-up group a pale Raspberry background. |
| Organizations | List name, website, and industry. An organization detail shows its website, industry, and notes, plus tables of linked contacts and deals. Show the earliest incomplete follow-up across those records with its due date and source link. The add actions on linked tables preselect the organization. |
| Contacts | List name, organization, status, job title, email, and phone. Filter by All statuses, Lead, Qualified, or Customer. The detail shows the organization link, contact information, linked deals where this is the main contact, and the contact's activity timeline. |
| Deals | List name, organization, main contact, stage, value, probability, and close date. Label close dates as expected or actual according to the stage. The detail shows the same deal information, links to its organization and main contact, and the deal's timeline. An open deal past its expected close date shows an **Overdue** label beside the date in the list and on its pipeline card. |
| Pipeline | Place a pale Cerulean summary strip above six neutral stage columns. Tint each rounded stage header with its stage color and show its deal count and totals. Use white deal cards and place an **Add deal** action at the foot of each column. A card shows the deal name, organization, value, close date where present, and any overdue label. The deal name opens its detail. Allow horizontal board scrolling when needed, keeping all columns available on a laptop. |

### Pipeline and timelines

- A drop can place a card before, between, or after existing cards, including in an empty column. Show the insertion position during dragging. Support keyboard movement and provide a visible focus state. An in-column drop only changes order. A cross-column drop also changes the stage and applies the stage rules below. Apply the same stage rules when editing a deal. A deal added through a column starts at its stage and is appended to that column. Editing a stage from the deal form appends the deal to the destination column.
- Update the board's displayed position and totals when the card is dropped. Show the move as pending and allow the next move after the save returns. Keep the saved position on refresh. If the move fails, restore the last saved board and show a readable error with a way to retry. Refresh affected deal, timeline, and dashboard data after a successful save.
- On a contact or deal detail, **Log activity** opens a form for Note, Call, or Email with description, when it happened, and an optional follow-up date. The activity time defaults to now. Timelines show newest first by when each entry happened. A user can edit and delete manual activities. Each saved deal stage change creates a read-only timeline entry, such as **Moved from Proposal to Negotiation**, and appears in dashboard recent activity. A reorder within a stage produces no timeline entry.
- Confirm each permitted deletion and describe its effect on linked records and follow-ups. Block deleting an organization with linked contacts or deals and tell the user to reassign or remove them first. Deleting a contact clears its main-contact links, keeps the linked deals and their timelines, and deletes the contact's activities and follow-ups. Deleting a deal removes its timeline and follow-ups and keeps its organization and contacts. Deleting a manual activity also removes its follow-up, if it has one.

## Data and business rules

| Record | Fields and relationships |
| --- | --- |
| Organization | ID, required name, optional website, industry, and notes. One organization can have many contacts and deals. |
| Contact | ID, required name, organization, and status, plus optional email, phone, and job title. Status is Lead, Qualified, or Customer and defaults to Lead. A lead is a contact at Lead status. |
| Deal | ID, required name, organization, stage, USD value, and probability, plus optional main contact and expected close date. Store actual close date separately and require it while closed. Store a position within the stage. The main contact, when present, belongs to the same organization as the deal. |
| Activity | ID, exactly one owner (contact or deal), type, description, when it happened, optional follow-up date, and completion flag. Store system stage changes as deal-owned timeline entries with previous and new stage and the transition timestamp. One activity can have one follow-up. |

The API validates required values, allowed stages and statuses, and dates. Store nonnegative USD values as integer cents and probability from 0% through 100%, with up to two decimal places. When an organization change on a deal makes its main contact ineligible, clear the form selection and require the saved link to be valid. When moving a contact would invalidate existing main-contact links, identify the affected deals and require those links to be changed or cleared first. This lets the user deliberately resolve a relationship before reassigning the contact.

| Stage | Default close probability | State |
| --- | --- | --- |
| New | 10% | Open |
| Qualified | 25% | Open |
| Proposal | 50% | Open |
| Negotiation | 75% | Open |
| Won | 100% | Closed |
| Lost | 0% | Closed |

- A new deal takes the stage's default probability. Every stage change applies the destination default. A manual probability on an open deal is kept through edits in the same stage and can be changed separately. Closed deals use the fixed stage probability.
- Creating a closed deal or moving an open deal to Won or Lost defaults the actual close date to today. The user can edit the actual date on a closed deal. Moving between Won and Lost keeps the recorded actual date. Reopening clears the actual date and restores the previous expected date if one was recorded. The deal shows its actual date while closed and its expected date while open.
- Store expected close, actual close, and follow-up dates as calendar dates. Store activity times as timezone-aware timestamps and display them in the local timezone. An open deal with an expected close date earlier than local today is overdue. An incomplete follow-up before local today is overdue. One dated today or later is upcoming. A deal without an expected close date has no overdue state. Recompute date-dependent labels at the local date rollover and when the user returns to the app.
- A follow-up begins incomplete. Dashboard completion retains its date and the source activity and removes it from the active lists. The source timeline shows the due date and completion state. Editing the due date preserves the completion state. Removing the due date removes the follow-up and clears the completion flag.

## Dashboard calculations and charts

| Display | Calculation and presentation |
| --- | --- |
| Monthly Won sales | Group current Won deals by local calendar month of actual close date. Plot the total USD value as a line and show both deal count and value in the month detail. Show at least the current month and the previous five, extending the range to include every recorded Won month. Show zero in months without wins. |
| Sales funnel | Use a horizontal bar chart in stage order for the total face value of open deals in New, Qualified, Proposal, and Negotiation. Keep empty open stages visible at zero. |
| Pipeline overview | Show the four open stages as adjacent labeled segments with deal counts and a link to the full board. |
| Open pipeline and expected revenue | Sum deal value across the four open stages. Expected revenue is the sum of each open deal's value multiplied by its probability as a fraction. Use the same definitions for dashboard and board totals. The board also shows face value per column and expected revenue per open column. Keep calculation precision through each sum and round to cents for currency display. |
| Follow-ups | Show every incomplete dated follow-up grouped as Overdue or Upcoming, due date first in each group. Show the linked record, activity description, due date, and a **Mark done** action. |
| Recent activity | Show the ten latest contact and deal activities and stage changes, newest first by the time they happened, with a link to the source record. |

A $10,000.00 USD deal at Proposal contributes $10,000.00 USD to the Proposal bar and $5,000.00 USD to expected revenue at its default 50%. Moving it to Won removes those open contributions and adds one deal and $10,000.00 USD to the recorded actual-close month. Editing a Won deal's value or actual close date updates that month or moves its contribution to the corrected month. Lost deals are excluded from Won sales and open totals throughout.

## Brand and accessibility

- Use Instrument Sans for headings and body text, JetBrains Mono for numbers, dates, and identifiers, and Instrument Serif only for an accent such as a tagline or quote if one is used. Load these from bundled fonts.
- Use Midnight `#073B4C` ink, page background `#F0F4F5`, and white rounded panels and cards without outlines. Keep the dashboard visually distinct through clear hierarchy, generous spacing, and the three chart treatments. Avoid single-edge panel borders, single-line top borders, and heavy use of gradients.
- Use Sea Green `#06D6A0` with Midnight text for the primary action, Marigold `#FFC145` and Coral `#F78C6B` with Midnight text for secondary and tertiary accents, Cerulean `#118AB2` for information, and Raspberry `#EF476F` for alerts. Use the brand sequence for chart series and open stages. On the board use Raspberry for Lost and a neutral surface with a clear Won label for the sixth color slot. Use the alert and information colors as marks beside readable Midnight text on light panels when small text needs higher contrast. Darken green and gold if used as text on a light surface.
- Pair state colors with words, chart labels, or symbols. Make chart values available through keyboard-operable details or adjacent text. Use visible focus, labeled form fields, and plain business English. Format money with the dollar amount and USD, including in chart labels or a shared chart-axis label. [Accountable brand skill](../.claude/skills/brand/SKILL.md)

## Local application design

- Build the frontend in React and TypeScript with Vite under `frontend/`, and the JSON API in FastAPI on Python 3.12 under `backend/`. Use a root npm workspace with `frontend/` as a member and manage Python dependencies with root `pyproject.toml` and `uv.lock` files. Prefer maintained libraries for the tables, charts, and drag-and-drop interactions. Use a relative `/api` path proxied by the local frontend server. Bind both services to loopback for normal use.
- Use SQLAlchemy Core with a local SQLite database and enforce foreign keys. Save every mutation to SQLite before acknowledging it. Stage changes, ordering, date and probability updates, and the generated history entry commit together. Use per-stage positions and update the affected columns in the move transaction. A move request identifies the deal, the destination stage, and the insertion position. Multi-record deletions and link updates also commit together.
- Provide JSON list, detail, create, update, and delete operations for organizations, contacts, and deals, activity mutations under their contact or deal, a follow-up completion operation, a pipeline read and move operation, and a dashboard read. Compute pipeline and dashboard totals from saved deals using the same calculation rules. Return actionable field errors and relationship conflicts. Table search, sort, and contact filtering can run against the loaded records in the frontend.
- First-time setup can download Node.js 24 or later with npm, uv, Python 3.12, Google Chrome, and project dependencies. After setup, the root workspace's `npm run dev` starts both services without network access on macOS, Linux, and Windows. All assets and data come from the local app. Keep the database between starts and refreshes.
- Seed a new database once. Sample data uses several industries, contacts at all statuses, deals at every stage, Won and Lost deals across previous months, open deals with future and past expected close dates, and dated activities with upcoming and overdue follow-ups. Use dates relative to the day the seed runs. The root `npm run seed` command resets local data to that sample set. Ordinary restarts preserve user edits, including a database that the user has emptied. [Technology stack](TECH_STACK.md)

## Acceptance

1. Follow initial setup, disconnect from the internet, run `npm run dev`, and open Dashboard in desktop Chrome. Verify visible sample data across all five sections and locally loaded fonts.
2. Add, find, sort, edit, and delete organizations, contacts, and deals from their tables. Filter contacts by each status. Confirm relationship and deletion behavior, verify edits after refresh and restart, and verify that seeding restores the sample data.
3. From a customer organization, find its contacts, deals, and next follow-up. Open a deal and confirm its current stage and timeline. Add a deal within a pipeline column. Move cards within and between columns and verify the persisted order, close dates, probability resets, timeline entries, and refreshed totals. Verify overdue open deals in both the deal table and board.
4. Log, edit, and delete activities on contacts and deals. Check the order of their timelines, verify recent activity and follow-up groups, and mark a follow-up done from the dashboard. Confirm the timeline still shows the completed activity. Verify that date boundaries, closing, reopening, and edits to Won deals produce the expected totals and monthly groupings.
5. Run `npm test` to run Vitest, pytest, and Playwright Test. The browser tests start the app with a separate test database and use installed Google Chrome. Then complete a desktop Chrome walkthrough across all sections, checking the browser console for errors. The walkthrough includes finding a customer, reviewing open deals, moving one to Won, logging an activity, and completing its follow-up. Inspect the light-mode layout, text, charts, and controls against the brand skill and compare the Dashboard and Pipeline with the selected Follow-up Desk mockup.
