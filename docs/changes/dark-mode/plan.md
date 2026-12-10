# Plan: dark mode

How the change in `intent.md` gets built, so the product matches `docs/spec.md` (R5, R7–R9, §5.1, §5.3, §5.4, §7).

The approach: first prove light mode as it is today with screenshots, then move every color into tokens without changing light mode, then add the dark values, and only then the toggle. Each phase ends with `npm run check` passing.

No new dependencies. The mode is a few lines of state on `localStorage`, `useSyncExternalStore` from React, and the Moon and Sun icons from Lucide React, which the app already uses. Sonner and Recharts already take their colors from props and CSS variables.

## Files that change

### Frontend

| File | Change |
|---|---|
| `frontend/index.html` | A small inline script in `<head>` reads `accountable-theme` from `localStorage` and sets `data-theme="dark"` on `<html>` before the first paint (R8). It accepts only `dark`; anything else, or no `localStorage`, means light. |
| `frontend/src/theme/tokens.css` | Every color the app uses becomes a token here. Light values stay exactly as they are under `:root`, and a new `:root[data-theme='dark']` block holds the dark values and `color-scheme: dark`. New tokens replace the raw colors now in `global.css` and the components, for example `--line` (input and button outlines, Midnight at 20%), `--panel-translucent` (closed strip cards), `--shadow-lift` (hover and drag shadows), `--primary-tint` (active rail item, Won column), `--alert-tint` and `--secondary-tint` (follow-up cards), `--stage-new` … `--stage-lost` and `--on-dark` (white text on Cerulean and Raspberry), `--chart-grid`, `--chart-cursor`, and `--toast-bg`, `--toast-text` and `--toast-border`. |
| `frontend/src/theme/global.css` | About 35 raw colors (`#fff` and `rgba(7, 59, 76, …)` and similar) replaced by tokens. New rules for the toggle at the foot of the rail, including the row layout below 860 px. No `[data-theme]` selectors here: only `tokens.css` knows about modes. |
| `frontend/src/theme/mode.ts` (new) | The mode's state: `readMode()`, `setMode(mode)` (writes `localStorage`, sets `data-theme` on `<html>`, tells subscribers) and a `useMode()` hook built on `useSyncExternalStore`. The storage key and the accepted values live here, once. |
| `frontend/src/components/ModeToggle.tsx` (new) | The rail button: Moon icon and "Dark" in light mode, Sun icon and "Light" in dark mode; accessible name "Switch to dark mode" or "Switch to light mode" (§5.3). |
| `frontend/src/components/Rail.tsx` | Renders `ModeToggle` at the foot of the rail. |
| `frontend/src/lib/stages.ts` | Stage and status colors become `var(--stage-…)` and `var(--on-dark)`/`var(--ink)` references instead of hex values, so badges, board column headers and the funnel follow the mode. |
| `frontend/src/pages/dashboard/Figures.tsx`, `WonLost.tsx` | Chart colors (line, bars, grid, ticks, cursor, dot outlines) read from tokens instead of hex and `rgba` values. |
| `frontend/src/pages/dashboard/FollowUps.tsx` | The inline `var(--bg)` badge style moves to a class. |
| `frontend/src/pages/DealPage.tsx` | The stage selector's inline white background and Midnight outline move to a class that uses tokens. |
| `frontend/src/App.tsx` | The `Toaster` gets its colors from the toast tokens (Sonner's `--normal-bg`, `--normal-text` and `--normal-border` variables, set from `--toast-bg`, `--toast-text`, `--toast-border` through its `style` prop). |

### Backend

| File | Change |
|---|---|
| `backend/accountable/config.py` | `now()` also honours an `ACCOUNTABLE_TODAY` environment variable (`YYYY-MM-DD`), so the end-to-end servers can run on a fixed date. Without it nothing changes. This is what makes light-mode screenshots repeatable on any day (see Risks). |

### Tests

| File | Change |
|---|---|
| `frontend/src/theme/contrast.test.ts` | Reads both blocks of `tokens.css` and checks both modes (see Proof). |
| `frontend/src/theme/tokens.test.ts` (new) | No raw color outside `tokens.css`; every dark token has a light one and the reverse. |
| `frontend/src/theme/mode.test.ts` (new) | The mode's state and storage. |
| `frontend/src/components/ModeToggle.test.tsx` (new), `Rail.test.tsx` | The toggle and its place in the rail. |
| `frontend/src/lib/stages.test.ts` | Expects token references instead of hex values. |
| `backend/accountable/tests/test_config.py` (new, or the existing config tests) | `ACCOUNTABLE_TODAY`. |
| `playwright.config.ts` | Sets `ACCOUNTABLE_TODAY` for the test servers. Adds a `light-screenshots` project that runs first, on the freshly seeded database, with the other specs depending on it. |
| `e2e/light-screenshots.spec.ts` (new) and its committed baselines in `e2e/light-screenshots.spec.ts-snapshots/` | Proves light mode is unchanged (R9). |
| `e2e/dark-mode.spec.ts` (new) | Proves the toggle and that it is remembered (R7, R8). |

### Docs

| File | Change |
|---|---|
| `docs/spec.md` | Already describes the product with dark mode, including two corrections found while planning: toasts use the toast tokens, whose light values are Sonner's current ones, so light toasts don't change (§5.1, §5.4); and the end-to-end servers run on a fixed date, `ACCOUNTABLE_TODAY` (§1, §7). Updated again only if building the change turns up something new. |
| `docs/changes/dark-mode/*.png` | Screenshots of the dashboard and the pipeline in both modes. |
| `docs/STATUS.md` | Each phase as it's done. |

## Order of work

### Phase 0: prove light mode as it is today

Nothing visible changes in this phase. It has to come before any styling change, because the baselines must show the app as it was.

1. `ACCOUNTABLE_TODAY` in `config.py`, with its unit test.
2. `playwright.config.ts`: the fixed date for the test servers and the `light-screenshots` project that runs first.
3. `e2e/light-screenshots.spec.ts`: at 1440 × 900, with the browser clock fixed to the same date, full-page screenshots of the dashboard, the pipeline, the Contacts table, a deal page and the "Add deal" dialog. It masks the toggle's place at the foot of the rail (the toggle doesn't exist yet, so the mask matches nothing for now) and turns animations off.
4. Generate the Mac baselines locally, push, and take the Linux baselines from the CI run's report (Playwright writes the missing ones as the actual images). Commit both sets.
5. `npm run check` passes with the new spec and baselines.

