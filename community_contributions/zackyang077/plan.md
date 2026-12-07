# Accountable MVP implementation plan

## Files that change

The application, package manifests and test suites are new. The proposed paths group work by the behavior it owns.

| Path | Planned change |
| --- | --- |
| `package.json`, `package-lock.json`, `frontend/package.json` | Define the npm workspace, pin dependencies and expose `npm run dev`, `npm run seed` and `npm test` at the root. |
| `pyproject.toml`, `uv.lock` | Pin the Python 3.12 API and test dependencies for uv. |
| `backend/main.py`, `backend/db.py`, `backend/seed.py` | Expose the local FastAPI JSON API, define the SQLite schema with SQLAlchemy Core and provide first-run and explicit-reset entry points. |
| `backend/records.py`, `backend/deals.py`, `backend/activities.py`, `backend/dashboard.py` | Own record validation and deletion, deal transitions and ordering, activity history and reporting. Share the open-pipeline calculation between the board and dashboard. |
| `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/src/` | Add the React entry point, navigation, API client, shared tables and forms, five section pages and record detail views. Bundle styles and licensed fonts locally. Use TanStack Table, dnd-kit and Recharts. |
| `backend/tests/`, `frontend/src/**/*.test.*`, `playwright.config.ts`, `e2e/` | Add pytest, Vitest and Chrome browser coverage, with disposable databases and app startup managed by the test harness. |
| `docs/STATUS.md` | Record completed phases and verification. Document one-time setup, the loopback browser address, startup and the effect of resetting saved data. |

## Order of work

1. **Start a populated app locally.** Set up the npm workspace and uv project. Start Vite and FastAPI together on loopback with one cross-platform command. Define organizations, contacts, deals with column positions, activities with one owner, and dated stage history. Seed a new database with all statuses and stages, historical wins and losses, future and late deals, and follow-ups relative to the seed day. Add the explicit reset command. Prove that restarting preserves a saved edit and an emptied table. Establish an isolated database path for tests here.
2. **Implement the sales rules in the API.** Add record and relationship validation, deletion impact and a final link check at deletion. Implement one deal-write path for creation, form edits and board moves. Record the starting stage, apply stage probabilities and close dates, and save each move with its positions and history in one transaction. Add activity logging, editing, deletion and follow-up completion. Exercise these rules with pytest before wiring the screens to them.
3. **Complete the record workflows.** Build the light desktop shell and the Organizations, Contacts and Deals tables. Add search, sorting, status filtering, linked details, forms and deletion dialogs. A blocked organization deletion must link to every remaining blocker. Add contact and deal timelines with editable logged activities and read-only stage events. Check a name-and-phone lead and a deal with a required organization through creation, later linking and deletion.
4. **Build the six-column pipeline.** Support adding a card at the bottom of a chosen stage and dropping before, between or after cards, including in an empty column. A stage edit in the form appends to the destination. Show the Late label, card ID and deal fields, each column's face and weighted value, and the board's open totals. Reflect a drop immediately, restore saved order and totals on failure, and refresh affected views after success.
5. **Build the dashboard from saved records.** Put overdue, today's and later follow-ups first, sorted earliest first within each group. Link each task to its contact or deal. For a deal, show its main contact when known and its organization otherwise. Add a Mark done action. Pair monthly won revenue (line) with win count (bars) on the same month axis. Add open totals, the six-stage reached-value funnel and the newest-first activity feed. Verify a newly won deal and a completed follow-up from the dashboard.
6. **Verify the packaged experience.** Run all suites through `npm test`. Exercise the documented setup and offline start on macOS, Linux and Windows. Walk through the five sections in Chrome at laptop and desktop widths, compare them with the written spec and brand guide, and record results in `docs/STATUS.md`.

## Risks

