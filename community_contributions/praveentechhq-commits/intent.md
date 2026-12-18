# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page: how sales are going at a glance. Deals won and revenue won month by month over the last 12 months (this month and the 11 before it), the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, recent activity, and the follow-ups that are overdue, due today or due in the next 7 days, overdue first. Later follow-ups show on their contact's or deal's timeline, not on the dashboard. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them. That includes what was logged on the deals where they're the main contact, each entry labelled with the deal's name.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage, all six of them. Won and Lost hold every deal that has ever closed. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. A Won or Lost deal can be dragged back to an open stage like any other move. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. Tables show 25 rows a page. That's how we add a new deal, a new lead or a new customer. Deleting always asks first:

- An organization can't be deleted while it still has contacts or deals, and a contact can't be deleted while it's the main contact of a deal. Instead the dialog says why and lists the linked records, so they can be moved or deleted first. That way every record keeps the links it's required to have.
- Deleting a contact or a deal also deletes its own activities, and the dialog says how many.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself. When a deal is won, its main contact becomes a customer if they weren't one already, and that change appears in their timeline too. These automatic entries are a reliable history: they can't be edited or deleted, and they go only when their deal or contact is deleted. A contact's status never moves down by itself, even if a won deal is reopened.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes; only the name is required. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). Name and organization are required. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in US dollars, its probability of close, and its expected or actual close date. Name, organization and main contact are required. Each stage has a usual probability of close: New 5%, Qualified 20%, Proposal 40%, Negotiation 70%, Won 100% and Lost 0%. A deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes. Moving a deal to Won or Lost sets its close date to today, which can be edited afterwards; that date places it in the dashboard's monthly figures. Moving it back to an open stage makes that date its expected close date again.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts. It's the book of a small B2B software company selling subscriptions and implementation work to other businesses, with deals from about $5,000 to $150,000. Its dates are worked out from the day the data is created, at first start or by the reset command, so it always looks current: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

Dates and money are shown US style: dates like Dec 17, 2026, and money like $12,500, or $12.5k where space is tight, such as on cards and charts.

Everything can be done with the keyboard, including moving a deal on the pipeline. Form fields have labels, focus is always visible, and text meets WCAG AA contrast, so bright brand colors are darkened when used for text.

## Affected users and systems

- One salesperson, using Accountable on their own computer every day. They aren't technical: they follow written steps to set it up once, then start it with one command. The rest of the sales team joins later.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally on Mac, Linux and Windows, and needs no internet connection to use. `docs/STATUS.md` lists the prerequisites (Node.js, uv and Google Chrome) and one first-time setup command. After that, one documented command starts everything and opens the dashboard in the browser.
- It works in current Google Chrome and Microsoft Edge. Firefox and Safari should work too, but they aren't checked.
- It stays quick with up to about 1,000 organizations, contacts and deals and 10,000 activities.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. Someone non-technical can follow the one-time setup in `docs/STATUS.md`, then start Accountable with the one documented command and land on the dashboard in their browser, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. A record can't be saved without its required fields and links. Deleting asks first. Deleting an organization, or a contact who is a deal's main contact, is refused with the linked records listed. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out. Moving a deal to Won or Lost sets its close date to today, and moving it to Won makes its main contact a customer. A closed deal can be dragged back to an open stage.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. A contact's timeline also shows what was logged on their deals. Stage-change entries can't be edited or deleted. Follow-ups that are overdue or due in the next 7 days show on the dashboard until they're marked done.
6. The dashboard's figures match the data, and they reflect a deal marked won or a new follow-up.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline. Everything, including moving a pipeline card, can be done with the keyboard, and text meets WCAG AA contrast.
8. Before it's called done, the coding agent has used it end to end in Google Chrome, the way a salesperson would: every section and every action above, a screenshot of each screen, and no errors in the browser's console. Then the product owner does a final check by eye and signs it off. Passing tests is necessary, but it isn't enough.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
