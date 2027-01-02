# Week 1 Day 3: the Accountable MVP

The documents I wrote while building the Accountable MVP, a sales CRM for one person, with Claude Code.

- `intent.md`: what to build and why
- `spec.md`: requirements and design
- `plan.md`: seven phases of work, the risks, and the tests that prove each part
- `REVIEW.md`: the policy each change is reviewed against

The build has a dashboard, a drag-and-drop pipeline, tables, record pages and timelines, on React, FastAPI and SQLite. At the end of phase 7 it had 377 backend, 238 frontend and 86 browser tests.

The review against `REVIEW.md` found nothing Important and five nits. Four are fixed, and the fifth is fixed except for one rare case, noted in `docs/STATUS.md` in my fork.

Code: [skruglewicz/accountable](https://github.com/skruglewicz/accountable)
