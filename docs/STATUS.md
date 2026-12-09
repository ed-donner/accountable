# Status

The MVP is being built in phases, following `docs/plan.md`.

## Done

- `docs/intent.md`: the MVP intent, with open points settled by interviewing the product owner.
- `docs/spec.md`: requirements and design for the MVP.
- Design direction chosen from three clickable mockups: the Midnight navigation rail with the pipeline strip first on the dashboard, plain type with no italics. `docs/spec.md` §5 records it.
- `docs/plan.md`: files, order of work, risks, and seven phases with the tests that prove each.
- Phase 1, project skeleton: npm workspace and scripts, uv project, FastAPI with `/api/meta`, Vite + React app with brand tokens, bundled fonts and the navigation rail; pytest, Vitest and Playwright wired into `npm test`.

- Phase 2, database and sample data: four SQLAlchemy Core tables, a new database is created and seeded on startup, `npm run seed` resets to the sample data (50 organizations, 150 contacts, 100 deals, 400 notes, calls and emails plus the matching stage and status entries).

- Phase 3, organizations, contacts and deals: CRUD API with validation, the stage rule (R31–R34) on deal edits, explicit deletes with impact counts; tables with search, sort and paging kept in the URL, forms with searchable selects, delete confirmations that state the effect, and detail pages with linked records.

- Phase 4, activities and timelines: log, edit and delete notes, calls and emails with follow-ups; a deal's activities also go to its main contact; contact, deal and merged organization timelines; stage and status entries are fixed; a stage selector on the deal page.

- Phase 5, pipeline board: six columns with dnd-kit, drag between and within columns by mouse or keyboard (Left/Right between columns), order kept after a reload, optimistic totals with rollback, "Add deal" per column.

- Phase 6, dashboard: `GET /api/dashboard` (KPIs, 12 months of revenue and won/lost, funnel, stage strip, follow-ups, recent activity); the screen per spec §5.5 with Recharts, a hidden table behind each chart, follow-ups that can be ticked done, every section refreshed after any change.

## Next

Phase 7 of `docs/plan.md`: the end-to-end journey, layout checks, polish and a manual pass.
