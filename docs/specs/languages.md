# Spec: Languages

Part of `docs/spec.md`.

The app can be shown in English, Spanish, French, German or Dutch. English is the default. The examples in the other spec files are in English.

## Choosing a language

- The user menu has a "Language" section under "Theme". It lists English, Español, Français, Deutsch and Nederlands, each in its own language, so a person can find theirs whatever language is on screen. The current one is marked, the way the current theme is.
- Choosing one applies at once, with no reload, and keeps the menu open. An open form keeps what was typed in it.
- The first visit is in English, whatever the browser's own language is. The choice is kept in the browser, for everyone who uses it, not per account, so it's still there after a refresh and after a restart. It isn't saved with the data, so `npm run seed` leaves it alone.
- Two tabs of the same browser follow each other: a change in one applies in the other at once, even under an open form, which keeps what was typed.
- The sign-in screen follows the saved choice. It has no language picker of its own, so a browser that hasn't chosen yet sees it in English.
- A page opens straight in the chosen language, with no flash of English. The page's `lang` attribute is set to it, so screen readers and spell checkers use the right language.

## What is translated

All the text the app shows itself, on every page and in every dialog:

- labels, headings, buttons, placeholders, table headings, empty states, tooltips, short confirmations and the names screen readers read out, such as "Account menu"
- the sign-in screen and its messages
- stage names, contact statuses and activity types. Their stored keys stay as they are (`proposal`, `lead`, `call`); only the labels change.
- the delete messages, with their counts. "1 deal" and "3 deals" follow each language's own rules for one and many.
- chart titles, axis labels and tooltips, and short forms such as "Late · 4d", "3d late", "Today" and "2 hours ago"
- the messages the backend sends for a refused request, such as "That deal doesn't exist." (see `architecture.md`)

The name "Accountable" and its logo stay as they are.

## What is not translated

- What people type: names, notes, descriptions, and the sample data.
- The name stored with a record as who added or changed it, including "Sample data".
- Search and sorting work as before in every language. Search ignores case and nothing else, so it treats "José" and "Jose" as different.

## Numbers, dates and money

- Each language has one variety: English (US), Spanish (Spain), French (France), German (Germany) and Dutch (the Netherlands).
- Numbers, dates and times follow the chosen language: its separators, its month names and its order, and a 12-hour or 24-hour clock. Dates still follow the time zone of the person's browser.
- Money stays in US dollars and always shows its currency. The sign is put where the language puts it, such as "48.500 $" in German, and short forms such as "$55K" follow the language's own.
- Figures, counts and dates are still in JetBrains Mono.

## Wording

- The brand's tone holds in every language: short labels, plain business wording, no exclamation marks, no word-for-word English sayings. Sentence case where the language has it; German nouns keep their capitals.
- Where a sentence has to address the person, it uses the polite form: usted, vous, Sie and u.

## Layout

- At 1280 pixels wide, no text is cut off in any language and nothing overlaps. Where a translation is longer, the text wraps, or the wording is shortened, before the layout changes.
- The icon rail is the one part that gets wider: 76 px in English, and in another language as wide as its longest section name needs, up to 100 px (92 px in Spanish and German, 84 px in French). If a name still doesn't fit at 100 px, its wording is shortened.
- The bundled fonts have every character the five languages use.
