# Accountable: Week 1 Day 3

A sales CRM for one person, built with a coding agent (Claude Code) from an intent, a spec, mockups and a phased plan. This folder holds the documents that drove the build. Screenshots and the write-up are in my fork: https://github.com/christoferson/collab-accountable/tree/main/week1-day3

The code is in a private repository.

## What was built

- Five screens: a dashboard, organizations, contacts, deals and a drag-and-drop pipeline board.
- Activities (notes, calls, emails) with follow-up dates that show up on the dashboard.
- Python (FastAPI, SQLAlchemy Core, SQLite) behind a React and TypeScript front end.
- Built in nine phases from `plan.md`, stopping after each one for me to approve it.
- Tests at the end: 128 backend, 153 front end and 63 end-to-end tests in Chrome, including a screenshot comparison of every screen.

## Files here

- `intent.md`: what to build and why, written after an interview with the agent.
- `spec.md`: the detailed requirements, with an ID for each.
- `plan.md`: the nine phases, with a "done when" for each.
- `REVIEW.md`: the rules a review follows.

## Takeaways

- An interview before the intent surfaced questions I had not thought of, such as how sample data should look and what "done" means.
- Mockups first, then picking one, made the later screen work much less ambiguous.
- Stopping after each phase kept the changes small enough to check.
- An independent review, one agent per pass, found real problems the build and the tests had not: a promised database backup before migrations was missing, and a date rule failed for people in some time zones.
- A test I had called "flaky" was a real bug in the drag-and-drop code. Treat a repeating failure as a bug until shown otherwise.
- Tests that compare screenshots only work if the date is fixed, so the app has a test-only setting that freezes "today".
