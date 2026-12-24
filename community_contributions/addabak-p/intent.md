# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are coming up or overdue. A search box at the top finds deals, organizations and contacts. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts, its deals and a timeline that keeps the activities of its deleted contacts.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal is added from the one Add deal button at the top of the board, choosing its stage. A search box above the board filters the cards. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves. If the board is slow with many deals, the Won and Lost columns may show only their newest 200 cards, with a "Show all" link.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted. Adding a contact whose email, or an organization whose name, already exists shows a warning, but can still be saved.

Nothing is ever permanently deleted in the MVP. Deleting a record soft-deletes it: it is kept in the database but disappears from every table, search, board, timeline and dashboard figure, a deleted won deal included. There's no screen for restoring deleted records; purging them comes later. Deleting follows these rules:

- **Organization**: its contacts and deals stay, with no organization. Any deal left with no organization and no main contact is soft-deleted too, with its activities. The dialog lists those deals first.
- **Contact with an organization**: the contact is soft-deleted, and its activities are kept and show on the organization's timeline, marked with the contact's name.
- **Contact without an organization**: the contact and its activities are soft-deleted.
- Either way, the contact's deals stay, with no main contact. Any deal left with no organization and no main contact is soft-deleted too, with its activities. The dialog lists those deals first.
- **Deal**: the dialog warns if the deal has activities, and warns again if the deal is still open. If the user goes ahead, the deal and its activities are soft-deleted.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. An activity logged on a deal also shows on the timeline of the deal's main contact. An activity logged on a contact shows only on that contact. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

The pipeline board has all six stages as columns, Won and Lost included, so dragging a card to Won or Lost closes the deal. A deal moved to Won or Lost gets today as its close date, which can still be edited afterwards.

Every deal keeps a stage history, an audit trail that records each change of stage with its from stage, to stage and date of change. The history is never edited or deleted by hand. Moving a Won or Lost deal back to an open stage, by dragging or from the keyboard, first tells the user that the deal will be reopened and its close date cleared, and asks them to confirm. It also lets them give a new expected close date, which is optional. If they confirm, the move is recorded in the history and the close date is cleared, then set to the new expected close date if they gave one; if they don't confirm, nothing changes.

The dashboard's monthly charts cover the last 12 months. An upcoming follow-up is one due in the next 7 days and not done yet. An overdue follow-up is past its date and not done.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals. Only the name is required.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to (optional), and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads. The name is required.
- **Deal**: a potential sale. Name (required), the organization and the main contact it is with (at least one of the two is required), its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in US dollars, its probability of close, and its expected or actual close date. Each stage has a usual probability of close: New 5%, Qualified 10%, Proposal 20%, Negotiation 40%, Won 100%, Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description (required) and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- The project owner signs off the MVP, with no fixed deadline.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- It handles up to about 5,000 contacts and 2,000 deals, and search, sort and the board still feel instant.
- It works in the current desktop version of Chrome. Edge, Firefox and Safari can be added later.
- Accessibility basics: everything works from the keyboard, including a way to change a deal's stage without dragging. Text has readable contrast and form fields have labels.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; restoring or purging deleted records.

## Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Required fields are enforced, and a duplicate contact email or organization name shows a warning. Deleting asks first, follows the deletion rules above, and only soft-deletes: deleted records disappear from every screen and figure but are still in the database. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline (or changing its stage from the keyboard) changes its stage and its probability of close, and the deals list shows both. Moving it to Won or Lost sets its close date to today. Moving a Won or Lost deal back to an open stage asks first, then clears its close date. Every change of stage is recorded in the deal's stage history with its from stage, to stage and date. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added from the board starts at the stage chosen, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. The dashboard's figures match the data, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. With about 5,000 contacts and 2,000 deals loaded, search, sort and the board still respond instantly.
9. Before it's called done, it has been used end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough. The agent does this check first and fixes what it finds. Then the project owner does the same check and signs off the MVP.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
- Purging soft-deleted records, and any way to view or restore them, is for a later intent.