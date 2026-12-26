# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are coming up or overdue. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call. Month-by-month charts cover a rolling 12 months, ending with the current month, with no date picker.
- **Organizations**: the companies we do business with. Open one to see its contacts, its deals and a combined timeline of every activity and stage change on them.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board. There's a column for each open stage (New, Qualified, Proposal and Negotiation), then a Closed column split into a Won section and a Lost section, showing deals closed in the last 90 days. Drag a card to another column or section to change the deal's stage, or within one to change its place; a card can be dropped anywhere in a column or section, and it stays where it was dropped. A new deal can be added straight into an open column, at that stage. The board shows the total value and expected revenue of the deals still open, each open column shows its own, the Closed column shows the value won and lost, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted. Deleting never removes other records: deleting an organization leaves its contacts and deals in place with no organization, and deleting a contact leaves the deals it was the main contact on with no main contact. The confirmation says how many records will be left unlinked. Deleting a contact or deal removes its link from its activities. An activity left linked to nothing is deleted, and the confirmation says how many will go.

A header search box, on every screen, finds organizations, contacts and deals by name and opens the one picked.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. An activity can be linked to a contact, a deal or both. Logging one on a deal fills in the deal's main contact, and logging one on a contact lets you pick one of their deals. The activity shows on the timeline of every record it's linked to. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

When a deal moves to Won or Lost, by drag or by editing, its close date becomes today: the actual close date, which can still be edited. Moving to Lost asks why it was lost: a short free-text reason, which can be left blank, shown on the deal's page and in its stage-change entry. Reopening a won or lost deal leaves its close date as it is.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to (optional, since a contact can be left without one when its organization is deleted), and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with (both optional, since either can be deleted later), its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in US dollars, its probability of close, its expected or actual close date, and a lost reason if it was lost. Each stage has a usual probability of close: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact, deal or both it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Required fields

A record can't be saved without these, and the form says what's missing:

- Organization: name.
- Contact: name, email and organization.
- Deal: name, organization, main contact, stage, value and close date.
- Activity: type, description, date, and at least one contact or deal.

Emails, websites and phone numbers are checked for format. A delete can leave a contact or deal without the organization or main contact it requires (see deleting, above). It still works and shows the gap plainly, for example "No organization", and the next time it's edited the gap must be filled before it can be saved.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts. The salesperson sells B2B software and services: deals typically range from about $5,000 to $200,000, sales cycles run from a few weeks to a few months, and a company usually has a handful of contacts. The sample data reflects that, and includes: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), activities with some follow-ups due soon and some overdue, and a lost reason on the lost deals. Every sample date is set relative to the day the data is created or reset, so the demo always looks current: last month's wins are always last month's, and overdue follow-ups are always overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson at a B2B software and services business, using Accountable on their own computer every day. The rest of the sales team joins later.
- The MVP will also be shown to teammates and stakeholders, so it needs to be demo-ready.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Scale: comfortable with up to a few hundred records per table. Tables load all rows, with no pagination.
- Not in the MVP: keyboard shortcuts; sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to. An organization's page shows a combined timeline. The header search finds any organization, contact or deal by name. A record can't be saved with a required field missing.
4. Dragging a deal to another column or section on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column or section, including higher or lower in its own, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in an open column starts at that stage, and late deals stand out. A deal moved to Won or Lost gets today as its close date, and moving to Lost asks for a reason.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and in the timeline of every other record it's linked to, and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. The dashboard's figures match the data, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Demo-ready: the salesperson could show Accountable to teammates or stakeholders, on the sample data, without apologising for anything, and it would be impressive enough to justify building the next phase. After a week or two of real use, it should feel good enough to replace the spreadsheets and inboxes for tracking customers and deals.
9. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
