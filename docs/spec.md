# Spec: Accountable

What Accountable is and does, as it stands today. The detail is split by area in `docs/specs/`; this page is the summary and the index. Each change, in `docs/changes/<branch name>/`, updates the spec to describe the product as it will be once the change is merged. The stack is in `docs/TECH_STACK.md`, the look in the brand skill (`.claude/skills/brand/SKILL.md`).

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It feels sharp, modern and professional, and is a pleasure to use.

It has five sections: the dashboard, organizations, contacts, deals and the pipeline. From any contact or deal you can log activities and follow-ups, and every change of stage is recorded by itself.

## Users and scope

One salesperson, on their own laptop or desktop, in a browser, every day. The rest of the sales team joins later. No other systems are involved. Light mode by default, with a dark mode to switch to, and a desktop layout of 1280 pixels wide or more.

Not in the product yet: sign-in, user accounts or several users; a layout for phones; following the device's own light or dark setting; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making it available beyond the computer it runs on.

## Index

- [`docs/specs/records.md`](specs/records.md): Rules shared by all records, and what happens when one is deleted.
- [`docs/specs/organizations.md`](specs/organizations.md): The organization record and its screens.
- [`docs/specs/contacts.md`](specs/contacts.md): The contact record and its screens.
- [`docs/specs/deals.md`](specs/deals.md): The deal record, its stage rules and its screens.
- [`docs/specs/activities.md`](specs/activities.md): Activities, stage changes and the timelines that list them.
- [`docs/specs/pipeline.md`](specs/pipeline.md): The drag-and-drop board.
- [`docs/specs/dashboard.md`](specs/dashboard.md): The landing page: figures, charts and lists.
- [`docs/specs/ui.md`](specs/ui.md): Layout of the screens, and the tables and forms every section shares.
- [`docs/specs/look-and-feel.md`](specs/look-and-feel.md): Type, color, dark mode, contrast, mockup, layout and tone.
- [`docs/specs/running.md`](specs/running.md): How it runs, its commands and its sample data.
- [`docs/specs/architecture.md`](specs/architecture.md): Backend, API and frontend.
- [`docs/specs/testing.md`](specs/testing.md): What each kind of test covers.
