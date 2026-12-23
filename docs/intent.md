# Intent: the Accountable MVP

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Proposed outcome

Accountable starts as a sales CRM and will grow into a full Business OS, including ERP. This first version, the MVP, is a complete sales CRM for one person, running on their own computer. It gives internal sales staff and managers a clear view of each customer's deals, their stages and value, what happened last, and what needs doing next. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard** is the landing page. Group the count and total value of Won deals by the month of their actual close date. Show the open pipeline and its expected revenue (the sum of each open deal's value times its probability of close), a sales funnel showing total deal value by current open stage, recent activity, and upcoming and overdue follow-ups. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each visualization shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline** shows deals as cards on a board with one column per stage. Drag a card to another column to change the deal's stage or within a column to change its place. A card can be dropped anywhere in a column and stays where it was dropped. A new deal can be added straight into a column at that stage. The board shows the total value and expected revenue of all open deals. Each column shows its deals' total value, and each open column also shows its expected revenue. The figures update as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Before a permitted deletion, confirm the action and explain its effect on linked records.

- An organization can be deleted once all its contacts and deals have been reassigned or removed. When linked records block deletion, explain how to resolve it.
- Deleting a contact clears its main-contact link on any deals, keeps those deals and their timelines, and removes the contact's activities and their follow-ups.
- Deleting a deal removes its timeline and related follow-ups. Its organization and contacts are kept.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. All incomplete follow-ups appear on the dashboard and can be marked done there. A date before today is overdue. Today and future dates are upcoming. Use the local calendar date. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, a required organization, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, a required organization, an optional main contact from that organization, stage, value in US dollars, probability of close, and close date. The main contact and deal must still belong to the same organization after edits. Open deals can have an expected close date. Closed deals show their actual close date.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Deal stages and close dates

The default close probabilities are New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, and Lost 0%. A new deal starts with its stage's default and takes the destination stage's default whenever the stage changes. An open deal can have a manually set probability from 0% to 100%, which is kept until its stage changes.

When a deal is created closed or moves from an open stage to Won or Lost, its actual close date defaults to today. The salesperson can edit that date to record a past sale or correct it. Switching between Won and Lost keeps the existing actual close date. Moving a closed deal to an open stage clears the actual close date and restores any previously entered expected close date.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows the [Accountable brand guidelines](../.claude/skills/brand/SKILL.md), which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- The intended users are internal sales staff and sales managers at a small business. Their daily workflow is to open a customer organization, see its contacts and deals, check where each deal stands, review recent interactions, and identify the next follow-up. The workflow applies across industries and sales processes and should be usable by someone without a technical background.
- The MVP is used by one person on their own computer. Shared access for a sales team and its manager comes later.
- No other systems are involved yet.

## Constraints

- Use the technology in [the tech stack](TECH_STACK.md).
- First-time setup documents Node.js 24 or later with npm, uv, Python 3.12, and desktop Google Chrome for the browser walkthrough. Internet access is allowed during setup to install prerequisites and dependencies. Once set up, `npm run dev` starts the app on macOS, Linux and Windows, and the app can start and be used offline.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- The documented `npm run seed` command resets local data to the sample data.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. After following the initial setup, someone without a technical background can start Accountable with `npm run dev` while offline, open it in Chrome, and land on the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables. Changes survive a refresh and restart. Deletion follows the recorded rules for links and activities and explains its effects before confirmation. The reset command brings back the sample data.
3. Contacts can be filtered by status, and organization, contact and deal pages show their linked records. From a customer organization, the user can see its contacts and deals, open a deal to see its stage and timeline, and identify the next follow-up.
4. Dragging a deal to another column applies the stage, probability and close-date rules, and the deals list reflects the change. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board and column totals and the open-stage expected revenues update as soon as a card moves. A deal added in a column starts at that stage, and open deals past their expected close date stand out in the table and on their pipeline cards.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first. A stage change appears in the deal's timeline and the dashboard's recent activity. Activities can be edited and deleted. Follow-ups appear on the dashboard as upcoming or overdue based on the local date. Marking a follow-up done on the dashboard removes it from the active task list and keeps the activity in its timeline.
6. The dashboard reconciles to the deals and their stages. For example, a $10,000 deal at Proposal adds $10,000 to that stage's funnel value and $5,000 to expected revenue at the default probability. Moving it to Won removes those open-pipeline contributions and adds one deal and $10,000 to the month of its actual close date.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. `npm test` passes, and someone completes a walkthrough in desktop Google Chrome. They use every section, exercise the actions above, inspect every screen, and verify that the browser console has no errors. The walkthrough includes finding a customer, reviewing their open deals, moving one through the pipeline to Won, logging an activity, and completing its follow-up.

## Later scope

- Sign-in, several people sharing the same data, and a record of who did what are for a later intent.
- Making Accountable available to people beyond the computer it runs on is for later too.
