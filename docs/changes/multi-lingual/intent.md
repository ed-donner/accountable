# Intent: multi-lingual

## Problem

Accountable is only in English, and not everyone on a team, or every team, works comfortably in English.

## Proposed outcome

An option to see the whole app in another language, chosen from a short list of common ones, on every page and in every section.

## Constraints

- English stays the default, and looks exactly as it does today.
- The choice is in the user menu, next to Theme, and the app remembers it.
- Changing language applies at once, with no reload.
- Every piece of text the app itself shows is translated: labels, headings, buttons, placeholders, dialogs, messages, empty states, charts and the sign-in screen.
- Dates, numbers and money follow the chosen language's conventions. Money stays in US dollars.
- Longer words don't break a layout: nothing is cut off or overlaps, in any language.
- No new dependencies unless the plan makes the case for one.

## Decisions

- **Languages:** English, Spanish, French, German and Dutch.
- **Where the choice is kept:** in the browser's localStorage, like the theme, with no backend change. The first visit uses English, not the browser's language.
- **What isn't translated:** what people type (names, notes, descriptions) and the sample data. The stored stage values stay as they are; only their labels change.
- **Messages from the backend:** these reach the screen as they are today, so the plan must decide how they are translated.

## Not in this change

- Languages written right to left, such as Arabic or Hebrew.
- Choosing the language by the browser's own setting.
- Saving the choice in the database, per person.
- Other currencies.
- Translating the docs, the sample data, or what people enter.

## Success criteria

1. npm run check passes.
2. A unit test proves that every language has every piece of text that English has, and no extra.
3. A new end-to-end test proves that choosing a language changes the text on a page, and that it is still chosen after a reload.
4. Screenshots of the dashboard and the pipeline in each language are saved in docs/changes/multi-lingual/, with nothing cut off or overlapping.