### Phase 1: every color in one place, light mode unchanged

1. Add the new tokens to `tokens.css` with light values equal to the colors they replace.
2. Replace every raw color in `global.css`, `stages.ts`, the two charts, `FollowUps.tsx`, `DealPage.tsx` and the `Toaster` with tokens.
3. Add `tokens.test.ts`, which fails on any raw color left outside `tokens.css`.
4. The light-mode screenshots still match, which proves this was a pure refactor. Check by eye in the browser that the charts still draw their colors (see Risks).

### Phase 2: the dark values

1. Add `:root[data-theme='dark']` to `tokens.css`, with the values in spec §5.1: page `#04232E`, black panels, Sea Mist ink, lightened text colors, `#3D5660` for Lost, dark tints, no shadow, `color-scheme: dark`.
2. Extend `contrast.test.ts` to both modes.
3. Check dark mode by eye by setting `data-theme="dark"` by hand in the browser: every section, a dialog, a menu, a tooltip, a toast, both charts, the board while dragging, focus rings.

### Phase 3: the toggle and remembering it

1. `mode.ts` and its tests.
2. The inline script in `index.html`.
3. `ModeToggle.tsx` in the rail, with its styles at full width and below 860 px; its tests and the updated `Rail.test.tsx`.
4. Charts redraw in the new mode when the toggle is used (they read tokens, so this follows from Phase 1; confirmed here).

### Phase 4: end-to-end proof and screenshots

