# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- **Contrast:** spec.md gains a WCAG AA rule for dark mode: 4.5:1 for normal text, 3:1 for large text and icons. A unit test checks the dark color tokens against it. Light mode keeps today's colors, which fall short of AA in a few places; fixing that is a separate change.
- **Surfaces:** as in the brand: page background `#04232E`, black panels and cards.
- **Midnight in dark mode:** the Midnight bands (dashboard summary, pipeline stage strip) stay Midnight `#073B4C`, so they still stand apart from the page and the panels. Negotiation's chips, dots, rings and funnel band use a lighter Midnight tint, so they don't vanish on black.
- **Toggle:** a sun/moon icon button at the bottom of the icon rail, so it's on every page. The choice is kept in the browser's localStorage, with no backend change.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.
- Saving the choice in the database.
- Bringing light mode up to WCAG AA.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
