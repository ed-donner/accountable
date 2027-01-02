# Spec: the Accountable MVP

This document turns `docs/intent.md` into requirements and a design. The stack is in `docs/TECH_STACK.md` and the look is in the brand skill, `.claude/skills/brand/SKILL.md`.

## Concerns

### Risks to know about

1. **Nothing backs up your records day to day.** Copies are saved only when you run `npm run seed` or `npm run clear`. The database is in the project folder, unencrypted, so deleting the folder deletes the records and the copies. Include `data/` in your computer's own backups before you rely on it.
2. **The drag-and-drop library is stable but quiet.** `@hello-pangea/dnd` suits this board best, but its last release was in February 2025. The board's code will keep it in one component, so it can be replaced.
3. **A board with 1,000 cards is the hardest speed target.** Build it early and measure it with 1,000 deals before polishing it. To keep it quick, only the cards in view are drawn, so the browser's own Find can't see the rest. The search box on the Deals table can.
4. **The sample data gets old.** Its dates are set from the day it's loaded, so after a few weeks most follow-ups are overdue. `npm run seed` refreshes it, and replaces everything else too.

### Decided

These were open concerns, now settled. The first and fourth add to what `docs/intent.md` says.

1. **A mistaken drop on Won or Lost can be undone** for 10 seconds (PIPE-7). Dragging the card back later still doesn't restore anything.
2. **Two commands are added:** `npm run setup` for first-time setup and `npm run clear` to start empty. Both are in `docs/TECH_STACK.md`.
3. **The funnel counts a lost deal up to the stage it was lost from,** so it shows where value drops out. It never counts one in Won.
4. **A follow-up can have its own "Next step"** (ACT-2), so the dashboard says what to do, not only what happened.
5. **Cerulean and Raspberry are darkened slightly behind small text and on buttons.** White on the exact colors has a contrast of 4.0 and 3.6, below the usual minimum of 4.5. Charts, icons and large areas use the exact colors.
6. **Stage colors:** open stages take Sea Green, Marigold, Coral and Cerulean in the brand's order, Won is Midnight and Lost is Sea Mist. Raspberry is kept for late deals, overdue follow-ups, errors and deleting.
7. **If time runs short, these go first, in this order:** the win rate figure, the Last activity column, then adding an organization or contact from inside another form.

## Requirements

### Everywhere

- **GEN-1** Five sections are always one click away: Dashboard, Organizations, Contacts, Deals and Pipeline. The app opens on the Dashboard.
- **GEN-2** Every page has its own address, so refresh, back, forward and bookmarks work. Going back to a table keeps its search, sorting, filter and page.
- **GEN-3** Every change is saved before the app says it's saved. If saving fails, the app says so in plain words, and what was typed is still there.
- **GEN-4** Money is shown in US dollars, as in `$48,000`. Dates are shown as `Dec 31, 2026`.
- **GEN-5** Every screen looks finished with no records: it says what will appear there and offers the button that adds the first one.
- **GEN-6** Everything works with the keyboard, including moving cards. Color is never the only way something is shown.

### Tables: Organizations, Contacts and Deals

- **TAB-1** Each table has a search box that filters as you type, headings that sort when clicked, 50 rows to a page, an Add button, and Edit and Delete on every row. Clicking a row opens the record.

| Table | Columns | Search looks in |
|---|---|---|
| Organizations | Name, industry, website, contacts, deals, open pipeline value | Name, industry, website |
| Contacts | Name, status, organization, job title, email, phone, last activity | Name, organization, job title, email, phone |
| Deals | Name, organization, main contact, stage, value, probability, close date | Name, organization, main contact, stage |

  Last activity is the date of the latest note, call or email on the contact, or on a deal where they're the main contact. Stage changes don't count.

- **TAB-2** Contacts can be filtered by status: All, Lead, Qualified or Customer, each with its count. A contact added while a filter is on starts with that status. Otherwise it starts as a lead.
- **TAB-3** Deleting asks first and says exactly what will happen, with counts. For example: "Delete Maria Lopez? 2 linked deals will stay, without a main contact. 5 timeline entries will be deleted, including 1 open follow-up."

### Records

