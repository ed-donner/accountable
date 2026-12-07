# Accountable MVP specification

## Concerns for review

The design below uses these proposed defaults. Each affects what the salesperson sees or what happens to their data.

| Decision | Proposed behavior |
| --- | --- |
| What counts as reaching a stage in the funnel? | Count a deal once in each stage it actually enters, including its starting stage. A deal created in Proposal contributes its value to Proposal. Moving it to Won adds it to Won. Skipped stages receive nothing, and returning to a stage never counts the deal twice there. Use the deal’s current value. |
| What probabilities should the stages use? | Start New at 10%, Qualified at 25%, Proposal at 50%, Negotiation at 75%, Won at 100% and Lost at 0%. Allow manual overrides on open deals. Keep the two closed outcomes at their stated percentages. |
| Can a Lost deal reopen? | Allow it to move to any other stage. Reopening clears its actual close date and preserves the expected date and timeline. A later close records the new actual date. Won remains final. |
| What happens to linked records on deletion? | A deal needs an organization, so move it to another organization or delete the deal before deleting its organization. A contact can be unlinked. Deleting a contact clears its main-contact links on deals. Deleting a contact or deal removes its own timeline and follow-ups after the salesperson sees the impact and confirms. |

## Product and scope

One salesperson runs Accountable on their computer. They open the dashboard to choose their next follow-up, look up the customer and the last conversation, then log the outcome or move a deal. All five sections work offline after setup. SQLite keeps changes across refreshes and restarts.

The MVP uses US dollars and six fixed stages. Accounts, shared access, user audit history, remote deployment, ERP, AI, integrations, dark mode, phone layouts, extra reports, tags, custom fields, configurable stages and data import or export belong to later work.

## Screens and interactions

A persistent left navigation lists Dashboard, Organizations, Contacts, Deals and Pipeline. Each page has a clear title and indicates the active section. Record names link to detail pages. An empty list or chart explains what is missing. A failed save keeps the form values available for correction or retry.

### Dashboard

The landing page gives the most prominent space to **Follow-ups**. Group unfinished items under **Overdue**, **Due today** and **Later**, in that order, earliest date first in each group. Show the date, description and linked contact or deal. For a deal, show its main contact when known, otherwise its organization. The salesperson can open the record or select **Mark done**. Completion removes the task immediately and keeps the activity in its timeline.

| Dashboard element | What the salesperson sees |
| --- | --- |
| Won revenue | A line chart of monthly USD won. Align a bar chart of the number of deals won to the same month axis. Group by actual close month, include zero months between results and label values and units in both charts. |
| Open pipeline | Show total open value and expected revenue together. The figures use the same open deals and calculation as the board. |
| Sales funnel | A horizontal bar for each stage shows the value of distinct deals that reached it, using the rule above. Label each bar with its stage and USD value. Won and Lost are separate outcomes. A deal may appear in several bars, so the bars do not form a single revenue total. |
| Recent activity | One newest-first feed includes notes, calls, emails and automatic stage changes. Each entry gives the time, a short description and a link to its record. |

### Organizations, Contacts and Deals

Each section has a searchable table. Search matches displayed record text case-insensitively, including related names. Clicking a data-column heading toggles ascending or descending order using the underlying text, amount or date. Every table has an **Add** action and **Edit** and **Delete** on each row. Contact status filtering combines with search. Detail pages use linked lists for related records and timelines for history.

| Section | Table | Detail page and entry rules |
| --- | --- | --- |
| Organizations | Name, website and industry | Show company information and notes, then its linked contacts and deals. Require a name. |
| Contacts | Name, status, organization, job title, email and phone | Show the contact timeline, its organization when known and deals where this person is the main contact. A new contact defaults to Lead. Name and phone suffice to save one. The salesperson can add its organization later and filter the table by Lead, Qualified or Customer. |
| Deals | Name, organization, main contact, stage, USD value, probability and expected close date | Show the same fields, actual close date when closed, and the deal timeline. Require a name, organization, stage, nonnegative value and expected close date. Main contact is optional. An open deal with an expected date before today has a visible **Late** label in both the table and its card. |

On a contact or deal, **Log activity** accepts a type (Note, Call or Email), description, time of occurrence and optional follow-up date. Each activity belongs to the record where it was logged. Show newest first by occurrence time. The salesperson can edit or delete a logged activity. Moving or clearing its follow-up date updates the dashboard. A stage change creates a read-only timeline entry, such as “Moved from Proposal to Negotiation,” in both the deal history and recent activity.

Every deletion asks for confirmation, names the record and describes the consequences, including any linked deals, timeline entries or follow-ups affected. For a linked organization, replace the confirmation action with a list of **all** blocking contacts and deals. Link to each record so the salesperson can clear the relationship. Recheck links on deletion. Once the last one is cleared, allow confirmation. Canceling leaves the records intact.

### Pipeline

Display six columns in stage order, New through Lost. Each card shows the deal name and ID, organization, USD value, probability, expected close date and any Late label. **Add deal** in a column opens the form with that stage and probability selected. A new card goes at the bottom of its column.

Drop a card before, between or after other cards, or into an empty column. A manual probability survives edits and reordering while the deal stays in its stage. Changing stage resets the probability to the destination default and records one stage change. Editing the stage in the deal form applies the same rules and appends the card to the destination column. A Won card can be reordered within Won. The board and the form both prevent it from leaving Won. Renewed negotiations start with a new deal.

