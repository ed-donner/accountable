# Plan: sign-in, search and a user menu

How to build what `docs/changes/multi-user/intent.md` asks for and `docs/spec.md` and `docs/specs/` describe (see `accounts.md`, `search.md`, and the changes to `running.md`, `architecture.md`, `ui.md`, `look-and-feel.md` and `testing.md`). The spec is the authority on behavior. This plan says where things go, in what order, what could go wrong, and how we prove it works.

The approach:

- **Database.** The same SQLAlchemy Core tables run on Postgres (Supabase) and on SQLite (the tests). Alembic creates the tables when the app starts. Each of the four record tables gets four columns for who added and last changed a row.
- **Sign-in.** The browser signs in with Supabase Auth and sends the token with every request. The backend checks the token's signature and takes the user from it. Tests sign tokens with a key of their own, so Supabase is never reached.
- **Search.** One backend route and one box in a new top bar.
- **Menu.** A user menu in the top bar replaces the rail's theme toggle.
- **Deploy.** FastAPI serves the built frontend, so Render runs one service.

New dependencies, each with its case (the intent allows none without one):

| Dependency | Why it can't be avoided or hand-rolled |
| --- | --- |
| `psycopg[binary]` (backend) | SQLAlchemy needs a Postgres driver. |
| `alembic` (backend) | The intent asks for migrations when the app starts. Alembic is SQLAlchemy's own tool and its operations are Core, not raw SQL. Hand-rolling a runner means hand-rolling version tracking, which the stack guidance says not to do. |
| `pyjwt[crypto]` (backend) | Checks a token's signature against Supabase's public keys, fetched from `SUPABASE_URL`. Signature code is the last place to hand-roll. |
| `@supabase/supabase-js` (frontend) | Keeps the session in the browser, renews the token before it expires and signs out. Calling Supabase Auth's REST API directly means writing that refresh logic ourselves. |

## Files that change

The files are grouped into parts. Every file is in exactly one part, so a different agent can build each part without two of them editing the same file. Tests sit with the code they test. Where one part has to call another, it imports a file the other part owns and never edits it. The "Wired by" notes say who adds the one-line import.

### Part A: Tooling and deploy