- **REC-1** Required fields: a name for an organization or contact, a name and stage for a deal. Everything else is optional.
- **REC-2** An organization's page shows its details, contacts and deals, and can add either one already linked to it.
- **REC-3** A contact's page shows their details, organization, deals and timeline, and has the form for logging an activity.
- **REC-4** A deal's page shows its details, organization, main contact and timeline, has the form for logging an activity, and lets you change the stage directly.
- **REC-5** Records can be edited and deleted from their own page as well as from the table.
- **REC-6** When choosing an organization or contact in a form, you can type a new name and add it there. Choosing a main contact fills in an empty organization with theirs.
- **REC-7** Deleting an organization unlinks its contacts and deals. Deleting a contact unlinks their deals and deletes the contact's own activities. Deleting a deal deletes its activities and stage changes.

### Deals and stages

- **DEAL-1** The usual probability of close is New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. A deal takes its new stage's probability whenever its stage changes. A probability set by hand lasts until then. Won and Lost are fixed at 100% and 0%.
- **DEAL-2** A deal that enters Won or Lost takes today as its close date, wherever the change is made. Forms fill in the date and probability as soon as a stage is chosen, so you can change them before saving and what you see is what's saved.
- **DEAL-3** A Won or Lost deal must have a close date, and it can't be in the future.
- **DEAL-4** A deal that enters Won, including one added straight into Won, makes its main contact a customer, and the app says so. Nothing else changes a contact's status automatically.
- **DEAL-5** A deal moved back to an open stage keeps its close date. The contact's status stays as it is.
- **DEAL-6** Each change of stage adds one entry, such as "Moved from Proposal to Negotiation", to the timeline. These entries can't be edited or deleted, except by Undo (PIPE-7). Creating a deal, or reordering it within a column, adds none.
- **DEAL-7** An open deal is late from the day after its close date. It's marked "Late" in the table, on its page and on its card.

### Pipeline

- **PIPE-1** One column per stage, in order. Each card shows the deal's name, organization, value, probability and close date.
- **PIPE-2** A card can be dropped anywhere in any column, and stays there after a refresh.
- **PIPE-3** The board shows the value and expected revenue of open deals. Each column shows its own value, expected revenue and number of deals. All of them change the moment a card is dropped.
- **PIPE-4** If a move can't be saved, the card and the totals go back and the app says why.
- **PIPE-5** Each column has an Add button that opens the deal form at that stage. A new deal goes to the top of its column, and so does a deal whose stage was changed somewhere else.
- **PIPE-6** All six columns fit side by side on a screen 1280 pixels wide. Each column scrolls on its own.
- **PIPE-7** After a card is dropped into Won or Lost from another column, the message that appears has an Undo button for 10 seconds. Undo puts back the deal's stage, place, close date and probability and its main contact's status, and removes the timeline entry. If any of these has been changed again since the drop, nothing is undone and the app says why. One exception: a contact who has won another deal since the drop stays a customer, and the rest is undone. If that win is undone too, their status goes back to what it was before the first.

### Activities and follow-ups

- **ACT-1** An activity is a note, call or email with a description and a date, which is today unless changed and can't be in the future. It belongs to one contact or one deal: the one it was logged on.
- **ACT-2** The form is open and ready at the top of each timeline. A follow-up date can be picked or set with one click: Tomorrow, In 3 days or Next week, which is 7 days from today. Once there's a date, an optional "Next step" field appears, for what needs doing. Removing the date removes the next step.
- **ACT-3** Timelines run newest first by date, then by when each entry was logged.
- **ACT-4** A contact's timeline also has the activities and stage changes of every deal where they're currently the main contact, each labeled with the deal's name.
- **ACT-5** A follow-up is upcoming until its date has passed, then overdue, until it's marked done. It can be marked done, or not done, from the dashboard and the timeline. Marking one done on the dashboard takes it off the list, so the message has an Undo button for 10 seconds.
- **ACT-6** Activities can be edited and deleted from the timeline. Deleting asks first.

### Dashboard

- **DASH-1** The dashboard shows the figures and panels below. Every deal, contact and follow-up on it links to its page.
- **DASH-2** Its figures always match the records. Returning to it after any change shows the new figures.

| Figure or panel | Definition |
|---|---|
| Revenue won this month | Total value of Won deals with a close date this month, with last month's total beside it |
| Open pipeline | Total value of open deals, with how many there are and how many are late |
| Expected revenue | Each open deal's value times its probability, added up |
| Win rate | Won deals divided by won and lost deals, over the last 12 months |
| Revenue won by month | Line chart, last 12 months |
| Deals won by month | Bar chart, last 12 months |
| Open pipeline by stage | Value and expected revenue of each open stage |
| Sales funnel | Value that reached each stage, from New to Won, and the share that carried on from the stage before |
| Follow-ups | All that aren't done, overdue first and then by date. Each shows its next step, or the activity's description if it has none. Shows 8, with a button to show the rest |
| Recent activity | The latest 10 activities and stage changes |