| Risk | Implementation decision and check |
| --- | --- |
| A move can leave the list, board and history disagreeing. | Commit the stage, probability, close date, affected positions and one history event together. Reordering in the same stage changes only positions. Force a failed move and compare both columns with their saved state. |
| Deletion can remove more than the dialog showed. | Return all blocking contacts and deals for an organization and recheck when deletion is submitted. For contact or deal deletion, show the affected links, timeline and follow-ups before applying all changes together. |
| Dashboard numbers can look plausible while being wrong. | Use local calendar dates, integer cents and the deal's actual close month. Round weighted value after summing. Derive funnel bars from distinct deal/stage pairs and current deal values. Check date boundaries and hand-calculated totals. |
| Startup, reset and tests could overwrite the salesperson's work. | Distinguish a new database from an existing empty one. Seed only on first creation or explicit reset. Point browser servers and reset tests at disposable SQLite files. Bundle chart code and fonts and verify with external requests blocked. |

The plan uses the spec's four proposed defaults for funnel membership, stage probabilities, Lost reopening and linked-record deletion. The status document lists three mockups. Use the layout in `docs/spec.md` and the visual rules in `docs/BRAND.md` as the design references.

## Proof

**Backend unit tests · pytest**

- **Records and deletion.** Save a minimal lead and a deal without a main contact. Reject a deal missing its organization, a negative value, an out-of-range probability and an activity with zero or two owners. Test organization blockers with a contact alone, a deal alone, both, and a link added after preview. Deleting a contact clears its deals' main-contact links. Deleting either owner removes its own timeline and follow-ups while preserving unrelated records.
- **Deal lifecycle.** Check New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100% and Lost 0%. Keep an open override on ordinary edits and reorders, reset it on stage change and enforce the closed percentages. Cover direct creation in Won or Lost, Lost reopening and closing again, Won reordering and rejected exits. Assert expected and actual dates, exact card order, one event per change and full transaction rollback on failure.
- **Tasks and reporting.** Fix the local clock around midnight and month boundaries. Assert follow-up grouping, ordering, completion and Late only for past-due open deals. Check open-only and per-column totals with fractional cents, zero months between wins, and funnel values for a deal that starts mid-pipeline, skips a stage, revisits one and changes value. Check seeded examples and first-run versus explicit-reset behavior.

**Frontend unit tests · Vitest**

- Cover case-insensitive search across displayed fields and related names, search combined with contact status, and ascending/descending text, numeric and date sorting. Exercise form defaults, validation, retained inputs on failed saves, linked deletion blockers and cancellation.
- Cover card insertion at each drop position, Late labels, Won controls, immediate total updates and restoration after a rejected drop. Check task groups, main-contact fallback to organization, empty states and labeled charts with aligned months and USD units.

**End-to-end tests · Playwright Test with installed Google Chrome**

| Journey | Observable result |
| --- | --- |
| Start, persist and reset offline | With dependencies installed and external requests blocked, start both servers, visit all five sections and see seeded records, local fonts and charts. Save an edit, refresh and restart against the same test database. The edit survives. Run `npm run seed` on that database and verify the examples return. |
| Manage linked records | Add, search, sort, edit and delete from all three tables. Filter a minimal lead by status, link its organization, then assign it to a deal as main contact. Follow the detail links both ways. Cancel a deletion, check both organization blockers, clear one at a time, then confirm deletion. |
| Work the follow-up list | Log a call on a contact and a note on a deal. Change and clear a follow-up date, advance the local day through Later, Due today and Overdue, then mark a task done. It disappears immediately and its activity remains in the timeline. Delete a logged activity and check the newest-first timeline and dashboard feed. |
| Move deals and reconcile totals | Use real drag gestures within and across columns, between cards and into an empty column. Check order after refresh, manual and default probabilities, Late in both views, one read-only stage event and matching board/dashboard totals. Add in a column, move via the form and reopen Lost. Reorder within Won and verify that both the board and form block a move out of Won. Check the funnel after a skip and revisit. |
| Close a sale across months | A USD 10,000 deal expected in November closes in December. Both dates remain visible, December gains one win and USD 10,000, and the deal leaves open totals. Create a new deal for January negotiations and verify December still counts the sale once. |

The root test command must start its own browser-test servers, isolate saved data and fail if any suite fails. Finish with a salesperson's walkthrough in real Chrome. Inspect every screen by eye for readability, brand colors, USD and date labels, chart alignment and board scrolling, and check that the browser console stays free of errors.