## Data and calculation rules

- **Dates.** Use the computer’s local calendar for today, expected close, actual close, follow-up groups and chart months. On entering Won or Lost, record the actual close date and retain the expected date. Creating a deal directly in a closed stage records its close too. An ordinary edit or same-stage reorder preserves the close date.
- **Money.** Store USD values as integer cents and probabilities as percentages from 0 to 100. Each column shows total face value and weighted value (the sum of value × probability / 100). Round the sum to cents for display. Board and dashboard open totals use only New, Qualified, Proposal and Negotiation. For example, a USD 10,000 deal at 25% adds USD 2,500 to expected revenue. Moving it to Won removes both contributions from the open figures.
- **Storage.** Organizations have many contacts and deals. A deal has one organization and an optional main contact. Each logged activity points to exactly one contact or deal and stores its follow-up date and completion state. Store a position with each deal and keep dated stage history, starting with its initial stage, so the funnel and timeline can be rebuilt after restart.
- **Consistency.** The backend owns validation and calculations. Save a move, affected card positions, probability, close date and history in one transaction. A stage change or reorder updates the visible board and figures immediately. If saving fails, restore the last saved board and show an error. Refresh affected detail, list and dashboard data after a successful change.

## Visual design

The selected mockup is [Daybook](https://github.com/zackyang077/accountable/blob/4b18c55214e1aa1d8bda5ca052529d145b90cf38/docs/mockups/daybook.html). Follow its sidebar calendar,
Dashboard and Pipeline layouts, including the compact stage labels on the board.

Use the light desktop layout from the Accountable brand guide. Set the page on pale gray `#F0F4F5` with white rounded panels, clear space between them and Midnight `#073B4C` text. Keep panel edges clear and omit top-of-page rules. Use Instrument Sans for headings and body, JetBrains Mono for numbers and identifiers, including card amounts and IDs, and reserve Instrument Serif for a tagline or quotation. Bundle fonts locally.

At laptop widths, give follow-ups the wider left panel and place the two open pipeline figures together on the right. Below them, pair the monthly charts so their month labels line up, then show the stage funnel and recent activity. On the board, keep cards wide enough to read their names and amounts. Let the columns scroll horizontally when needed.

Use Sea Green `#06D6A0` with Midnight for primary actions. For adjacent stages and series use Sea Green, Marigold `#FFC145`, Coral `#F78C6B`, Cerulean `#118AB2` and Raspberry `#EF476F` in order. Use Midnight with Sea Mist `#CDD8DB` text for the sixth stage, Lost. Use Midnight text on the first three fills and white on Cerulean and Raspberry. Darken green or marigold when used as text on light surfaces. Pair alerts with a word such as **Late** and give charts direct labels. Use short business English and include USD on every monetary value, including axes and tooltips.

## Local operation

React and TypeScript run in Vite under `frontend/`, using Node.js 26 (24 or later supported). Use established components for tables, charts and drag-and-drop, such as TanStack Table, Recharts and dnd-kit. The frontend calls a local FastAPI JSON API in `backend/`. Python 3.12 runs under uv with `pyproject.toml` and `uv.lock` at the root. All database work uses SQLAlchemy Core expressions against a local SQLite file. Serve the app on loopback and load fonts, chart code and other assets locally.

Root npm scripts use `frontend/` as a workspace. After the one-time dependency setup, `npm run dev` starts both servers on macOS, Linux and Windows. Document setup, the local browser address and commands in `docs/STATUS.md`. Seed only a new database on startup. The explicit `npm run seed` command replaces saved data with the sample set, even after the user has emptied a table.

Seed organizations across industries, contacts in every status and deals in all six stages. Include wins and losses across past months, future expected closes, late open deals, stage history and activities due before, on and after the seed date. Anchor those dates to the day of creation or reset so all dashboard sections have meaningful examples on first use.

## Acceptance

1. After setup, disconnect from the internet, run `npm run dev` and open the dashboard. Visit all five sections and check the sample records, local fonts and charts. Make an edit, refresh, restart and verify it persists. Run `npm run seed` against disposable data and verify the examples return.
2. Add, search, sort, edit and delete from each record table. Save a lead with only name and phone, link its organization later and find it by status. Add a deal for that organization, then assign its main contact. Verify the links in both directions where displayed. Try deleting the organization with a deal and a contact, clear one link, then the other, and verify that only the final attempt can be confirmed.
3. Log a call on a contact and a note on a deal. Edit, complete and delete follow-ups and verify task groups, timelines and recent activity. Check that an upcoming follow-up moves to Due today and then Overdue as the local date advances.
4. Give an open deal a custom probability, reorder it, then drop it between two cards in another stage. Check persistent order, default probability, exactly one stage event and updated totals. Repeat with an empty column, a form-based move and a deal added directly in a column. Verify the late indicator, Won restrictions and funnel counts for a skipped or revisited stage.
5. For a USD 10,000 deal expected in November and won in December, December gains one win and USD 10,000. Both dates remain visible. Create a fresh deal for January negotiations and verify the December figures stay the same.
6. `npm test` runs frontend Vitest, backend pytest and Playwright Test in `e2e/` using installed Google Chrome. Browser tests start the app themselves and all automated tests use isolated data. Before release, walk through the workflows above in a real browser, inspect every screen against the brand guide and verify that the browser console has no errors.