1. `e2e/dark-mode.spec.ts`.
2. The light-mode screenshot spec, now with the toggle in place, still matches its Phase 0 baselines.
3. Take the four screenshots (dashboard and pipeline, light and dark) at 1440 × 900 with the Playwright browser on the seeded data and save them in `docs/changes/dark-mode/`: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`. These are a record for the review, not part of the test suite.
4. Use every section in both modes in a real browser, with the console open and empty (spec §7).
5. `npm run check` passes; update `docs/STATUS.md`.

## Risks

- **Screenshot baselines differ between Mac and Linux.** Font rendering and antialiasing differ, so one set of baselines can't serve both. Playwright names baselines by platform, so the plan keeps one set for each. The Linux set has to come from a CI run (Phase 0, step 4); if that's awkward, a Linux container with the same Chrome channel is the fallback.
- **The screenshots depend on the date and on other tests.** The sample data's dates are relative to the day it's seeded, and other specs change the shared test database. The fixed `ACCOUNTABLE_TODAY`, the fixed browser clock, and running the screenshot project first on a fresh seed handle this. Small leftovers, such as a blinking cursor in the dialog, are masked rather than tolerated with a large pixel threshold.
- **Baselines taken after a styling change would prove nothing.** Phase 0 must be committed before Phase 1 starts; the review checks that the baseline images come from the commit before any CSS changed.
- **Recharts and CSS variables.** Recharts writes colors as SVG attributes. Whether `var(--token)` works there in every place Recharts uses a color (attributes, inline styles, the tooltip cursor) has to be confirmed in the browser in Phase 1. If one doesn't, that chart reads the resolved token values with `getComputedStyle` and re-reads them when `useMode()` changes; the values still come only from `tokens.css`.
- **Sonner's own colors.** Its default light toast is white with near-black text and a light grey border, not exactly the app's panel and ink. To keep light toasts unchanged (R9), the toast tokens take Sonner's current values in light mode and the panel and ink values in dark mode.
- **The inline script and the app must agree.** The script in `index.html` can't import `mode.ts`, so the key and values exist twice. The end-to-end test that reloads in dark mode catches any drift, and a comment in each place points to the other.
- **A flash of light on reload.** The inline script runs before CSS loads and before React, so it prevents this. The end-to-end test checks the page is dark as soon as it loads, without waiting for React.
- **Dark panels barely stand out.** Black panels on `#04232E` are only about 1.3:1, and there's no shadow in dark mode. This follows the brand; the by-eye check in Phase 2 decides whether the board's drag shadow or the panels need a second look, which would go back to the brand owner rather than being changed quietly.
- **Native controls.** Date pickers, scrollbars and `<select>` follow `color-scheme`, so they turn dark too; the by-eye check covers them.
- **The secrets check fails today** because of the local `make-it-fail` branch, so `npm run check` can't pass until that branch is deleted. It's unrelated to this change but blocks every phase's "check passes".

## Proof

### Unit tests (Vitest and pytest)

- **Contrast, both modes** (`contrast.test.ts`): in light mode, `--ink`, `--primary-text`, `--secondary-text`, `--info-text` and `--alert-text` reach 4.5:1 on `--panel` (as today). In dark mode, those tokens and `--ink-muted` reach 4.5:1 on both `--panel` and `--bg`.
- **Tokens in one place** (`tokens.test.ts`): no hex, `rgb()` or `rgba()` color in any `.ts`, `.tsx` or `.css` file under `frontend/src` except `tokens.css`; every token in the dark block exists in the light block, so dark mode can't introduce a color light mode doesn't have.
- **Mode state** (`mode.test.ts`): no stored value means light; `light` and `dark` are read back; an unrecognised value means light; `setMode` writes `localStorage`, sets `data-theme` on `<html>` and re-renders a component using `useMode()`; a `localStorage` that throws still lets the mode switch for the session.
- **Toggle** (`ModeToggle.test.tsx`, `Rail.test.tsx`): in light mode the button is named "Switch to dark mode" and shows "Dark"; clicking it switches to dark, renames it "Switch to light mode" and shows "Light"; it works from the keyboard; the rail renders it after the five section links.
- **Stage colors** (`stages.test.ts`): each stage and status maps to its token reference.
- **Fixed date** (pytest): with `ACCOUNTABLE_TODAY=2026-03-15`, `today()` is 15 March 2026; without it, `today()` is the real date; a value that isn't a date is refused with a clear error.

### End-to-end tests (Playwright)

- **Light mode unchanged** (`light-screenshots.spec.ts`, R9): the dashboard, the pipeline, the Contacts table, a deal page and the "Add deal" dialog in light mode match the baselines taken in Phase 0, with the toggle masked.
- **Toggle and remembering** (`dark-mode.spec.ts`, R7, R8):
  1. A first visit is in light mode: `<html>` has no `data-theme="dark"`, and the page background is `#F0F4F5`.
  2. Clicking "Switch to dark mode" turns the page background to `#04232E` and a panel to black at once, with no reload; the button is now "Switch to light mode".
  3. In dark mode, an opened "Add deal" dialog, a toast after saving, and the dashboard's chart grid use the dark tokens.
  4. After a reload, the page is dark when the document has loaded, before the app has rendered (checked on `<html>` at `domcontentloaded`), and stays dark on another section.
  5. Switching back to light and reloading shows light.
  6. A stored value that isn't `light` or `dark` shows light.
  7. The toggle is reachable with the keyboard and works with Enter, and below 860 px wide it is in the top row.
- **Everything else as before**: the existing specs (journey, layout, offline, console errors, records, board, dashboard) pass unchanged, which shows the toggle didn't break layout or add console errors.

### By eye

Every section, dialog, menu, toast and chart in both modes, in a real browser with the console open and empty, as spec §7 asks; the four screenshots in this folder record the dashboard and the pipeline.
