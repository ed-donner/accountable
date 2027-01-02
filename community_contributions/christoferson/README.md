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

## Week 1 Day 5

### From the course

- **Subagents:** two, described below.
- **Team app:** sign-in, a record of who added and last changed each entry, a search box across organizations, contacts and deals, and a user menu with Light, Dark and System themes.
- **Deploy:** the app runs on Render, with Supabase for sign-in and the database.

### The reviewer subagent

`reviewer.md` reviews a branch or commit against `REVIEW.md`, on Haiku. It reports findings by severity and changes nothing: [a hook](https://github.com/christoferson/collab-accountable/blob/week1-day5-end/.claude/hooks/reviewer-read-only.mjs) limits its shell to commands that read.

On Haiku, its one Important finding was wrong on two changes, while on a later one it found real gaps. I check its findings before acting on them.

### The ui-check subagent

`ui-check.md` opens the running app in the browser, on Sonnet, with the Playwright MCP server. It takes a screenshot of each page in light and dark mode and checks it against the brand skill and the spec. It signs in as a made-up teammate and never edits a record.

It found layout problems that the tests had passed, such as row buttons off the screen in tables and amounts spilling out of their tiles in a 1280 px window.

### Original features I added

Both are on a new Insights screen. Neither is part of the course.

**1. Revenue forecast by month.** When is the money in the pipeline likely to arrive?

- Expected revenue (value times probability) of open deals for each of the next six months, as a bar chart.
- Deals already past their close date are shown apart as Late, and deals further out as Later, so the parts add up to the dashboard's expected revenue.
- A table lists the deals behind each figure.

**2. Going-cold radar.** Which deals is nobody working on?

- Lists open deals with no note, call, email or stage change for 21 days or more.
- The largest expected revenue at risk comes first.
- Logging a call on a deal takes it off the list.

## Code and screenshots

Screenshots are in [the Week 1 showcase](https://github.com/christoferson/collab-accountable/tree/main/week1-day5). Since the Day 3 notes above were written, I have put the code for each day on a branch in my fork:

- [Day 3](https://github.com/christoferson/collab-accountable/tree/week1-day3-end): the MVP
- [Day 4](https://github.com/christoferson/collab-accountable/tree/week1-day4-end): the harness and dark mode
- [Day 5](https://github.com/christoferson/collab-accountable/tree/week1-day5-end): subagents, team app and deploy
- [Day 5 with my features](https://github.com/christoferson/collab-accountable/tree/week1-day5-end-w-extras): the same, plus Insights

## Week 2 Day 2: Accountable Status

A status page that checks Accountable every minute, built with Claude Code and AWS AI-DLC (the 4-stage "poc" plan). It
shows 90 days of uptime bars, a response-time chart and an incident list.

[Screenshot and code](https://github.com/christoferson/collab-accountable/tree/accountable-status)
