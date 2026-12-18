# Plan: dark mode

How to build what `docs/changes/dark-mode/intent.md` asks for and `docs/spec.md` describes (see "Light and dark mode", "Dark mode" and "Contrast"). The spec is the authority on behavior. This plan says where things go, in what order, what could go wrong, and how we prove it works.

The approach: every color becomes a CSS custom property in `tokens.css`. Light mode keeps today's values in `:root`; dark mode gives the same tokens new values under `:root[data-theme='dark']`. A small script in `index.html` sets `data-theme` from `localStorage` before anything paints, and a toggle in the rail flips it. No new dependencies and no backend change.

## Files that change

### Frontend (`frontend/`)

| File | Change |
| --- | --- |
| `index.html` | A short inline script in `<head>` that sets `data-theme` on `<html>` from `localStorage` (`accountable-theme`), defaulting to `light`. `<link>` tags for `tokens.css` and `global.css`, so the page color is right on first paint, even in Vite's dev server |
| `src/main.tsx` | Drop the two CSS imports (now in `index.html`). The `Toaster` reads its colors from tokens instead of `var(--midnight)` and `#fff` |
| `src/styles/tokens.css` | New semantic tokens for every color now written elsewhere (listed below). `color-scheme: light` in `:root`. A `:root[data-theme='dark']` block giving dark values and `color-scheme: dark`, so native date pickers and scrollbars follow |
| `src/styles/global.css` | Replace `#fff` and literal colors with tokens: panels, dialogs, menus, inputs, Delete button, chips on Cerulean and Raspberry |
| `src/components/DataTable.css`, `Timeline.css`, `Picker.css`, `Rail.css` | Replace literal colors with tokens |
| `src/pipeline/pipeline.css`, `src/dashboard/dashboard.css` | Replace literal colors and `rgba(...)` with tokens |
| `src/lib/stages.ts` | Remove `HEX` and `STAGE_HEX`. Stage and status colors stay as `var(--…)` strings; Negotiation uses `var(--stage-negotiation)`, Cerulean and Raspberry fills use their fill tokens, white text uses `var(--on-fill)` |
| `src/components/ProbabilityRing.tsx` | Track and text from tokens |
| `src/dashboard/RevenueChart.tsx`, `WonLostChart.tsx`, `Funnel.tsx`, `SummaryBand.tsx`, `chartParts.tsx` | Read `var(--…)` tokens instead of `HEX` and `STAGE_HEX`: line, area fill, bars, grid, cursor, axis labels, funnel bands and text |
| `src/pipeline/DealCard.tsx`, `src/pages/Pipeline.tsx` | Stage colors from `STAGE[stage].color` instead of `STAGE_HEX` |
| `src/lib/theme.ts` (new) | `readTheme()`, `applyTheme(theme)`: reads and writes `localStorage` and `data-theme`. The one place that knows the storage key, apart from the inline script |
| `src/components/ThemeToggle.tsx` (new) | Icon button: Lucide `Moon` in light mode, `Sun` in dark mode, named "Switch to dark mode" or "Switch to light mode" |
| `src/components/Rail.tsx` | Puts `ThemeToggle` at the bottom of the rail |
| `src/components/ProbabilityRing.test.tsx` | Pass a `var(--…)` color instead of a hex value |
| `src/lib/theme.test.ts`, `src/components/ThemeToggle.test.tsx`, `src/styles/contrast.test.ts`, `src/styles/tokens.test.ts` (new) | Listed under Proof |
| `src/components/Rail.test.tsx` | Adds a check that the toggle is in the rail |

New tokens, each with a light value equal to what's used today:

