# Week 1 Day 3: the Accountable MVP

The documents I wrote while building the Accountable MVP, a sales CRM for one person that runs on their own computer.

- `intent.md`: what to build and why
- `spec.md`: the requirements (R1 to R41) and the design, using the "Color" mockup
- `plan.md`: the files, seven phases of work, the risks, and how each requirement is tested
- `REVIEW.md`: the policy each change is reviewed against

The build has a React and TypeScript frontend on a FastAPI and SQLite backend: a dashboard, a drag-and-drop pipeline, tables, record pages and timelines. It has 90 frontend, 120 backend and 35 end-to-end tests.

Reviewing it several times against `REVIEW.md` found problems that passing tests had missed. For example, choosing a contact with the keyboard could save a deal under the wrong organization, and a half-typed date was saved as no date.

Code: [BennyGelbendorf/accountable](https://github.com/BennyGelbendorf/accountable)
