# Plan: the Accountable MVP

This plan builds what `docs/intent.md` asks for, as designed in `docs/spec.md` (requirements R1–R55, security S1–S15, look from mockup D). If this plan and the spec disagree, the spec is right and the plan gets fixed. No code has been written yet. `docs/traceability.md` maps every spec ID (R, S, concerns) and success criterion to its phase and its proof.

## 1. Files that change

### Repo root

| File | Add / edit | Purpose |
|---|---|---|
| `package.json` | add | npm workspaces (`frontend`), scripts: `dev`, `test`, `seed`, `seed:large`, `test:backend`, `test:frontend`, `test:e2e` |
| `package-lock.json` | add | pinned JS versions (S15) |
| `pyproject.toml`, `uv.lock` | add | Python 3.12 project, FastAPI, SQLAlchemy, Pydantic, uvicorn, pytest, httpx (via `uv add`) |
| `.gitignore` | edit | `data/`, `*.db`, `*.sqlite`, `*-wal`, `*-journal`, `.env`, `node_modules/`, `.venv/`, test output (S10, S13) |
| `playwright.config.ts` | add | Chrome channel, starts the app on its own test database |
| `docs/STATUS.md` | edit | install steps (Node.js, uv), run/reset commands, security notes (S1, S14, S15), criterion 9 checklist, progress log |
| `docs/plan.md` | add | this file |
| `docs/traceability.md` | add | spec ID → phase → proof, with a status per ID |

### Backend (`backend/`)

| File | Purpose |
|---|---|
| `backend/__init__.py`, `backend/app/__init__.py` | packages |
| `backend/app/main.py` | FastAPI app, middleware order, routers, error handler, seed on empty DB |
| `backend/app/config.py` | `ACCOUNTABLE_DB` path (default `data/accountable.db`), fixed "today" hook for tests |
| `backend/app/db.py` | SQLAlchemy Core tables, CHECKs, partial indexes, `PRAGMA foreign_keys=ON`, engine, one live-rows helper per table (concern 7) |
| `backend/app/security.py` | Origin and Content-Type middleware (S2, S4); trusted hosts (S3) |
| `backend/app/errors.py` | single error shape, 404/409/415/422/500 handlers (S9) |
| `backend/app/schemas.py` | Pydantic models with `extra="forbid"`, lengths, ranges, `Website` type (S5, S8) |
| `backend/app/stages.py` | stage enum, default probabilities, open/closed sets (R11) |
| `backend/app/services/organizations.py` | CRUD, duplicates, delete-check, delete (R10, R18) |
| `backend/app/services/contacts.py` | CRUD, duplicates, delete-check, delete (R10, R19) |
| `backend/app/services/deals.py` | CRUD, stage change rules, reopen, history, board move and positions (R9, R11–R16, R20) |
| `backend/app/services/activities.py` | CRUD, mark done (R21, R31) |
| `backend/app/services/timelines.py` | organization, contact and deal timelines (concerns 2, 3, 13; R28–R30) |
| `backend/app/services/dashboard.py` | KPIs, monthly series, funnel, pipeline by stage, follow-ups, recent activity (R39–R46) |
| `backend/app/routers/{organizations,contacts,deals,activities,dashboard}.py` | thin routes from spec 2.4 |
| `backend/app/seed.py` | sample data relative to today (R52), `--yes` prompt (R3, concern 18), `--large` (R53) |
| `backend/tests/conftest.py` | temp DB per test, fixed today, factories, client with local Host/Origin |
| `backend/tests/test_*.py` | one file per area (see Proof) |

### Frontend (`frontend/`)

| File | Purpose |
|---|---|
| `frontend/package.json`, `tsconfig*.json`, `index.html` | workspace setup |
| `frontend/vite.config.ts` | `127.0.0.1` + `strictPort` (S1), `/api` proxy, CSP header (S6), Vitest config |
| `frontend/src/main.tsx`, `App.tsx`, `routes.tsx` | entry, React Router, TanStack Query provider |
| `frontend/src/styles/tokens.css`, `global.css` | color tokens, fonts via `@fontsource`, radii, focus ring (spec 2.6) |
| `frontend/src/api/` | fetch client, error shape, query hooks per resource, types |
| `frontend/src/lib/` | `format.ts` (US$, short US$, dates), `late.ts`, `followups.ts`, `safeHref.ts`, `stages.ts` |
| `frontend/src/components/` | `AppShell`/`Rail`, `DataTable`, `Dialog`, `ConfirmDialog`, `Toast`, `SearchableSelect`, `Badge`, `Timeline`, `ActivityForm`, `EmptyState`, `ChartTable` |
| `frontend/src/features/organizations/` | list, page, form, delete dialog |
| `frontend/src/features/contacts/` | list with status filter, page, form, delete dialog |
| `frontend/src/features/deals/` | list, page with stage control and history table, form, delete dialog, reopen dialog |
| `frontend/src/features/pipeline/` | board, column (virtualized), card, Move to… menu, board search, totals |
| `frontend/src/features/dashboard/` | KPI tiles, line chart, bar chart, funnel, pipeline bar, follow-ups, recent activity, global search |
| `frontend/src/**/*.test.ts(x)` | Vitest unit tests |

