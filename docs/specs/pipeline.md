# Spec: Pipeline

Part of `docs/spec.md`.

## Pipeline (`/pipeline`)

- Six columns, one per stage, in order, Won and Lost included. Their headers sit together in a Midnight strip above the board: each shows the stage's color dot, name and deal count, a "+" button, the total value and the expected revenue.
- In the page heading: total value and expected revenue of all open deals, and "New deal".
- Each card shows a probability ring in the stage color with the percentage inside, the deal's name, organization, value and close date. A late card has a faint Raspberry tint, a "Late · 4d" chip under the organization and its close date in Raspberry. Clicking a card opens the deal.
- Drag a card to any place in any column. It stays exactly where it was dropped. Dragging it to Won or Lost closes the deal. Every figure on the board updates the moment the card lands, and the change is saved in the background. If the save fails, the card goes back and an error message shows. A later move that saved is kept.
- Cards can also be moved with the keyboard: Space picks up the focused card, the arrow keys move it, Space drops it and Escape cancels.
- Each column has a "+" button that opens the new deal form with the stage set to that column.
- The board scrolls sideways if the window is too narrow for six columns, and each column scrolls on its own. The board shows every closed deal, so after long use the Won and Lost columns get long.
