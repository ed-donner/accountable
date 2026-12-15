# Spec: Architecture

Part of `docs/spec.md`.

## Backend

- FastAPI app in `backend/`, using SQLAlchemy Core with a SQLite file. The file's path comes from the `ACCOUNTABLE_DB` environment variable, by default `data/accountable.db` (git-ignored). The tests set their own path.
- On start, it creates the tables and the sample data if the database is new.
- `npm run seed` deletes the data and creates the sample data again.
- Tables: `organizations`, `contacts`, `deals`, `activities`, `stage_changes`. Foreign keys are on. An activity has `contact_id` or `deal_id`, never both.
- All rules about stages, probabilities, close dates, customer status and deletes live in the backend, with unit tests. Stage changes from editing and from dragging go through one function.

## API

JSON under `/api`.

| Method and path | Does |
| --- | --- |
| `GET /api/health` | Reports that the API is up |
| `GET /api/organizations` | List, with contact count, open deal count and open value |
| `POST /api/organizations` | Create |
| `GET /api/organizations/{id}` | One, with its contacts and deals |
| `PUT /api/organizations/{id}` | Update |
| `DELETE /api/organizations/{id}` | Delete; 409 with a message if it has deals |
| `GET /api/contacts?status=` | `{items, counts}`: the list, optionally by status, with organization names, and the count for every status so the filter can show them all |
| `POST`, `GET`, `PUT`, `DELETE /api/contacts/{id}` | As above; `GET` includes organization, deals and counts for the delete message |
| `GET /api/contacts/{id}/timeline` | Contact timeline |
| `GET /api/deals` | List, with organization and contact names, expected revenue and late flag |
| `POST`, `GET`, `PUT`, `DELETE /api/deals/{id}` | As above; `PUT` applies the stage-change rules |
| `POST /api/deals/{id}/move` | Body `{stage, position}`: moves the card, applies the stage-change rules if the stage changed, renumbers both columns |
| `GET /api/deals/{id}/timeline` | Deal timeline |
| `POST /api/activities` | Create, on a contact or a deal |
| `PUT /api/activities/{id}`, `DELETE /api/activities/{id}` | Update (including marking done), delete |
| `GET /api/dashboard` | Every figure, chart series and list on the dashboard |

Errors return a JSON `detail` with a message the frontend can show as it is: 400 for invalid input or a broken rule, 404 for a record that doesn't exist, 409 for a refused delete.

## Frontend

React with TypeScript and Vite, in `frontend/`. Vite's dev server sends `/api` to the backend, on the port in `API_PORT` (default 8000). Libraries:

| Need | Library |
| --- | --- |
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables, search and sorting | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (with keyboard support) |
| Dialogs, menus, popovers | Radix UI primitives |
| Type-to-search pickers | cmdk, in a Radix popover |
| Short confirmations (toasts) | sonner |
| Icons | Lucide |
| Fonts | Fontsource |

Colors are CSS custom properties in one file, with a second set of values for dark mode; Recharts reads them too. The mode is kept in `localStorage` and set on the page before React starts, so there is no flash. Dark mode needs no extra library.

The pipeline updates its own data at once when a card is dropped (an optimistic update), then saves. A drop first cancels any refresh of the board still under way, so the refresh can't put the card back.
