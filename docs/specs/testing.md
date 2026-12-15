# Spec: Testing

Part of `docs/spec.md`.

- **Backend unit tests:** the stage-change rules, probability defaults and hand-set probabilities, close date on Won and Lost, customer status on Won, every delete rule, late and overdue logic, every dashboard figure against known data, the timelines' contents, the limits on input, and that data survives a restart.
- **Frontend unit tests:** money and date formatting (run west of UTC), table search and sort, pickers, form errors, delete messages, funnel geometry, the pipeline's column totals after a move, and every dark-mode text and background pair against the contrast rule.
- **End-to-end tests:** everything a salesperson does in a browser: landing on the dashboard with data, adding, searching, sorting, editing and deleting in each table, the status filter, the detail pages' links, dragging cards between and within columns and refreshing, a failed or overlapping move, adding a deal in a column, logging an activity and a follow-up and marking it done, the dashboard changing after a deal is won, the keyboard, and switching to dark mode and back, with the choice kept after a reload. Each also fails on any error in the browser console.
- **By eye:** before a change is called done, someone uses every section it touches in a real browser, in both modes, the way a salesperson would, compares it with the mockup and the brand, and checks the console. Passing tests is necessary, but it isn't enough.