### End to end (`e2e/`)

| File | Purpose |
|---|---|
| `e2e/fixtures.ts` | reset DB with `seed --yes`, console-error watcher, outside-request watcher |
| `e2e/*.spec.ts` | one spec per success criterion and the extra cases in spec 2.8 and 3.3 |

## 2. Order of work

Each phase ends with something runnable and its tests passing. Commit at the end of each phase and update `docs/STATUS.md`.

### Phase 0: Skeleton and one command
**Goal:** `npm run dev` starts both servers locally and `npm test` runs (empty) suites in all three layers.
1. Root `package.json` with workspaces and `concurrently`; `uv init` style `pyproject.toml`, add dependencies with `uv add`.
2. FastAPI app with `GET /api/health`, listening on `127.0.0.1`.
3. Vite + React + TS app on `127.0.0.1`, `/api` proxy, a page that calls health.
4. Vitest, pytest and Playwright wired into `npm test`; Playwright starts the app against a temp DB.
5. `.gitignore` updated.

**Deliverable:** the app opens in Chrome and shows "backend OK"; `npm test` is green on Mac/Linux/Windows-style paths.

### Phase 1: Data model, security baseline, seed
**Goal:** the database, its rules of integrity and the sample data exist, and the API is locked to this computer.
1. `db.py` tables, CHECKs, partial indexes, foreign keys; live-rows helpers.
2. `security.py` + trusted host + error handler, in the spec's order (S2–S4, S9).
3. `seed.py`: sample data per R52, including stage history, one reopened deal and one deleted contact with kept activities; the `yes` prompt and `--yes`; auto-seed on a new DB; `seed:large`.

**Deliverable:** `npm run seed` fills `data/accountable.db`; security and seed tests pass.

### Phase 2: Backend services and API
**Goal:** every rule in R8–R22 and every endpoint in spec 2.4, tested without a browser.
1. Organizations and contacts: CRUD, validation, duplicates (R8, R10).
2. Deals: CRUD, R9, probabilities, close dates, reopen with `409`, Won↔Lost, history rows on every change (R11–R16).
3. Board move: positions by midpoint, renumbering, stage change in one transaction.
4. Activities: CRUD, mark done.
5. Delete-checks and deletes for all four records, in one transaction (R17–R22).
6. Timelines (concerns 2, 3, 13) and the dashboard endpoint with a fixed "today" (R39–R46).

**Deliverable:** a complete JSON API; pytest covers every R and S that lives in the backend.

### Phase 3: Frontend foundation
**Goal:** the app looks like mockup D and has the shared building blocks.
1. Tokens, `@fontsource` fonts, global styles, focus ring.
2. App shell with the Midnight rail and five sections; routing; 404 "This record no longer exists".
3. API client and query hooks; toast for failed saves.
4. Shared components: dialog (focus trap, Escape, focus return), confirm dialog, searchable select, data table (TanStack Table + Virtual), badge, empty state.
5. `lib/` helpers: money, dates, late rule, follow-up grouping, `safeHref`.

**Deliverable:** navigable empty shell matching the brand; Vitest helpers green.

### Phase 4: Tables, forms and record pages
**Goal:** success criteria 2, 3 and 5 work through the UI.
1. Organizations, Contacts (status filter), Deals (Late badge) tables per R23–R27.
2. Forms with React Hook Form + Zod, field errors, duplicate warnings on blur, `https://` auto-prefix, contact picker ordering (concern 4).
3. Delete dialogs with the exact consequence text from spec 2.7.
4. Organization, contact and deal pages with linked records and timelines; Log activity, edit, delete, mark done; deal stage control, history table and reopen dialog.

**Deliverable:** every record can be added, found, sorted, edited, deleted and viewed; e2e specs for criteria 2, 3, 5 pass.

