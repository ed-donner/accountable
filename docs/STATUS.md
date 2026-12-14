Plan: the interview is done, and its answers are in `docs/changes/mvp/intent.md`.

Design: `docs/spec.md` is agreed, concerns included. Mockup C, "Command center", is chosen and recorded in the spec; A and B stay in `docs/mockups/` for reference.

Build: `docs/changes/mvp/plan.md` is built, all seven phases, with every test in its Proof section passing.

Dark mode: `docs/changes/dark-mode/plan.md` is built, all four phases, with every test in its Proof section passing. Screenshots of the dashboard and pipeline in both modes are in `docs/changes/dark-mode/`.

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
| `npm run check` | Every check: Prettier, ESLint, ruff format and check, complexity at most 15, tsc, ty, gitleaks, then `npm test` with at least 80% unit test line coverage. Needs [gitleaks](https://github.com/gitleaks/gitleaks) installed |
| `npm run check:quick` | The same, without the end-to-end tests |
| `npm run format` | Fixes the formatting |

No Playwright browser download is needed: the tests use the installed Chrome.

## What's done

- **Backend** (`backend/`): FastAPI with SQLAlchemy Core on SQLite. Every rule about stages, probabilities, close dates, customer status, deletes, timelines and dashboard figures is in the backend and covered by pytest (87 tests, 98% line coverage).
- **Frontend** (`frontend/`): React with Vite, TanStack Query and Table, Recharts, dnd-kit, Radix, cmdk and sonner. The dashboard, organizations, contacts, deals and pipeline screens follow mockup C. 223 Vitest tests, with 99% line coverage.
- **Dark mode**: a sun/moon toggle at the bottom of the rail, kept in `localStorage` (`accountable-theme`). Light is the default.
- **End to end** (`e2e/`): 43 Playwright tests, one or more for each success criterion a browser can check. Each fails on any browser console error.
- **Subagents** (`.claude/agents/`), both on Sonnet and neither changes code: `reviewer` reviews the branch with `docs/REVIEW.md` and reports findings by severity. `ui-check` screenshots each page with the Playwright MCP into `.playwright-mcp/` and reports anything off-brand or broken.

## Notes for whoever picks this up

- ESLint runs from the repo root with TypeScript 6 (a root dev dependency), because typescript-eslint can't use TypeScript 7 yet. The frontend's own `tsc` is TypeScript 7, in `frontend/node_modules`. ESLint is on 9 because eslint-plugin-jsx-a11y doesn't support 10 yet.
- Hooks: lefthook's pre-commit formats the staged files, then runs `npm run lint`, `npm run typecheck` and gitleaks on the staged changes (`lefthook.yml`, installed by `npm install` through `prepare`). For Claude Code, `.claude/hooks/check-on-stop.mjs` runs `npm run check:quick` when a turn ends and sends a failure back once (it lets Claude stop when `stop_hook_active` is set), and `.claude/hooks/protect-env.mjs` blocks edits to `.env` and `.env.*` (not `.env.example`) by the file tools and by Bash commands that write.
- CI (`.github/workflows/ci.yml`): one job, `check`, on every push to any branch. It installs gitleaks and scans every branch's history first, so a leaked secret fails at once, then installs Node and uv and runs `npm run check`, with the Google Chrome already on GitHub's Ubuntu runner. A failed run uploads the Playwright HTML report (`playwright-report/`) as an artifact. It uses no secrets.
- gitleaks scans every branch's history and the working tree, including git-ignored files, so `.gitleaks.toml` allows `.env`.
- Frontend tests can use `src/test/render.tsx`: `mockApi` answers `fetch` by method and path, and `renderAt` renders with React Query and a router.
- Stages, statuses and activity types are stored and sent as lowercase keys (`proposal`, `lead`, `call`); the frontend maps them to labels.
- Validation errors from the API come back as 400 with a readable `detail`, not FastAPI's default 422.
- `GET /api/contacts` returns `{items, counts}`, so the status filter can show every status's count while the list is filtered.
- Vite 8 refuses a second dev server for the same project, so the end-to-end frontend runs with `--bypass-lock`. It has its own port and backend, so it doesn't clash with `npm run dev`.
- Radix dialogs only return focus to a `Dialog.Trigger`, and ours open from state, so `useReturnFocus` focuses the opener (or the row's Actions button, for a menu item) on close.
- In the lists, each name is a link, so the keyboard can open a record. The rest of the row still opens it on click.
- Forms don't use `autoFocus` (jsx-a11y). Radix focuses the first focusable field on open; `FormDialog`'s `initialFocus` picks another one, as the activity form does for Description (its first focusable element is the type buttons).
- Route functions validate the repo layer's dicts into their response model (`Model.model_validate(...)`), so their return types are true for ty. The JSON is unchanged.
- The dragged card's tilt is on an inner element. dnd-kit measures the overlay's outer element, and a tilted box broke moving cards between columns with the arrow keys.
- Every color is a token in `frontend/src/styles/tokens.css`: light values in `:root`, dark ones in `:root[data-theme='dark']`. `src/styles/tokens.test.ts` fails on any hex, `rgb(` or `hsl(` color elsewhere in `src/`, and `src/styles/contrast.test.ts` checks every dark text and background pair against WCAG AA. SVG charts take `var(--…)` in their `fill` and `stroke`.
- `index.html` sets `data-theme` in an inline script and links `tokens.css` and `global.css`, so a page opens in its mode with no flash, even in Vite's dev server. The script and `src/lib/theme.ts` both know the storage key; `e2e/theme.spec.ts` covers both.
- `--midnight` is the band and rail color, and text on Sea Green, Marigold, Coral and Sea Mist. Text on panels uses `--ink`.
- In dark mode, lifted surfaces (menus, pickers, dialogs, the dragged card) get a faint Sea Mist ring from `--shadow-lift`, since black on black panels otherwise vanishes. Panels keep no outline and no shadow.
- Vitest turns CSS imports into empty strings, even with `?raw`, so `src/test/tokens.ts` reads the files from disk.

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

## Success criteria and how they're checked

Each success criterion in `docs/changes/mvp/intent.md`, and what shows it's met. Every end-to-end test also fails on any browser console error.

| Criterion | Automated tests | Checked by hand |
| --- | --- | --- |
| 1. Start with one command, land on the dashboard with sample data | `e2e/dashboard.spec.ts`, `backend/tests/test_seed.py` | Install and run steps above, on a fresh clone |
| 2. Add, search, sort, edit and delete; kept after refresh and restart; reset brings back the sample data | `e2e/organizations.spec.ts`, `e2e/contacts.spec.ts`, `e2e/deals.spec.ts`, `backend/tests/test_persistence.py`, `backend/tests/test_seed.py` | Restart `npm run dev` and see changes kept; `npm run seed` |
| 3. Status filter; each record's page shows its linked records | `e2e/contacts.spec.ts`, `e2e/organizations.spec.ts`, `e2e/deals.spec.ts` | |
| 4. Pipeline drag changes stage and probability; order kept; totals update at once; add in a column; late deals stand out | `e2e/pipeline.spec.ts`, `frontend/src/pipeline/boardMath.test.ts`, `backend/tests/test_deals.py` | |
| 5. Activities, follow-ups and stage changes in timelines; follow-ups on the dashboard until done | `e2e/activities.spec.ts`, `backend/tests/test_timeline.py`, `backend/tests/test_activities.py` | |
| 6. Dashboard figures match the data and reflect a win or a new follow-up | `backend/tests/test_dashboard.py`, `e2e/win.spec.ts`, `e2e/activities.spec.ts` | |
| 7. Sharp, modern, on brand; dashboard with a line chart, a bar chart and a pipeline visual | `e2e/dashboard.spec.ts` (the charts are there) | Screenshots compared with mockup C; a person's judgement |
| 8. Used end to end in a real browser, with no console errors | None, on purpose | A person's walkthrough, recorded below |

## Sign-off

To be filled in by the person accountable for the MVP. The MVP is done when every line below has a date and a name.

**Tests pass before merging**
- Commit tested: _
- `npm test` result (pytest, Vitest, Playwright): _
- Date and name: _

**Criterion 8: my own walkthrough in Chrome, with the console open**
- Sections and actions covered: _
- Console errors seen: _
- What I found: _
- Date and name: _

**Criterion 7: does it look right?**
- My judgement, and whether the colour scheme note blocks "done" or waits for later: _
- Date and name: _

**Review findings**
- I've read the findings below and agree with how they were ranked and fixed: _
- Date and name: _

## Review findings (Dec 10, 2026)

A review of the `mvp` branch against `docs/REVIEW.md` found no Important findings. It found these smaller ones, and all of them are now fixed:

1. **Done without a follow-up:** `PUT /api/activities/{id}` with `{"done": true}` saved `done` on an activity with no follow-up date. The spec allows done only on activities with a follow-up.
2. **Huge deal value:** a value such as `10**20` overflowed SQLite and gave a 500, so the form showed "Something went wrong" instead of a message about the value.
3. **Pipeline moves racing:** the optimistic move didn't cancel refetches already under way, so dropping a second card while the first drop's refetch was in flight could briefly put the second card back. A failed move restored a snapshot that could also undo a later, saved move.
4. **Website in the Organizations table** was plain text. The spec says it's shown as a link.
5. **`docs/changes/mvp/plan.md`** listed `httpx`, but Starlette's test client now needs `httpx2`.
6. **Nit:** `.mcp.json` ran `@playwright/mcp@latest`, which changes under us.
7. **Nit:** the local `main` branch was 25 commits behind `origin/main`.

How each was fixed, with a test that failed first:

1. Saving an activity with no follow-up date always clears done (`test_done_needs_a_follow_up`).
2. A deal's value is at most $1 trillion, in the API (400) and in the form, which says so under the field (`test_create_with_a_huge_value_is_refused`, and an end-to-end test).
3. A drop cancels any board refresh still under way before it moves the card. A failed move puts the board back, then refetches, so a later saved move comes back. Two end-to-end tests slow down or fail requests to cover both. Without the fix, both fail every time.
4. The Organizations table links each website, through `websiteUrl` in `lib/format.ts`, which the detail page now shares.
5. `docs/changes/mvp/plan.md` names `httpx2`.
6. `.mcp.json` uses `@playwright/mcp@0.0.86`.
7. Local `main` is fast-forwarded to `origin/main`.

Note for end-to-end tests that drag twice: wait for the drop to land (`.card.floating` gone) before the next drag. Otherwise the board is still animating and the second drag can pick up the wrong card.

## Ideas for later

- Revisit the colour scheme.
- Here's what I noticed using the app: dark mode looks good. 
