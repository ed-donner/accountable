# Accountable: my Week 1 Day 3 build

A sales CRM for one person, running on their own computer. It has a dashboard, organizations, contacts, deals, and a drag-and-drop pipeline. The frontend is React and TypeScript, the backend is FastAPI, and the data is kept in SQLite.

My build is at https://github.com/aitchvan/accountable2.

- [intent.md](intent.md): what it's for, and how to tell when it's done
- [spec.md](spec.md): what it does and how it's designed
- [plan.md](plan.md): the build in eight phases, with the risks and tests
- [REVIEW.md](REVIEW.md): the policy that changes are reviewed against

Reviewing the build against `REVIEW.md` found bugs that the tests had missed, such as a typed close date being replaced when the deal's stage changed. The important ones were fixed, with new tests, and a few small points are still open.