- "Last 12 months" means this month and the 11 before it. Months with nothing in them show zero.
- The funnel covers open deals, plus deals won or lost in the last 12 months. An open or Won deal counts in its current stage and every stage before it. A Lost deal counts up to the stage it was in just before it was lost, or only in New if it was added as Lost. If that stage was Won, it counts up to Negotiation, because Won is only for deals that are still won.
- A deal with no value counts as $0.
- Expected revenue is added up exactly and rounded once, at the end, with halves rounded up. The dashboard and the board use the same rule, so they always agree.

### Data and commands

- **DATA-1** `npm run dev` starts the app. The first time, it loads the sample data. After that, it never adds or removes records.
- **DATA-2** `npm run seed` replaces everything with fresh sample data. `npm run clear` removes everything, and the app stays empty after a restart.
- **DATA-3** Both save a dated copy first, such as `data/backups/accountable-2026-12-31-162045.db`, and print where it is. If the copy fails, they stop and change nothing. If they fail partway, the old records are still there. If there's no database yet, they say there was nothing to copy.
- **DATA-4** The sample data has about 25 organizations across at least 6 industries, 60 contacts and 50 deals. It covers every status and stage, wins in each of the last 12 months, losses, closings in the months ahead, 3 or more late deals, and both overdue and upcoming follow-ups.
- **DATA-5** The app can only be reached from the computer it runs on, and it sends nothing to the internet.

### Speed

Measured on the user's laptop with 1,000 organizations, 1,000 contacts, 1,000 deals and 5,000 activities.

- **PERF-1** Searching, sorting and filtering show results within 100 milliseconds.
- **PERF-2** Opening any page takes less than half a second.
- **PERF-3** A card follows the pointer smoothly and lands without a pause.
- **PERF-4** From the Contacts table, adding a contact takes one click, typing and Enter. From a contact's or deal's page, logging a call with a follow-up takes typing and two or three clicks.

## Design: how it works

### Parts

```
Browser: React app  ->  Vite (port 5173)  ->  /api  ->  FastAPI (port 8000)  ->  data/accountable.db
```

```
package.json, pyproject.toml, uv.lock
backend/    API, rules, dashboard figures, sample data, seed and clear commands, tests
frontend/   React app and its unit tests
e2e/        browser tests
data/       the database and its backups, never committed
```

Both servers listen only on `127.0.0.1`. If a port is taken, startup stops and says which one.

### Main choices

| Choice | Why, and what was passed over |
|---|---|
| All business rules live in the backend | Stage, close date, customer and late rules give the same result from the board, the forms and the API |
| Tables load all their rows, then search and sort in the browser | Instant at 1,000 records. Searching on the server would be needed at around 10,000 |
| The Deals table and the board share one list of deals | They can't disagree |
| A card's place is saved as "just before this other card" | Correct even if the list on screen is slightly out of date. Saving a row number isn't |
| Values are whole US dollars, stored as integers | No rounding errors. Amounts with cents are refused with a clear message |
| Dates are stored without a time | No time zone errors, and one less field to fill in. "Today" is always worked out by the backend from the computer's clock |
| A one-row table marks the database as set up | The app can tell an empty database from a new one. It's written in the same transaction as the sample data or the clearing |

### Libraries

| Job | Library |
|---|---|
| Pages, data | React Router, TanStack Query |
| Tables | TanStack Table 9 |
| Long pipeline columns | TanStack Virtual, which draws only the cards in view. The drag library recommends this above 500 cards |
| Charts | Recharts 3 |
| Board | `@hello-pangea/dnd`, made for this kind of board, with keyboard support. `@dnd-kit/core` was last released in 2024, and its replacement hasn't reached version 1 |
| Dialogs, pickers, dates | React Aria Components |
| Forms, messages | React Hook Form, Sonner |
| Styling, icons, fonts | Tailwind CSS 4, Lucide, Fontsource (fonts bundled, so they work offline) |
| Starting both servers | concurrently |

Use TypeScript 6.0, not 7: `typescript-eslint`, the usual tool for checking TypeScript code, doesn't support 7 yet. TanStack Table 9 is a recent major version, so check its current documentation when building.

### Data