| File | Change |
| --- | --- |
| `pyproject.toml`, `uv.lock` | Add `psycopg[binary]`, `alembic`, `pyjwt[crypto]` |
| `package.json`, `package-lock.json`, `frontend/package.json` | Add `@supabase/supabase-js`. Scripts: `build` (the frontend's), `start` (runs migrations, then FastAPI on `$PORT`, serving the built app, the way Render does), `dev:ui-check` (see Part J). `dev` and `seed` read `.env` |
| `frontend/vite.config.ts` | `envDir` is the repo root, and `envPrefix` exposes only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the browser, so `DATABASE_URL` can never reach it. The proxy and the unit tests' time zone stay as they are |
| `.env.example` (new) | The three settings, empty, with a line on where each comes from. `.env` itself is edited by the user only |
| `.gitignore` | Ignore `data/ui-check-session.json` |
| `render.yaml` (new) | One free web service. Build installs and builds the frontend. Start runs the built app on `$PORT`. `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are `sync: false`, so they are entered in Render and written nowhere |

### Part B: Database

| File | Change |
| --- | --- |
| `backend/settings.py` (new) | Reads `DATABASE_URL` and `SUPABASE_URL` from the environment and says which one is missing. Holds the tests' signing key setting, refused unless the database is SQLite |
| `backend/db.py` | One engine for either database. SQLite keeps its foreign-key switch. Postgres turns off prepared statements, so Supabase's pooler works. Four new columns on `organizations`, `contacts`, `deals` and `activities`: `created_by_id`, `created_by_name`, `updated_by_id`, `updated_by_name`. `ACCOUNTABLE_DB` goes: the tests pass their engine, and the e2e run sets `DATABASE_URL` to its SQLite file |
| `backend/migrate.py` (new) | `migrate(engine)` runs Alembic to head |
| `alembic.ini`, `backend/migrations/env.py`, `backend/migrations/versions/0001_create_tables.py` (new) | One baseline migration that creates every table, with the new columns. Nothing exists yet to migrate from |
| `backend/seed.py` | Runs the migrations first. Sample rows get `created_by_name` and `updated_by_name` of "Sample data" and no id. On Postgres it asks the person to confirm, naming the database host. A flag skips the question for the e2e run |
| `backend/tests/test_settings.py`, `test_migrations.py` (new) | Listed under Proof |
| `backend/tests/test_seed.py`, `test_persistence.py` | Follow the new engine setup. Add the "Sample data" and confirmation checks |

### Part C: Backend sign-in and plumbing

| File | Change |
| --- | --- |
| `backend/auth.py` (new) | `CurrentUser` (id, name, email). `current_user` reads the bearer token, checks signature and expiry and raises the 401. In production it uses Supabase's public keys. With the test setting it uses the test key. The name is `display_name` from the token's metadata, else the email |
| `backend/errors.py` | `UnauthorizedError`, answered with 401 |
| `backend/deps.py` | `User` alias for `current_user`. `get_today` and `get_now` use the time zone in the `X-Timezone` header, and UTC if it is missing or unknown |
| `backend/main.py` | Engine from settings. Runs the migrations at start, then loads the sample data only if a SQLite database is new. Every router needs `current_user`, and `GET /api/health` stays open. A 401 handler. Last, serves `frontend/dist` and returns `index.html` for any address outside `/api`. Wired by this part: the search router's include line, once Part E's file exists |
| `backend/tests/conftest.py` | The `client` signs every request with a test token and sets `X-Timezone`, so the existing API tests run unchanged. An `anonymous_client` has no token |
| `backend/tests/test_auth.py`, `test_static.py` (new), `test_health.py` | Listed under Proof |

### Part D: Backend: who added and changed

| File | Change |
| --- | --- |
| `backend/schemas.py` | `added_by` and `changed_by` (a name) on the organization, contact, deal and activity outputs, and on timeline entries. No input model gets them |
| `backend/repo/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | `create` and `update` take the `CurrentUser` and set the columns. In `deals.py`, `move` sets the moved deal only, and `change_stage` sets the contact's columns when Won makes them a customer. Renumbered neighbours are untouched |
| `backend/routes/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | Pass `User` to the repo calls |
| `backend/timeline.py` | Carries the activity's `added_by` and `changed_by` into the entries |
| `backend/tests/test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_activities.py`, `test_timeline.py` | Add the who checks. `backend/tests/test_who.py` (new) holds the rules that cut across records |

### Part E: Backend search

| File | Change |
| --- | --- |
| `backend/repo/search.py` (new) | Reads the id, name and the secondary text of organizations, contacts and deals. Matches in Python with `casefold()`, takes 5 of each, by name |
| `backend/routes/search.py` (new) | `GET /api/search?q=`, with its own response models, so `schemas.py` stays Part D's |
| `backend/tests/test_search.py` (new) | Listed under Proof |

### Part F: Frontend shell and sign-in

| File | Change |
| --- | --- |
| `frontend/src/auth/supabase.ts` (new) | The one Supabase client, built from the two settings, and the one place the library is imported |
| `frontend/src/auth/AuthProvider.tsx`, `useAuth.ts`, `user.ts` (new) | The session, `signIn`, `signOut`, and the person's name from `display_name` or the email. A session that can't be renewed shows the sign-in screen with "Your session has ended. Sign in again." |
| `frontend/src/auth/SignIn.tsx`, `SignIn.css` (new) | The sign-in screen from `accounts.md` |
| `frontend/src/api/client.ts` | Sends `Authorization` and `X-Timezone`. A 401 ends the session |
| `frontend/src/App.tsx` | Signed out, the sign-in screen replaces the router's pages and the address is kept. Signed in, `Layout` adds the top bar above the page. Wired by this part: the search box (phase 2) and the user menu (phase 3) |
| `frontend/src/main.tsx` | Wraps the app in `AuthProvider` |
| `frontend/src/components/TopBar.tsx`, `TopBar.css` (new) | 64 px bar on the page background, no line under it. Phase 1: an interim "Sign out" button. Phase 2 adds the search box on the left. Phase 3 replaces the button with the user menu on the right |
| `frontend/src/styles/global.css` | `.app` and `.content` make room for the top bar |
| `frontend/src/test/render.tsx`, `setup.ts` | Render helpers supply a signed-in test session, so the existing page tests don't change. `mockApi` also answers the new headers |
| `frontend/src/auth/*.test.tsx`, `frontend/src/api/client.test.ts`, `frontend/src/App.test.tsx`, `frontend/src/components/TopBar.test.tsx` (new) | Listed under Proof |

### Part G: Frontend: who added it

| File | Change |
| --- | --- |
| `frontend/src/api/types.ts` | `added_by` and `changed_by` on the four records and the timeline entry |
| `frontend/src/components/AddedBy.tsx`, `AddedBy.test.tsx` (new) | The line "Added by Dana Lee", with "· Last changed by Sam Roy" only when it is someone else, in secondary text |
| `frontend/src/pages/OrganizationDetail.tsx`, `ContactDetail.tsx`, `DealDetail.tsx` and their tests | Show `AddedBy` under the heading |
| `frontend/src/components/Timeline.tsx`, `Timeline.css`, `Timeline.test.tsx` | Show `AddedBy` on each activity, after its date. Stage changes show nothing |
| `frontend/src/pages/detail.css` | Spacing for the line |

### Part H: Frontend search

| File | Change |
| --- | --- |
| `frontend/src/search/SearchBox.tsx`, `SearchBox.css` (new) | The box and its results panel, built on the Radix popover and `cmdk`, which the pickers already use. Grouped results, arrow keys, Enter and Escape, "No matches" in Instrument Serif |
| `frontend/src/search/useSearch.ts` (new) | A TanStack Query call to `/api/search`, waiting 150 ms after the last key |
| `frontend/src/search/types.ts` (new) | The response types, so `api/types.ts` stays Part G's |
| `frontend/src/search/*.test.tsx` (new) | Listed under Proof |

### Part I: Frontend user menu and theme

| File | Change |
| --- | --- |
| `frontend/src/lib/theme.ts`, `theme.test.ts` | Three choices, Light, Dark and System. `resolveTheme` turns System into Light or Dark from `matchMedia`. `watchSystemTheme` re-applies it when the device changes |
| `frontend/index.html` | The inline script understands `system` and `prefers-color-scheme`, so there's no flash |
| `frontend/src/lib/initials.ts`, `initials.test.ts` (new) | Initials from a name or an email |
| `frontend/src/components/UserMenu.tsx`, `UserMenu.css`, `UserMenu.test.tsx` (new) | The Sea Green initials button, "Account menu", name and email, the three theme choices with Lucide icons, and Sign out, on the Radix dropdown menu |
| `frontend/src/components/ThemeToggle.tsx`, `ThemeToggle.test.tsx` | Deleted |
| `frontend/src/components/Rail.tsx`, `Rail.css`, `Rail.test.tsx` | The toggle comes out of the rail |
| `frontend/src/styles/tokens.css`, `tokens.test.ts`, `contrast.test.ts` | New tokens for the menu panel and the search field in both modes, and their contrast pairs |

### Part J: End-to-end tests

| File | Change |
| --- | --- |
| `e2e/token.ts` (new) | Signs a test token with Node's `crypto`, using the tests' key. Name "Ada Tester", email `ada@example.com` |
| `playwright.config.ts` | Sets `DATABASE_URL` to `data/e2e.db`, the test signing key and dummy Supabase settings. Deletes the old database file before the seed, then seeds without asking. Every test starts signed in: the browser's storage holds a session, and every request, including the `request` helpers, carries the token |
| `scripts/ui-check-session.mjs` (new), plus the `dev:ui-check` script from Part A | Starts the backend and the frontend on ports 8002 and 5175 with their own SQLite database, seeds it, and writes `data/ui-check-session.json`: a signed-in browser storage state |
| `e2e/fixtures.ts`, `helpers.ts` | No change expected. Both go through the config's headers |
| `e2e/sign-in.spec.ts`, `who.spec.ts`, `search.spec.ts` (new) | Listed under Proof |
| `e2e/theme.spec.ts` | Rewritten for the menu |

### Part K: Docs and agents

| File | Change |
| --- | --- |
| `docs/STATUS.md` | How to set up Supabase and `.env`, add a person, run, seed and deploy. The multi-user work done. How each success criterion is checked |
| `docs/TECH_STACK.md` | Supabase and Render are now in use, the tests keep SQLite, and the four dependencies above |
| `.claude/agents/ui-check.md` | Starts with `npm run dev:ui-check`, opens `http://localhost:5175`, reads `data/ui-check-session.json` and sets the session, switches theme from the user menu, and also checks the sign-in screen, the top bar and the search. Adds `mcp__playwright__browser_evaluate` to its tools |
| `docs/changes/multi-user/plan.md` | Kept in step with the build |

## Order of work

Each phase ends with `npm run check:quick` passing, and with the by-eye check of what it added. The last phase ends with `npm run check`.

### Phase 0: Spikes and a baseline

The user does the first two steps, because `.env` is edited by hand only.

1. Put `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `.env`. Use Supabase's session pooler address for `DATABASE_URL` (see Risks). Add two people in the Supabase dashboard, with `display_name` set in their metadata, and one without.
2. Confirm that `npm run check:quick` passes on the branch as it is.
3. Three small proofs, each a throwaway script in the scratchpad:
   - `uv run --env-file .env` runs, and starts without error when the file is missing.
   - A token from Supabase for one of those people verifies against the project's public keys, and shows `display_name`.
   - With an unreachable Supabase address and a stored session, `signOut({ scope: 'local' })` still clears the session (see Risks).

### Phase 1: Sign-in and the database

1. **Part A:** add the dependencies, `vite.config.ts`, `.env.example` and the ignore line.
2. **Part B:** settings, the engine and columns, the migration, `migrate`, the seed. The tests come first: the migration must match the tables, and the seed must be refused without confirmation.
3. **Part C:** `auth.py`, `deps.py`, `errors.py`, `main.py` (without static files or search yet) and `conftest.py`. After this, every existing backend test passes, signed in, and the new auth tests pass.
4. **Part D:** who added and changed, record by record. The who tests are written first.
5. **Part J, first half:** `token.ts` and `playwright.config.ts`. Run `npm test` before any frontend change: the existing end-to-end tests pass against the signed backend, because the config's headers carry the token. This proves the backend half on its own.
6. **Part F:** the client, the provider, the sign-in screen, the gate, the interim top bar. **Part G**, alongside it: who on the detail pages and in the timelines.
7. **Part J, second half:** `sign-in.spec.ts` and `who.spec.ts`.
8. By hand, against Supabase: `npm run seed` (confirm), `npm run dev`, sign in as each of the two people and the one with no name, add a record from each, and see "Added by" and "Last changed by" show the right names.

### Phase 2: Search

1. **Part E**, tests first: `repo/search.py`, `routes/search.py`. **Part C** adds the include line in `main.py`.
2. **Part H:** `useSearch`, then `SearchBox`, tested on its own. **Part F** adds it to the top bar.
3. **Part J:** `search.spec.ts`.
4. By eye, in both modes: the panel, the groups, the keyboard, the empty state.

### Phase 3: The user menu

1. **Part I:** `theme.ts`, `index.html`'s script and `initials.ts`, each with its test first. Then `UserMenu` and the tokens. Then delete `ThemeToggle` and take it out of the rail.
2. **Part F** puts the menu in the top bar in place of the interim button.
3. **Part J:** rewrite `theme.spec.ts`.
4. By eye, in both modes: the menu, each theme choice, System with the device's setting changed, and the sign-in screen in dark mode.

### Phase 4: Deploy and finish

1. **Part C:** static serving, with its test. **Part A:** `render.yaml` and the `start` script.
2. Run the built app on this computer with `npm run build` and `npm start`, signed in against Supabase, and use every section (success criterion 6).
3. **Part J and K:** `ui-check.md`, `dev:ui-check`. Run the ui-check agent over every page, and the sign-in screen, in both modes.
4. **Part K:** `STATUS.md` and `TECH_STACK.md`. Deploy to Render, with the three settings entered there, and sign in at the onrender.com address.
5. `npm run check` passes, with and without the settings in `.env`. Then the review against `docs/REVIEW.md`, then `docs/IMPROVE.md`, before the merge.

## Risks

- **Supabase's address from Render.** The database's direct address is IPv6 only, and Render's free plan has no IPv6. `DATABASE_URL` must be the session pooler's address. The transaction pooler can't use prepared statements, so `db.py` turns them off for Postgres. Phase 0 proves the connection from this computer. Phase 4 proves it from Render.
- **Test sign-in could become a way in.** The backend's test key is the one thing that lets a token from outside Supabase in. `settings.py` refuses to start with the key set and a database that isn't SQLite, and a test proves the refusal. The key's value in `playwright.config.ts` is a plain placeholder, so gitleaks has nothing to find. The key is never in `render.yaml`.
- **Sign-out with no Supabase.** supabase-js may keep the session when its sign-out call can't reach the server, which is every end-to-end test. Phase 0 settles it. If it does keep it, sign-out clears the stored session itself after asking Supabase.
- **`.env` in three places.** The backend and the seed must read it through `uv run --env-file`, and Vite reads it by `envDir`. If `uv` fails on a missing file, the scripts need a different way to load it. Phase 0 settles it. `envPrefix` exposes only the two `SUPABASE_` settings it names, so a later secret with that prefix would leak into the build. `.env.example` says not to.
- **Time zones.** "Today" and the clock now come from the browser's zone, which is new. Stored date-times are still local times with no zone, so people in different zones see each other's times as if they were their own. That is right for a team in one zone, and wrong for a team in several. Moving to UTC is a bigger change than this one, and is left out on purpose.
- **Search matches in Python.** SQLite's `lower()` handles only ASCII and Postgres's handles every language, so SQL matching would differ ("Émile"). Matching in Python with `casefold()` is the same on both. It reads every name, which is fine for a team's CRM and not for a million rows. The search tests note the limit.
- **Postgres is not SQLite.** The tests never run on Postgres, so differences show up late: sorting by name (Postgres ignores case, SQLite doesn't), the type of a `SUM`, and a value too large for a column. Phase 1's walk-through on Supabase and Phase 4's run of the built app are the only checks. Any difference found gets a test.
- **Render's build.** Render's Python service may not have Node, or may not have uv. If it doesn't, the plan switches to a Dockerfile, which the free plan also runs. The Phase 4 deploy settles it. The frontend's settings are fixed at build time, so Render needs them before the build, which it provides.
- **Free-plan limits.** Render's free service sleeps when idle, and Supabase's free project pauses after a quiet week. Both show as a slow or failed first visit. The sign-in screen's "Can't reach the sign-in service" message covers one of them, and `STATUS.md` says how to wake the other.
- **Test speed.** Every unit test must run in under a second. Token signing is fast, but running Alembic and starting the app each take time. Only `test_migrations.py` runs Alembic, once, on a temporary SQLite file. The fixtures keep creating tables with `create_all`. The suite is run with `--durations` in Phase 1, and anything near 0.5 seconds is fixed.
- **ui-check can't type a password.** Its tools have no way to fill a form. It loads a stored session from `data/ui-check-session.json`, which holds a token signed with the test key, valid only against the test backend. The file is git-ignored.
- **Shared files.** Three files take edits from several phases, all by one part: `App.tsx` and `TopBar.tsx` by Part F, and `main.py` by Part C. Each later edit is a single import and element.
- **The old data file.** `data/e2e.db` from before this change has no new columns. The end-to-end run deletes it before it seeds. `data/accountable.db` is not used any more, and not deleted.
- **Names can go stale.** A name is stored as it was when the change was made, so a rename in Supabase doesn't reach old records. The spec says so.

## Where the build departed from this plan

Phase 0, step 3, settled what it could without your accounts:

- `uv run --env-file` **stops with an error when the file is missing**. So only `dev`, `seed` and the new `start:local` use it. `start` (Render, tests, end-to-end) takes its settings from the environment.
- `signOut({ scope: 'local' })` **does clear the session** when Supabase can't be reached (it returns an error, and the stored session is gone). No extra clearing is needed.
- Not done, needs a real token: that a Supabase token verifies against the project's public keys and shows `display_name`. `backend/auth.py` is written for ES256 or RS256 keys at `/auth/v1/.well-known/jwks.json`, and the unit test proves it with a local key.

Departures while building:

- **Part A.** `start` is `uv run --no-dev uvicorn …`: migrations run in the app's start-up, not in a step before it. `start:local` is the same on port 8000 with `--env-file`. Both exist because Render has no settings file and a person's computer has one.
- **Part B.** `make_engine` takes a database URL or a `Path`. The four who columns are all `NOT NULL` for the names and nullable for the ids (sample data has no id). `seed` takes `--yes` and `backend.seed.run` holds the logic, so it can be tested.
- **Part C.** `create_app(engine, load_sample_data, test_key, static_dir)`: tests pass the key and an engine, production passes neither, and `static_dir` turns on serving the built app (the module's own `app` does it when `frontend/dist` exists). Tokens are HS256 with the test key. The route list in `test_auth.py` comes from the OpenAPI schema, because FastAPI now nests included routers. `backend/tests/test_deps.py` (new) holds the time-zone tests, and `backend/tests/tokens.py` (new) the test tokens.
- **Part F.** Layout gains a `.workspace` column (top bar above the page). `AuthProvider` treats any `SIGNED_OUT` it didn't start itself as "session ended". A stored session that can't be renewed when the page loads shows the sign-in screen with no notice, because supabase-js drops it before the app listens. A test double, `TestAuth` in `src/test/render.tsx`, replaces the provider in component tests.
- **Part H.** The top bar's search is `.top-search`: `.search` is the tables' search box.
- **Part J.** The browser is signed in by its stored session (`storageState`), and the `request` helpers by an override of the `request` fixture in `e2e/fixtures.ts`, not by `extraHTTPHeaders` (which would also override the app's own header and make expired-token tests impossible). `fixtures.ts` also gains an `expectedErrors` option for console errors a test provokes on purpose. The fake Supabase sign-in is `e2e/fake-supabase.ts` on port 54321, the dummy `SUPABASE_URL`, not on the backend's port. `dev:ui-check` deletes `data/ui-check-session.json` when it stops, because gitleaks scans git-ignored files and the file holds a signed token.

Found on Supabase, and fixed:

- **Id counters after seeding.** The seed inserts rows with explicit ids, which doesn't advance Postgres's counter, so the first new record collided with a seeded one (`duplicate key value violates unique constraint "deals_pkey"`). `seed.reset` now moves each table's counter past its highest id on Postgres (`seed.sequence_resets`, tested by compiling the statements for Postgres; the effect itself is only proven by running the seed on Supabase).

## Proof

### Backend unit tests (pytest, `backend/tests/`)

`test_auth.py`

- With no token, every route in the API table answers 401, except `GET /api/health`, which answers 200. The routes are listed from the app, so a new route can't miss the check.
- A malformed token, a token signed with another key, an expired token and a token with no `sub` each answer 401.
- A good token reaches the route. The name is `display_name` from its metadata, and the email when there is none.
- A request body or query that names a user (`created_by_name`, `added_by`) changes nothing: the stored name is the token's.

`test_who.py` and the record tests

- Creating an organization, contact, deal or activity records the token's id and name as added and as changed. Updating changes only the changed pair.
- A second person's edit shows the first as `added_by` and themselves as `changed_by`.
- Marking a follow-up done, and moving a deal to another column and to another place in its column, count as changes by that person.
- Moving a deal to Won sets the contact's changed pair to the mover. The deals renumbered by the move keep theirs.
- A person's name in the token changing later leaves the stored name alone.
- Timeline entries carry the activity's `added_by` and `changed_by`. Stage changes carry none.
- The sample data shows "Sample data" as added and changed.

`test_search.py`

- A part of a name finds an organization, a contact and a deal, in any case. "ACME" finds "Acme" and "pac" finds "Pacific Freight".
- Nothing but the name matches: an email, an industry or a note doesn't.
- At most 5 come back in each group, in name order. An empty query returns nothing. `%` and `_` in the query are plain characters.
- A non-ASCII name matches in any case ("émile" finds "Émile").
- The secondary text is right for each kind: industry, organization, organization.
- Signed out, it answers 401.

`test_settings.py`

- A missing `DATABASE_URL` or `SUPABASE_URL` is named in the error.
- The test signing key with a Postgres `DATABASE_URL` refuses to start. With SQLite it starts.

`test_migrations.py`

- Running the migrations on an empty SQLite file creates the same tables and columns as the table definitions, and running them again changes nothing.

`test_static.py`

- `/` and `/deals/3` return the built `index.html`, a file under `/assets` returns itself, and an unknown path under `/api` answers a JSON 404, not the page.

`conftest.py`, `deps` and the rest

- `X-Timezone: Pacific/Auckland` changes "today" for a late deal near midnight. A missing or unknown zone falls back to UTC.
- The existing backend tests all pass unchanged, signed in, and coverage stays at 80% or more.
- `test_seed.py`: the seed refuses on Postgres without confirmation, names the host in the question, and runs when confirmed.

### Frontend unit tests (Vitest, `frontend/src/`)

- `auth/user.test.ts`: the name is `display_name`, then the email.
- `auth/AuthProvider.test.tsx`: a stored session means signed in. No session means signed out. `signIn` calls Supabase with the email and password. A refused session returns to signed out with "Your session has ended. Sign in again.".
- `auth/SignIn.test.tsx`: Email and Password are required. The button is disabled while it signs in. A wrong password shows "Wrong email or password". An unreachable service shows "Can't reach the sign-in service. Check your connection.".
- `api/client.test.ts`: every request carries `Authorization` and `X-Timezone`. A 401 signs the person out. Errors still show the server's `detail`.
- `App.test.tsx`: signed out, any address shows the sign-in screen, and after signing in the person lands on the address they asked for. Signed in, the top bar and pages show.
- `components/TopBar.test.tsx`: the search box on the left and the menu on the right.
- `lib/initials.test.ts`: "Dana Lee" is DL, "Dana Marie Lee" is DL, "Dana" is DA, `ada@example.com` is AD.
- `lib/theme.test.ts`: nothing stored is Light. Each choice is stored and applied. System resolves from `matchMedia` and changes when the device does. Any other stored value is Light.
- `components/UserMenu.test.tsx`: the button is named "Account menu" and shows the initials. The menu shows the name and email, three theme choices with the current one marked, and Sign out. Choosing a theme applies it and keeps the menu open. Sign out signs out. Escape closes it and focus returns to the button.
- `components/AddedBy.test.tsx`: "Added by Dana Lee" alone when the same person changed it, and with "· Last changed by Sam Roy" when not.
- Detail page and `Timeline` tests: the line shows on the three detail pages and on each activity, and not on stage changes.
- `search/useSearch.test.tsx`: nothing is asked before the pause, and an empty box asks nothing.
- `search/SearchBox.test.tsx`: groups appear in the order Organizations, Contacts, Deals, and an empty group is left out. A deal shows its stage chip. Arrow keys cross groups, Enter opens the page and closes the panel, Escape closes it and keeps the text. "No matches" shows when nothing matches. No panel with nothing typed.
- `styles/contrast.test.ts`: the new menu and search tokens meet 4.5:1 in dark mode, and the avatar's Midnight on Sea Green is checked in both. `tokens.test.ts`: no stray colors in the new files.
- `components/Rail.test.tsx`: the rail has the five section links and no toggle.

### End-to-end tests (Playwright Test, installed Chrome, `e2e/`)

Every test starts signed in as Ada Tester with a token signed by the tests' key, unless it says otherwise. None touches Supabase. Each fails on any console error.

`sign-in.spec.ts`

- Signed out, `/`, `/deals` and a deal's page each show the sign-in screen and nothing else. Calling the API without a token answers 401.
- Signing in, from `/deals/…`, lands on that page. A wrong password shows its message. (These two use a small fake Supabase sign-in endpoint on the test backend's port, started by the test, and nothing outside this machine.)
- Signed in, a reload and a restart of the browser context keep the session. "Sign out" in the menu shows the sign-in screen, and a reload stays signed out.
- A token that has expired is sent back to the sign-in screen with "Your session has ended. Sign in again.".

`who.spec.ts`

- A record made in the browser shows "Added by Ada Tester" on its detail page. Created through the API by a token for Sam Roy and edited in the browser, it shows "Added by Sam Roy · Last changed by Ada Tester". Also an organization, a contact and a deal.
- An activity logged on a deal shows who added it in the timeline, and the deal's stage change doesn't.
- A sample-data record shows "Sample data".

`search.spec.ts`

- Typing part of an organization's name, in capitals, shows it under Organizations. Choosing it opens its page. Likewise a contact and a deal.
- One search shows all three groups when a name is shared. The arrow keys and Enter work. Escape closes the panel.
- "zzzz" shows "No matches". The search box works on every page, and the tables' own search boxes still filter only their table.

`theme.spec.ts`

- A fresh browser opens in Light. The icon rail has no toggle.
- Choosing Dark in the menu is kept after a reload and on other pages. Choosing Light and System work the same.
- System follows the device: with Chrome's colour scheme emulated as dark the page is dark, and when it changes to light the page follows without a reload.
- No flash: with Dark stored, the page is dark before the app's script runs, and also with System on a dark device.
- The sign-in screen follows the saved theme, with the signed-out browser.
- Dialogs, the search panel and the menu follow the mode.

The existing end-to-end tests all pass, signed in, and none logs a console error.

### Checks that aren't tests

- `npm run check` passes, and passes again with `.env` renamed away, and with the settings in it, so nothing reaches Supabase either way.
- CI needs no secrets: its workflow is unchanged, and `check:quick` passes with none.
- Every unit test, old and new, runs in under a second (`pytest --durations=10` and Vitest's report).
- The built app runs on this computer the way Render runs it, signed in against Supabase, and every section is used by hand.
- The same on Render's onrender.com address, including the first visit after it has slept.
- The ui-check agent's report on every page and the sign-in screen, in both modes, and the by-eye pass the spec asks for.
- A person tries it once with two real accounts, each adding and editing records.

## Review fixes

- **Row-level security.** `0002_enable_row_level_security.py` turns it on, with no policies, for every table and `alembic_version`, on Postgres only.
- **Sign-ups.** Turned off in Supabase's dashboard, now a setup step in `docs/STATUS.md`. No code.
- **Tokens.** 30 seconds of clock leeway. A failed fetch of the public keys answers 503 (`UnavailableError`), not 401.
- **Who.** `changed_by` is `null` unless a different user id changed the record last (`rules.changed_by_other`).
- **Customers.** Winning a deal leaves a contact who is already a customer unchanged.
- **Nits (second round).** Search shows no results under new text while its own are loading (`keepPreviousData` removed). A missing `SUPABASE_PUBLISHABLE_KEY` stops the backend, naming it. `/docs`, `/redoc` and `/openapi.json` are off. The end-to-end run deletes its database with Node, so it runs on Windows. The Commands list in `running.md` names every script.
