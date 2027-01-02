# Accountable MVP

My Week 1 Day 3 documents for the Accountable MVP: a sales CRM for one person, with a dashboard, organizations, contacts, deals and a drag-and-drop pipeline, running locally on FastAPI, SQLite and React.

- `intent.md`: what the MVP is for
- `spec.md`: requirements, stage and delete rules, data model, API and look, with seven concerns settled up front
- `plan.md`: the files, eight phases of work, risks and the tests that prove it
- `REVIEW.md`: the review policy each change is checked against

The build is in my fork: https://github.com/waynekuo-dev/accountable

What I learned: reviewing against `REVIEW.md` more than once was worth it. The first pass found two security problems the tests missed: DNS rebinding on the API, and a cross-site request that could mark follow-ups done. Later passes found small rule gaps, such as the order of the Won and Lost columns.
