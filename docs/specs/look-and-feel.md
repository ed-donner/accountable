# Spec: Look and feel

Part of `docs/spec.md`.

The brand skill comes first, ahead of any general design guidance. These are its choices for this app.

## Type

- Instrument Sans for headings, labels and body text.
- JetBrains Mono for money, counts, percentages and dates in tables, cards and figures.
- Instrument Serif only for small accents, such as empty-state messages.
- Fonts are bundled with the app (the Fontsource packages), so it works without an internet connection. They include the accented characters of Spanish, French, German and Dutch.

## Color

- Page background `#F0F4F5`. Panels and cards are white, rounded (16 px for panels, 18 px for the Midnight bands, 12 px for cards), with no outline. A very soft shadow may separate cards from the page. No borders on one edge of a panel, and no line across the top of the page.
- Text in Midnight `#073B4C`, with a lighter Midnight for secondary text.
- Primary buttons in Sea Green with Midnight text. Destructive buttons in Raspberry with white text. Links and focus rings in Cerulean.
- Stage colors carry meaning, so they depart from the brand's usual order: New Cerulean, Qualified Marigold, Proposal Coral, Negotiation Midnight, Won Sea Green, Lost Sea Mist. Sea Green means "won" everywhere, including the revenue charts.
- Chips use the stage color as the fill, with the brand's text color for it (Midnight on Sea Green, Marigold, Coral and Sea Mist; white on Cerulean and Midnight).
- Contact status chips: Lead Cerulean, Qualified Marigold, Customer Sea Green.
- Raspberry only for late deals, overdue follow-ups, errors and delete.
- Sea Green and Marigold are too light for small text on white. Where they color text, a darker shade is used.
- Gradients sparingly: at most the soft area fill under the revenue line.
- Every color is defined once, as a named token. Each mode gives the tokens its own values, and the charts read the same tokens, so nothing sets a color of its own.

## Dark mode

Dark mode keeps the layout, type, shapes and stage meanings of light mode, and swaps the colors:

- Page background `#04232E`. Panels and cards are black, rounded the same way, with no outline and no shadow.
- Text in Sea Mist `#CDD8DB`, with a dimmer Sea Mist for secondary text.
- The Midnight bands and the icon rail stay Midnight `#073B4C`, so they still stand apart from the black panels.
- Negotiation's stage color becomes a lighter Midnight, so its chips, dots, rings and funnel band show on black. Its text stays white.
- Where Sea Green or Marigold color small text, a lighter shade is used, as the brand asks.
- Where Cerulean or Raspberry is a fill under white text, such as a chip or a Delete button, a deeper shade is used, so the text meets the contrast rule.
- Links and focus rings stay Cerulean, lightened where needed to meet the contrast rule.
- The faint Raspberry tint on late cards and overdue follow-ups, the area fill under the revenue line, chart grid lines, axis labels and tooltips, and the shade behind dialogs all have dark versions.

## Contrast

In dark mode, text meets WCAG AA: at least 4.5:1 against what's behind it, and 3:1 for large text, icons and focus rings. Light mode keeps today's colors, which fall short of this in a few places (Cerulean links, white text on Cerulean and Raspberry, secondary text).

## Mockup

The look follows mockup C, "Command center" (`docs/mockups/c-command.html` and its screenshot). The other two mockups (A Classic, B Editorial) are kept in `docs/mockups/` for reference only. Where this spec and the mockup differ, the spec wins; the mockup shows the look, not every detail. The mockups are in light mode only; dark mode follows the same layout with the colors above. From mockup C come:

- a slim icon rail instead of a full sidebar
- a dense layout with Midnight bands for the headline figures, on the dashboard and the pipeline
- a classic funnel shape
- follow-ups as a tall task column
- pipeline cards with a probability ring

## Layout

- The icon rail is 76 px wide in English and Midnight. In another language it is as wide as its longest section name needs, up to 100 px, so the labels stay whole (see `languages.md`). The Accountable logo (a Sea Green rounded square with an "A") is at the top, then an icon with a small Sea Mist label for each section. The current section's icon sits on a Sea Green tile.
- The top bar is 64 px high, on the page background, with no outline and no line under it. The search box is a white field in light mode and a black one in dark mode, rounded 12 px with no outline. Its results panel and the user menu are rounded panels like the cards, in the same colors. In dark mode they keep a faint light ring and a shadow, unlike cards, so that they stand out from the black cards beneath them. The user button is a Sea Green circle with Midnight initials in both modes.
- Midnight bands use Sea Mist for labels and white for figures. They're used only for the dashboard's summary and the pipeline's stage strip.
- The content area is a 12-column grid with 18 px gaps. The dashboard has:
  - the summary band across the top
  - then revenue won (5 columns), deals won and lost (4 columns) and follow-ups (3 columns, two rows tall)
  - then the sales funnel (4 columns) and recent activity (5 columns)
- Icons from Lucide, at one size and weight throughout.

## Tone

Short labels in plain business English. Sentence case. No exclamation marks. Money always shows its currency: "$48,500" in full, "$55K" or "$1.74M" where space is short. Dates as "Mar 4, 2026", with times as "Mar 4, 2:30 PM". This is the English; the other languages keep the tone and write numbers, dates and money their own way (see `languages.md`).

## Light and dark mode

- The theme is chosen in the user menu, under "Theme": Light, Dark or System. The icon rail has no toggle. Signed out, the sign-in screen follows the saved choice too.
- System follows the device's own light or dark setting, and changes with it while the app is open.
- Light mode is the default until a choice is made. The choice is kept in the browser, for everyone who uses it, not per account, so it's still there after a refresh and after a restart. It isn't saved with the data, so `npm run seed` leaves it alone.
- A page opens straight in the chosen mode, with no flash of the other one.
- The whole app follows the mode: every section, charts, dialogs, menus, pickers, tooltips and short confirmations.
