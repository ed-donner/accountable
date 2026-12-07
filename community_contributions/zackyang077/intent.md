# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page, helps the salesperson decide who to follow up with first. Overdue follow-ups and those due today take priority. The dashboard also shows later follow-ups, deals won and revenue won by actual close month, the open pipeline and its expected revenue (each deal's value times its probability of close), a sales funnel showing how much value reaches each stage, and recent activity. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their timeline and, when known, their organization.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card. A won deal stays closed. If negotiations start again, the salesperson creates a new deal.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to any position in another column to change its stage. Once a deal is won, its card stays in the Won column. Cards can be reordered within any column and stay where they were dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Deleting asks first, and says what will happen to the records linked to the one being deleted.

An organization can be deleted only when it has no linked contacts or deals. If any remain, a delete attempt lists those records so the salesperson can reassign them or remove the links first.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, organization (when known), and a status (lead, qualified or customer). A salesperson can save a new lead with just a name and phone number and link the organization later. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, organization, main contact (when known), stage (New, Qualified, Proposal, Negotiation, Won or Lost), value in US dollars, probability of close, and expected close date. When the deal closes, keep the expected date alongside the actual close date so the salesperson can see how early or late it closed. Each stage has a usual probability of close. A deal takes its new stage's probability when it moves, and a probability set by hand is kept until the stage changes.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with follow-ups overdue, due today and due in the coming days.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- Initial setup may use the internet to download dependencies. After setup, one documented command starts Accountable locally on Mac, Linux and Windows. All five sections work offline, including dashboard charts and saving changes.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. After setup, someone non-technical can disconnect from the internet, start Accountable with the one documented command and open it in a browser. They land on the dashboard, the charts render, and all five sections show sample data.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables. Changes saved offline survive a browser refresh and an app restart. Deleting asks first. Trying to delete an organization with even one linked contact or deal lists the linked records and blocks deletion. Once the last link is cleared, the salesperson can confirm deletion. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to. A salesperson can save a lead with only a name and phone number, then add its organization later. They can also create a deal for a known organization, then add its main contact later.
4. Dragging a deal to a new stage updates its stage and probability of close in the deals list. Won is final on both the board and the deal edit form. A card dropped anywhere in an allowed column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. On opening the dashboard, the salesperson can identify who needs a follow-up today and who is overdue. Later follow-ups are also visible. Marking a follow-up done removes it from the dashboard's task list.
6. The dashboard's figures match the data and reflect a newly won deal or a new follow-up. If a USD 10,000 deal expected to close in November is won in December, it adds one win and USD 10,000 to December. The deal still shows both dates. If negotiations resume in January, the salesperson opens a new deal and the December sale still counts once for USD 10,000.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before it's called done, someone has used it end to end in a real browser, the way a salesperson would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Open questions

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