### Phase 5: Pipeline board
**Goal:** success criterion 4 and R32–R38, R55.
1. Six tinted columns with header totals; board header figures; one Add deal button with Stage field.
2. dnd-kit drag between and within columns with real-mouse sensors, fade/outline/drop-line, optimistic update with rollback and toast.
3. Keyboard: Space/arrows/Escape and the Move to… menu.
4. Reopen dialog on drop or keyboard move of a Won/Lost card; cancel puts the card back and returns focus.
5. Board search with "n of m" counts; totals always cover all deals.
6. Virtualized columns; if dnd-kit and virtualization fight, switch to the agreed fallback (newest 200 Won/Lost + "Show all").

**Deliverable:** working board matching `d-pipeline.html`; e2e drag, keyboard and reopen specs pass.

### Phase 6: Dashboard
**Goal:** success criteria 6 and 7.
1. KPI tiles, revenue line chart with faint fill, deals-won bar chart, funnel with caption, stacked pipeline bar linking to the board (Recharts).
2. Follow-ups (overdue, upcoming) with Mark done; recent activity.
3. Chart text summaries and "Show as table".
4. Global search with grouping, highlighting and keyboard keys (R54).

**Deliverable:** dashboard matching `d-dashboard.html`; figures match the seeded data in e2e.

### Phase 7: Speed, security and accessibility hardening
**Goal:** success criterion 8 and the remaining S checks.
1. Load `seed:large`; measure search, sort, board open and drag against R7; fix hot spots.
2. CSP header check, no outside requests, `javascript:` website shows as text.
3. Contrast check of text tokens (R49); keyboard-only walk-through of every screen (R47).
4. `npm audit` and `uvx pip-audit`; record results (S15).

**Deliverable:** speed and security e2e specs pass; results recorded in `docs/STATUS.md`.

### Phase 8: End-to-end check by eye and sign-off
**Goal:** success criteria 1 and 9.
1. Write the criterion 9 checklist and plain install/run steps in `docs/STATUS.md`.
2. Agent pass: drive the app with Playwright MCP, screenshot every screen, compare with mockup D, read the console, fix, repeat until clean.
3. Hand over to the project owner for their pass and sign-off.

**Deliverable:** a clean checklist in `docs/STATUS.md` and an MVP ready for sign-off.

## 3. Risks

| Risk | What could break | How to avoid it |
|---|---|---|
| A missed soft-delete filter | a deleted record shows in a list, search, timeline or figure | all reads go through the live-rows helpers; tests seed deleted rows and check every endpoint and the dashboard |
| Delete rules half applied | orphan deals with neither link; partial changes after an error | each delete in one transaction; a DB CHECK enforces org-or-contact on live rows; tests force a failure mid-delete |
| Stage history drift | a stage change path skips the history row or the probability/close-date rules | one service function owns every stage change (PUT, move, keyboard, form all call it); test each path |
| Unconfirmed reopen slips through | a Won deal silently reopens | backend returns `409` without `confirm_reopen`; UI tests cancel restores card and focus |
| Card positions collide | cards jump or reorder after refresh | REAL midpoints with renumber-on-collision in the same request; test many drops into the same gap |
| dnd-kit + virtualization | dragging breaks or stutters on 2,000 deals | prototype early in Phase 5 with `seed:large`; agreed fallback of newest 200 Won/Lost |
| Optimistic update out of sync | board shows a move that failed | roll back from TanStack Query snapshot on error, toast, refetch |
| Dates and time zones | late/overdue/monthly buckets off by a day | server local time for "today"; dates stored as `DATE`; fixed "today" in tests; seed relative to today |
| Money rounding | totals off by cents | store cents as integers; format only at the edge |
| Windows vs Mac/Linux commands | `npm run dev` fails on one OS | npm scripts and `concurrently` only, no shell-specific syntax; test on Windows (this machine) |
| Seed wipes real data | user loses work | `yes` prompt; tests use their own DB via `ACCOUNTABLE_DB`; never default the test DB to `data/` |
| Fonts or CDN at runtime | app looks wrong offline; S11 fails | `@fontsource` packages only; e2e asserts no request leaves `127.0.0.1` |
| CSP blocks Vite dev or Recharts | blank page or console errors | dev-only allowance; console-error watcher in every e2e spec |
| Middleware too strict | the app's own requests get `403`/`415` | allow the app's own origin and no origin; GET without body skips Content-Type check; test both |
| Brand contrast | Sea Green / Marigold text unreadable | use the darker text tokens; check with a contrast tool in Phase 7 |
| Look drifts from mockup D | owner rejects screens | compare screenshots with `d-*.png` in Phases 5, 6 and 8 |

## 4. Proof

### Backend unit tests (pytest, `backend/tests/`)