| Token | Light (today's value) | Dark |
| --- | --- | --- |
| `--on-fill` | `#fff` | `#fff` |
| `--cerulean-fill`, `--raspberry-fill` | Cerulean, Raspberry | Deeper shades, so white text meets 4.5:1 |
| `--stage-negotiation` | Midnight | A lighter Midnight, still with white text |
| `--link`, `--focus` | Cerulean | Cerulean, lightened if it misses the rule on `#04232E` (it's 4.13:1 today) |
| `--row-hover` | `#e6eef0` | A dark tint |
| `--on-band-hover`, `--on-band-active` | The two Sea Mist `rgba` tints on the rail and stage strip | Same |
| `--drop-target` | The Cerulean `rgba` tint on pipeline columns | A dark tint |
| `--chart-cursor` | The Sea Mist `rgba` tint on the bar chart | A dark tint |
| `--toast-bg`, `--toast-ink` | Midnight, `#fff` | Panel-on-dark values |

Existing tokens that get dark values: `--page` (`#04232E`), `--panel` (black), `--ink` (Sea Mist), `--muted` (a dimmer Sea Mist), `--faint`, `--sea-green-text`, `--marigold-text`, `--raspberry-text` (lighter shades), `--late-tint`, `--overlay`, `--shadow` and `--shadow-lift` (none). `--midnight` keeps its value in both modes, since the rail and bands stay Midnight; the plan audits every use of it so text on panels uses `--ink`, not `--midnight`.

### Docs and e2e

| File | Change |
| --- | --- |
| `e2e/theme.spec.ts` (new) | Listed under Proof |
| `docs/changes/dark-mode/dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` (new) | The screenshots the intent asks for |
| `docs/STATUS.md` | Dark mode done |

## Order of work

Each phase ends with `npm run check:quick` passing; the last ends with `npm run check`.

### Phase 0: Baseline of light mode

1. `npm run seed`, then take light-mode screenshots at 1440×900 of every page: dashboard, the three tables, the three detail pages, the pipeline, an open dialog, an open actions menu and a toast. Saved in the scratchpad, not committed. These are the reference for "light mode looks exactly as it does today".

### Phase 1: Every color in one place, light mode unchanged

1. Add `src/styles/tokens.test.ts` first and watch it fail on today's stray colors.
2. Add the new tokens to `:root` with today's values.
3. Replace every literal color in the CSS files, `main.tsx` and the components with a token. Remove `HEX` and `STAGE_HEX`.
4. Check that the charts, funnel and probability rings take `var(--…)` in SVG (see Risks).
5. Retake the Phase 0 screenshots and diff them pixel by pixel: no difference allowed.

### Phase 2: The switch

1. `src/lib/theme.ts` with its unit test.
2. `index.html`: the inline script and the two stylesheet links; remove the imports from `main.tsx`.
3. `ThemeToggle` with its unit test, placed at the bottom of the rail.
4. A first `:root[data-theme='dark']` block with just `--page`, `--panel`, `--ink` and `color-scheme`, enough to see it switch.
5. `e2e/theme.spec.ts`.
6. Retake the light screenshots and diff them, masking the toggle: no other difference allowed.

### Phase 3: Dark colors

1. Add `src/styles/contrast.test.ts` with every dark text and background pair, and watch it fail.
2. Fill in the whole dark block, picking values by eye against the brand skill, until the test passes.
3. Use every section in dark mode in Chrome: tables, detail pages, forms and pickers, menus, delete dialogs, toasts, timelines, the dashboard's charts and tooltips, the pipeline (including dragging, late cards and the keyboard), native date pickers, scrollbars. Fix what looks wrong in the tokens, never in a component.
4. Check the Midnight bands still stand out on the `#04232E` page.

### Phase 4: Finish

1. `npm run seed`, then save the four screenshots to `docs/changes/dark-mode/`.
2. Update `docs/STATUS.md`.
3. `npm run check` passes.

## Risks

- **CSS variables in SVG.** Recharts and the funnel set `fill` and `stroke` as SVG attributes. Chrome resolves `var(--…)` in presentation attributes, but this has to be proved in Phase 1 by the pixel diff. If any part doesn't take it, pass the color through `style` instead. Reading computed colors in JavaScript and re-rendering on switch is the last resort.
- **Light mode shifts by a pixel.** Moving colors into tokens could change one by accident, such as a mistyped hex or an `rgba` that doesn't match. The Phase 0 baseline and pixel diff catch this.
- **`--midnight` means two things today:** text on light panels and the band color. In dark mode the bands stay Midnight but text must become Sea Mist. Every use of `--midnight` is checked in Phase 1; text uses `--ink`.
- **A flash of light mode on load.** Vite's dev server injects CSS from JavaScript, so the page paints unstyled before the app runs. Linking the stylesheets from `index.html` and setting `data-theme` in an inline script fixes it; an end-to-end test proves the page is dark before the app's script runs.
- **The storage key lives in two places,** the inline script and `theme.ts`. The end-to-end tests cover both, so a mismatch fails.
- **The contrast test checks token pairs, not every rendered pair.** A component that puts a token on the wrong background slips through. The by-eye pass in Phase 3 covers that.
- **Third-party parts.** `sonner` styles its toasts from props, `cmdk` and Radix are unstyled but render in portals, and native date pickers and scrollbars follow `color-scheme`. Each gets checked by eye in dark mode.
- **No dark mockup.** The by-eye check compares with the brand skill and the spec only.

## Proof

### Frontend unit tests (Vitest, `frontend/src/`)

`src/lib/theme.test.ts`

- `readTheme()` returns `light` when nothing is stored.
- It returns `dark` when `dark` is stored, and `light` for any other stored value.
- `applyTheme('dark')` sets `data-theme="dark"` on `<html>` and stores `dark`; `applyTheme('light')` sets and stores `light`.

`src/components/ThemeToggle.test.tsx`

- In light mode it's a button named "Switch to dark mode".
- Clicking it switches to dark mode: `data-theme` is `dark`, `dark` is stored, and the button is now named "Switch to light mode".
- Clicking again switches back to light.
- It starts in dark mode when `data-theme` is already `dark`.

`src/components/Rail.test.tsx`

- The rail contains the toggle, after the five section links.

`src/styles/contrast.test.ts`

- The contrast function gives 21:1 for black on white and 3.96:1 for Cerulean on white, so the math is right.
- In dark mode, each pair meets its minimum, reading the values from `tokens.css`:
  - 4.5:1: `--ink` and `--muted` on `--page` and on `--panel`; `--sea-green-text`, `--marigold-text` and `--raspberry-text` on `--panel`; `--link` on `--page` and `--panel`; `--on-fill` on `--cerulean-fill`, `--raspberry-fill`, `--stage-negotiation` and `--midnight`; `--midnight` on Sea Green, Marigold, Coral and Sea Mist chips; Sea Mist on `--midnight` bands; `--raspberry-text` on `--late-tint` over `--panel`; `--toast-ink` on `--toast-bg`.
  - 3:1: `--focus` on `--page` and `--panel`; `--stage-negotiation` on `--panel`, for rings, dots and funnel bands.

`src/styles/tokens.test.ts`

- No `.css`, `.ts` or `.tsx` file under `src/`, apart from `tokens.css` and tests, contains a hex color, `rgb(`, `rgba(`, `hsl(` or `hsla(`.
- The dark block sets no token that `:root` doesn't define.

`src/components/ProbabilityRing.test.tsx`

- The existing tests, with a `var(--…)` color.

Every existing unit test still passes, and coverage stays at 80% or more.

### End-to-end tests (Playwright Test, `e2e/theme.spec.ts`, installed Chrome)

- **Light by default:** a fresh browser opens the dashboard in light mode: `data-theme` is `light`, the page background is `#F0F4F5`, and the rail shows "Switch to dark mode".
- **Switching to dark is kept:** click the toggle; the page background becomes `#04232E` and panels black. Reload: still dark. Go to the pipeline: still dark, and the toggle reads "Switch to light mode".
- **Switching back is kept:** from dark, click the toggle, reload: light again.
- **No flash:** with dark stored, reload while `src/main.tsx` is served empty; `<html>` already has `data-theme="dark"` and the `#04232E` background, so the mode is set before the app runs.
- **Dialogs follow:** in dark mode, open "New deal"; the dialog's background is black and its text Sea Mist.

Every existing end-to-end test still passes, in light mode, and none of them logs a console error.

### Checks that aren't tests

- The light-mode pixel diff against the Phase 0 baseline: none at all after Phase 1, none outside the toggle after Phase 2.
- The by-eye pass over every section in both modes, with the console checked.
- The four screenshots saved in `docs/changes/dark-mode/`.
- `npm run check` passes.
