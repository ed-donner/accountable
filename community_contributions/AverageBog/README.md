# Accountable MVP: AverageBog

My Week 1 Day 3 documents for the Accountable MVP, a sales CRM for one person running on their own computer: dashboard, organizations, contacts, deals and a drag-and-drop pipeline, on React + Vite and FastAPI + SQLite.

- `intent.md`: the problem, the outcome and the success criteria (SC1 to SC11)
- `spec.md`: the decisions (D1 to D6), the requirements (R1 to R10) and the design
- `plan.md`: seven build phases, the risks, and the tests that prove each requirement
- `REVIEW.md`: the review policy

The design joins the dashboard from one mockup with the board from another. The mockups are in [docs/mockups](https://github.com/AverageBog/accountable/tree/main/docs/mockups).

Reviewing the build against `REVIEW.md` five times was worth it, because each round found something the tests had missed. In the last one, the keyboard couldn't move a card to another column at some window widths, 1280 pixels among them, and the test had only run at 1440. Every finding, and what was done about it, is in [docs/STATUS.md](https://github.com/AverageBog/accountable/blob/main/docs/STATUS.md).

The full build is in my fork: https://github.com/AverageBog/accountable
