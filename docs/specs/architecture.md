# Spec: Architecture

Part of `docs/spec.md`.

## Backend

- FastAPI app in `backend/`, using SQLAlchemy Core. The data lives in Postgres on Supabase, at `DATABASE_URL`. The tests use their own SQLite databases, which they set themselves. The code works the same on both.
- On start, it runs the database migrations. A new SQLite database also gets the sample data.
- `npm run seed` deletes the data and creates the sample data again, after asking on Postgres.
- It also serves the built frontend, so one service answers for both.
- Tables: `organizations`, `contacts`, `deals`, `activities`, `stage_changes`. Foreign keys are on. An activity has `contact_id` or `deal_id`, never both. Organizations, contacts, deals and activities each have the id and name of the person who added them and who last changed them. Stage changes don't.
- All rules about stages, probabilities, close dates, customer status and deletes live in the backend, with unit tests. Stage changes from editing and from dragging go through one function.

## Authentication

- The browser signs in with Supabase Auth and holds only the publishable key.
- The backend checks the token's signature and expiry against Supabase's public keys on every request except `GET /api/health`, and takes the user's id, name and email from it, allowing 30 seconds of difference between the clocks. A missing or bad token gets 401.
- On Postgres, every table has row-level security on and no policies, so the publishable key can't read or write any of them through Supabase's Data API. Only the backend reaches the data.
- Tests and ui-check give the backend a key of their own in place of Supabase's, and sign tokens with it, so nobody's real password is involved and Supabase isn't reached.

## API

JSON under `/api`. Every route needs a valid token, except `GET /api/health`. The API publishes no `/docs` page or schema.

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
| `GET /api/search?q=` | Up to 5 organizations, 5 contacts and 5 deals whose name contains `q`, ignoring case |
| `GET /api/dashboard` | Every figure, chart series and list on the dashboard |

Errors return a JSON `detail` with a message in English: 400 for invalid input or a broken rule, 401 for a missing or bad token, 404 for a record that doesn't exist, 409 for a refused delete, 503 when Supabase's public keys can't be fetched (the person stays signed in). Each error also carries a `code` and the `values` its message mentions, such as a name or a count, so the frontend can write the message in the chosen language. It shows `detail` as it is only for a code it doesn't know.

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

Colors are CSS custom properties in one file, with a second set of values for dark mode; Recharts reads them too. The choice of Light, Dark or System is kept in `localStorage`, and the mode is set on the page before React starts, so there is no flash. The sign-in session is kept in the browser by Supabase's sign-in client. Dark mode needs no extra library.

Every piece of text the frontend shows is in a catalog, one per language, with English as the reference. The chosen language is kept in `localStorage`, and it and the page's `lang` attribute are set before React starts, so there is no flash of English. Numbers, dates and money are written with the browser's `Intl`, for the language's own variety. Words such as "2 hours ago" and "Yesterday" are in the catalogs, with a form for one and for many. The backend sends no translated text.

The pipeline updates its own data at once when a card is dropped (an optimistic update), then saves. A drop first cancels any refresh of the board still under way, so the refresh can't put the card back.