| Table | Fields |
|---|---|
| `organizations` | id, name, website, industry, notes |
| `contacts` | id, name, email, phone, job_title, organization_id, status |
| `deals` | id, name, organization_id, main_contact_id, stage, value, probability, close_date, position |
| `activities` | id, type, contact_id or deal_id, description, happened_on, follow_up_on, next_step, done |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_on, and what Undo needs: the previous close date, probability, position and contact status |
| `app_info` | one row: schema version, date set up |

- Every record also has `created_at`, which puts entries from the same day in order.
- The database enforces the rules it can: the links between records and what happens on delete, exactly one of contact or deal on an activity, valid stages, statuses and types, probability from 0 to 100, and values of zero or more.
- SQLite ignores links unless told otherwise. Turn them on for every connection with Python's `setconfig(SQLITE_DBCONFIG_ENABLE_FKEY, True)`, which needs no raw SQL.
- Copies are made with SQLite's own backup function, so they're complete even if the app is running.
- Websites get `https://` added if it's missing. Only `http` and `https` addresses are accepted.
- Two records can have the same name. The app doesn't look for duplicates.

### API

All under `/api`, in JSON.

| Endpoint | Does |
|---|---|
| `GET`, `POST` on `/organizations`, `/contacts`, `/deals` | List all, add one |
| `GET`, `PATCH`, `DELETE` on `/organizations/{id}` and the others | Open, change the fields sent, delete |
| `GET /{type}/{id}/delete-preview` | Counts for the delete message |
| `POST /deals/{id}/move` | Takes a stage and the card to go before, or none for the end of the column |
| `POST /deals/{id}/undo-move` | Reverses the deal's latest change of stage, if it was into Won or Lost and nothing it set has changed since |
| `GET /contacts/{id}/timeline`, `GET /deals/{id}/timeline` | Activities and stage changes, newest first |
| `POST /activities`, `PATCH`, `DELETE /activities/{id}` | Log, edit or mark done, delete |
| `GET /dashboard` | Every dashboard figure in one reply |

Each change is one transaction, so a move to Won saves the stage, date, probability, place, timeline entry and contact status together or not at all. Invalid input returns a message for each field, shown beside that field.

### Testing needs

- The database's location and both ports can be set, so tests use their own and can run while the app is open.
- Rules that depend on "today" take it as an input, so month ends and late dates can be tested.
- A test-only generator makes the 1,000-record database for the speed checks.

## Design: how it looks

### Chosen mockup: Day sheet

The look to build is `docs/mockups/mockup-2-day-sheet.html`, with its two screenshots beside it.

**Why:** it shows the most information at once. Follow-ups, the main figures and the charts sit side by side, and a pipeline column fits about 8 cards on a laptop screen, where the other two fit about 4. The cost is that it's the least colorful of the three.

What to keep from it:

- Narrow navigation on the left, with an icon and a label for each section.
- The dashboard opens with the sentence in large type. Follow-ups are on the left at reading size, with recent activity below them. The figures and charts are on the right.
- Follow-ups are grouped under Overdue, Today, This week, Next week and Later. Weeks run Monday to Sunday. A group with nothing in it is left out.
- Color stays quiet. On these two screens, stage colors appear only in the charts and as a small square beside each column's name. Tables and record pages use small colored labels for stage and status.
- Pipeline cards are small and all the same height, with three lines: name, then organization and probability, then value and close date.
- When a name doesn't fit on a card, it's shortened, and the full name shows on hover.

Where the mockup and the requirements above differ, the requirements win. Its records are invented, and its buttons and dragging don't work. The other two mockups, Flow and Blocks, were not chosen.

### Color

| Use | Color |
|---|---|
| Page, panels | `#F0F4F5`, white. Panels are rounded, with no outline |
| Pipeline columns, behind the cards | `#E3EAEC` |
| Text, quieter text | Midnight `#073B4C`, `#4A6B78` |
| Main button | Sea Green `#06D6A0` with Midnight text. One per screen area |
| New, and Lead | Sea Green, Midnight text |
| Qualified, for deals and contacts | Marigold `#FFC145`, Midnight text |
| Proposal | Coral `#F78C6B`, Midnight text |
| Negotiation | Cerulean `#118AB2`. With small text: `#0E7497`, white text |
| Won, and Customer | Midnight, white text |
| Lost | Sea Mist `#CDD8DB`, Midnight text |
| Late, overdue, errors, delete | Raspberry `#EF476F`. With small text: `#C2224C`, white text |
| Links | `#0E7497` |
| Field outlines | `#708A95` |

A stage has the same color on every screen. All the small-text pairs above reach a contrast of at least 4.5.

### Type

