Plan: the interview is done, and its answers are in `docs/intent.md`.

Design: `docs/spec.md` is agreed, concerns included. Mockup C, "Command center", is chosen and recorded in the spec; A and B stay in `docs/mockups/` for reference.

Build: `docs/plan.md` is built, all seven phases, with every test in its Proof section passing.

## Install and run

You need Node.js 24 or later, [uv](https://docs.astral.sh/uv/) and Google Chrome.

```sh
npm install
uv sync
npm run dev
```

Then open http://localhost:5173. The first start creates `data/accountable.db` with the sample data.

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the backend (port 8000) and the frontend (port 5173) together |
| `npm test` | Runs the backend tests (pytest), the frontend unit tests (Vitest) and the end-to-end tests (Playwright, in your installed Chrome). The end-to-end tests start their own servers on ports 8001 and 5174 with their own database, `data/e2e.db`, so they never touch your data |
| `npm run seed` | Resets the data to the sample data |

No Playwright browser download is needed: the tests use the installed Chrome.

## What's done

- **Backend** (`backend/`): FastAPI with SQLAlchemy Core on SQLite. Every rule about stages, probabilities, close dates, customer status, deletes, timelines and dashboard figures is in the backend and covered by pytest (85 tests).
- **Frontend** (`frontend/`): React with Vite, TanStack Query and Table, Recharts, dnd-kit, Radix, cmdk and sonner. The dashboard, organizations, contacts, deals and pipeline screens follow mockup C. 39 Vitest tests.
- **End to end** (`e2e/`): 32 Playwright tests, one or more for each success criterion a browser can check. Each fails on any browser console error.

## Notes for whoever picks this up

- Stages, statuses and activity types are stored and sent as lowercase keys (`proposal`, `lead`, `call`); the frontend maps them to labels.
- Validation errors from the API come back as 400 with a readable `detail`, not FastAPI's default 422.
- `GET /api/contacts` returns `{items, counts}`, so the status filter can show every status's count while the list is filtered.
- Vite 8 refuses a second dev server for the same project, so the end-to-end frontend runs with `--bypass-lock`. It has its own port and backend, so it doesn't clash with `npm run dev`.
- Radix dialogs only return focus to a `Dialog.Trigger`, and ours open from state, so `useReturnFocus` focuses the opener (or the row's Actions button, for a menu item) on close.
- In the lists, each name is a link, so the keyboard can open a record. The rest of the row still opens it on click.
- The dragged card's tilt is on an inner element. dnd-kit measures the overlay's outer element, and a tilted box broke moving cards between columns with the arrow keys.

## Compared with mockup C

On Dec 10, 2026, the dashboard and pipeline were screenshotted with Playwright beside `docs/mockups/c-command.html` and brought into line:
- normal line height, as the mockup uses;
- short money as `$55K` and `$1.74M`;
- the won/lost axis stops at the busiest month;
- the current month's revenue is labelled on the chart;
- a 38 px page header, and a bold late chip.

Kept as the spec says, where it differs from the mockup: 10 recent activities, every closed deal on the board, no dashboard search or "Log activity", and Lucide's `SquareKanban` for the pipeline icon.

## Walkthrough (success criterion 8)

On Dec 10, 2026, Claude went through every section and action in Chrome on a separate copy of the sample data, with the console watched: dashboard charts, follow-ups and links; mouse and keyboard moves on the board; adding, editing, searching, sorting, filtering and deleting organizations, contacts, deals and activities; every delete message; and a restart, after which every change was still there. There were no console errors or warnings.

It found and fixed two keyboard gaps: list rows couldn't be opened from the keyboard, and closing a dialog lost focus. `e2e/keyboard.spec.ts` covers both.

Known small quirk: an activity logged in the same minute as a stage change can appear just below it, because the form's time has no seconds.

A person should still try it once in their own Chrome before the MVP is called done.