| File | Covers |
|---|---|
| `test_security.py` | foreign Origin `403` on every method; own/no Origin allowed; foreign Host `400`; form post `415` and no change; error shape with no stack trace; captured logs hold no record contents; no raw SQL (`text(`, `exec_driver_sql`) in `backend/app` (S2–S4, S7, S9, S12) |
| `test_validation.py` | required fields, lengths, ranges, unknown fields `422`; website scheme rule (R8, S5, S8) |
| `test_organizations.py`, `test_contacts.py` | CRUD, status filter, duplicates ignoring case, spaces, deleted rows and self (R10, R25) |
| `test_deals.py` | R9; probability defaults and manual override; Won/Lost close date; Won↔Lost; reopen `409` then confirm with and without new date; history row on create and every change; no history write route (R11–R16) |
| `test_board_move.py` | move between/within columns, top/bottom/middle, renumbering, move within column adds no history |
| `test_deletes.py` | every rule in R18–R21, delete-check counts, deals left with neither link deleted with activities, rollback on failure (R22) |
| `test_soft_delete_reads.py` | seeded deleted rows absent from every list, search, timeline and dashboard figure (concern 7) |
| `test_timelines.py` | organization timeline incl. deleted contact's activities; contact timeline incl. main-contact deal activities that move when the contact changes; deal timeline with stage changes; newest first |
| `test_dashboard.py` | KPIs, 12-month series, funnel, pipeline by stage, overdue/upcoming boundaries, recent 10, with a fixed today |
| `test_seed.py` | counts and coverage of R52; prompt refuses without `yes`; `--yes` works; empty DB auto-seeds |

### Frontend unit tests (Vitest)

- `format.test.ts`: `US$48,500`, `US$48.5K`, `US$1.2M`, dates.
- `late.test.ts`, `followups.test.ts`: late rule and overdue/upcoming grouping at the edges.
- `safeHref.test.ts`: only `http(s)://` becomes a link; bare domain gets `https://`.
- `boardTotals.test.ts`: column and board totals after a move and while filtered.
- `contrast.test.ts`: every text, fill, chart-mark and focus-ring pairing from `tokens.css` and the stage colors meets R49.
- `Dialog.test.tsx`, `ReopenDialog.test.tsx`: focus trap, Escape, focus return (R50).
- Deal/contact/organization form tests: validation, visible labels and errors linked to fields (R48), R9 message, duplicate warning, contact picker lists the organization's contacts first (concern 4).

### End-to-end tests (Playwright Test, Chrome, `e2e/`)

Every spec resets the test DB, fails on any console error, and fails on any request off `127.0.0.1`.

| Spec | Proves |
|---|---|
| `c1-start.spec.ts` | app opens on the dashboard with sample data on every screen |
| `c2-crud.spec.ts` | add, search, sort, edit, delete for each table; survives refresh and server restart; duplicate warning; Late badge in Deals table (R26); reset restores sample data |
| `c2-deletes.spec.ts` | each delete dialog's text, then the record is gone from every screen |
| `c3-links.spec.ts` | status filter; each record page shows its linked records |
| `c4-pipeline-drag.spec.ts` | real mouse steps between and within columns; stage, probability and position after refresh; totals update; late cards marked; Add deal at chosen stage; card click opens the deal (R38); a failed save rolls the card back with an error (R34) |
| `c4-pipeline-keyboard.spec.ts` | Space/arrows/Escape and Move to…; keyboard reopen; cancel restores card and focus |
| `c4-board-search.spec.ts` | "n of m" counts, empty columns, totals unchanged, filtered card still movable |
| `c5-timeline.spec.ts` | activities and stage changes newest first; follow-ups on dashboard until done |
| `c6-dashboard.spec.ts` | figures match the data; winning a deal and adding a follow-up change them; dashboard search keys and grouping; chart summaries and "Show as table" (R51) |
| `c8-speed.spec.ts` | on `seed:large`: search and sort under 100 ms, board under 1 s |
| `security.spec.ts` | CSP header present; `javascript:` website shown as plain text |
| `keyboard.spec.ts` | P7 walk-through: every Tab stop on every screen is visible with a 2px ring; add, find, open, edit and delete by keyboard only (R47) |

In P7, a check that `dangerouslySetInnerHTML` appears nowhere in `frontend/src` (S6).

### By eye (criterion 9)

- Agent pass with Playwright MCP over the `docs/STATUS.md` checklist: every section and action, a screenshot of each screen compared with mockup D, console clean. Results recorded.
- Before sign-off: `git check-ignore data/accountable.db`, a check that another computer can't reach the app, and `npm audit` / `uvx pip-audit` results recorded.
- The project owner repeats the checklist and signs off.