- **Instrument Sans** for headings, labels and body text.
- **JetBrains Mono** for money, percentages, dates and counts, lined up on the right in tables.
- **Instrument Serif** in one place: a sentence at the top of the dashboard made from the data, such as "3 follow-ups are overdue and 2 deals are running late."

### Charts

- Charts of won deals use Midnight, the Won color. A Sea Green line would be too faint on white, with a contrast of 1.9.
- Sea Green, Marigold and Coral are pale against white, and Marigold and Coral look alike. So every stage in a chart has its name and value written beside it, with a gap between neighbors.
- Hovering shows exact figures. Grid lines are faint, and no chart has two vertical scales.
- Each chart's figures can also be read by a screen reader.

### Screens

Dashboard:

```
[nav]  Thursday, Dec 31, 2026
       4 follow-ups are overdue and 3 deals are running late.

       [ Follow-ups             ] [ Revenue won this month | Revenue won by month  ]
       [   Overdue              ] [ Open pipeline          | (line)                ]
       [   Today                ] [ Expected revenue       |                       ]
       [   Next week            ] [ Win rate               |                       ]
       [   Show all 11          ] [ Deals won by month     ] [ Open pipeline       ]
       [ Recent activity        ] [ (bars)                 ] [ by stage            ]
       [                        ] [ Sales funnel                                   ]
```

Pipeline:

```
[nav]  Pipeline                    Open pipeline $525,300   Expected revenue $228,565   [ Add deal ]

       New  8        +  Qualified  6  +  Proposal  5   +  Negotiation  5  +  Won  20   +  Lost  12  +
       $136,800         $106,000         $129,000         $153,500           $415,500     $233,000
       $13,680 expected $31,900 expected $64,500 expected $118,485 expected  ...          ...
       [ card ]         [ card   Late ]  [ card ]         [ card ]           [ card ]     [ card ]
```

Contact or deal page:

```
Maria Lopez  (Customer)                                     [ Edit ] [ Delete ]

[ Details             ]   [ Log:  Call | Note | Email                         ]
[ Organization        ]   [ What happened?                                    ]
[ Deals               ]   [ Follow up: Tomorrow | In 3 days | Next week | Pick ]
                          [ Next step (optional)                        ]

                          Timeline
                          Dec 30  Call   Agreed the new price
                          Dec 28  Stage  Moved from Proposal to Negotiation
                                         Harbor Foods renewal
```

- Adding and editing open in a dialog over the page. The first field is ready to type in, and Enter saves. Closing a form with unsaved changes asks first.
- Late cards have a Raspberry "Late" label with an icon. Cards are all the same height.
- Movement is brief and only where it helps: a card lifting and settling, and a dialog opening. It's turned off for people whose computer asks for reduced motion.

### Words

Plain and short, with no exclamation marks. Buttons say what they do: "Add contact", "Log call", "Delete deal".

| Moment | Words |
|---|---|
| A deal is won | Harbor Foods renewal won. Maria Lopez is now a customer. [Undo] |
| No contacts yet | No contacts yet. Add the people you deal with, starting with your next call. |
| Nothing found | No deals match "harbor". |
| Saving failed | This change wasn't saved. Check that Accountable is still running, then try again. |

## Not in the MVP

Everything the intent leaves out: sign-in and several users, dark mode, phone layouts, AI, email, calendar and phone integrations, other currencies, other reports, tags and custom fields, changing the stages, and importing or exporting. Also not included: a restore command (the steps for putting a copy back go in `docs/STATUS.md`), finding duplicates, and deleting several records at once.

## Success criteria covered

| Criterion in `docs/intent.md` | Requirements |
|---|---|
| 1. Start with one command | GEN-1, DATA-1, DATA-4 |
| 2. Add, find, sort, edit, delete, reset | GEN-3, TAB-1, TAB-3, REC-1, REC-5, REC-7, DATA-2, DATA-3 |
| 3. Filter and linked records | TAB-2, REC-2 to REC-4, ACT-4 |
| 4. Pipeline | DEAL-1 to DEAL-7, PIPE-1 to PIPE-7 |
| 5. Timeline and follow-ups | DEAL-6, ACT-1 to ACT-6 |
| 6. Figures match the data | DASH-1, DASH-2 |
| 7. Look | GEN-4, GEN-5, "Design: how it looks" |
| 8. Fast entry | PERF-4, REC-6, ACT-2 |
| 9. Quick with 1,000 records | PERF-1 to PERF-3 |
| 10. Used end to end in a real browser | Done at the Test stage, using every requirement above |
