# Accountable status

The local CRM implements the five MVP sections. Organizations, contacts, deals, activities, follow-ups, and pipeline order are saved in SQLite. Dashboard figures and pipeline changes use the same sales rules. The Dashboard and Pipeline follow the [Follow-up Desk mockup](mockups/follow-up-desk.html).

Record IDs now stay retired after deletion or a sample reset. Existing records keep their IDs when the app upgrades the database. Pipeline columns accept drops across their full width and at the footer. Activity forms reject nonexistent local times during daylight-saving changes and preserve the recorded occurrence of a repeated hour when editing other fields.

## First-time setup

Install Node.js 24 or later with npm, uv, and desktop Google Chrome. Run the setup commands from the repository root while connected to the internet.

```sh
uv python install 3.12
uv sync --locked
npm ci
```

In Windows PowerShell, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

## Start Accountable

```sh
npm run dev
```

Open [Accountable](http://127.0.0.1:5173) in Chrome. The API listens on port 8000. Both services use the installed dependencies, bundled fonts, and loopback connections, so you can start and use the app offline after setup. Press Ctrl+C to stop both services.

The first launch creates `accountable.db` at the repository root and adds sample records. Later launches preserve the current records, including an empty database. Set `ACCOUNTABLE_DB_PATH` before starting the app to use a different SQLite file.

## Run the tests

```sh
npm test
```

The command runs the full pytest, Vitest, and Playwright suites. It runs all three suites even when one fails and returns a nonzero exit code if any suite fails. Browser tests start their own services with installed Google Chrome, available loopback ports, and a fresh database for each scenario. The test databases are separate from `accountable.db`.

## Reset to the sample data

```sh
npm run seed
```

This replaces all organizations, contacts, deals, histories, activities, and follow-ups in the selected database with fresh sample records. Use this command only when you want to discard your current records.

## Verification

On Windows, the frontend build and all 54 automated tests passed. The headed Chrome walkthrough used a loopback-only connection and a separate database. It covered all five sections, a keyboard move to Won, logging an activity, and completing its follow-up. The browser console showed no errors. The reset command restored the sample records in the walkthrough database.

Three separate `npm test` runs each introduced one temporary failure in pytest, Vitest, or Playwright. Each run completed all three suites and exited with code 1.

Playwright compared the live Dashboard and Pipeline with Follow-up Desk in desktop Chrome at 1440 × 900 and 1090 × 850. The Dashboard panels now align across columns, with compact follow-up dates and a clearer chart. The Pipeline shows open and total deal counts above compact stage cards. The walkthrough checks panel alignment and confirms that the laptop board scrolls to Lost without horizontal page overflow.
