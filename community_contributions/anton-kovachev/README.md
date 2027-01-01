# Accountable MVP: anton-kovachev

My Week 1 Day 3 documents for the Accountable MVP, a sales CRM for one person running on their own computer. It has a dashboard, organizations, contacts, deals and a drag-and-drop pipeline board, built with Next.js, FastAPI and SQLite.

- `intent.md`: what we're building, with nine success criteria
- `spec.md`: the requirements, the technical design and the screens
- `plan.md`: the build phases, the risks and the tests that prove each requirement
- `REVIEW.md`: the review policy
- `TECH_STACK.md`: the technology choices
- `STATUS.md`: what has been done, the review findings and plans for future improvement
- `mockups/`: three design directions (Ledger, Stages, Today) and the final design, as HTML files with screenshots

The design combines parts of the three mockups: the Ledger dashboard, the Today pipeline board and an improved version of the Stages sales funnel. It is shown in `mockups/final-dashboard.png` and `mockups/final-pipeline.png`.

A review of the MVP against `REVIEW.md` raised seven findings, including a DNS rebinding gap and a failed save that could lose what had been typed. All are fixed, each with a test.

The full build is in my fork: https://github.com/anton-kovachev/accountable
