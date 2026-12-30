# Intent: German and English

## Problem

Accountable only speaks English, and the team works in German. Amounts and dates follow US conventions, such as $1,234 and Dec 30, 2026.

## Proposed outcome

Accountable supports German and English. German is the new default. A dropdown switches the language, and every text, amount and date on screen follows the chosen language.

## Constraints

- German is the default language. English looks exactly as it does today.
- All texts live in one place, one file per language, so a text is changed in one spot and a missing translation is easy to find.
- Amounts and dates are formatted for the chosen language, such as 1.234 $ and 30.12.2026 in German.
- The values stored in the database don't change. Stages, statuses and activity types stay English keys, and only their labels are translated.
- No new dependencies unless the plan makes the case for one.

## Decisions

- **Currency:** amounts stay in US dollars. Only the format follows the language: `1.234 $` in German and `$1,234` in English. Nothing is converted.
- **Remembering the choice:** saved in the browser's own storage, like the theme, not in the database. No backend change for it. Another browser starts in German, and `npm run seed` and `npm run empty` leave the choice alone.
- **Dropdown:** in the menu under your initials, next to the theme. The sign-in screen has the same dropdown, so the language can be changed before signing in.
- **What's translated:** every text on screen, including the sign-in screen, dialogs, messages and error messages, and the names of stages, contact statuses and activity types, such as Won → Gewonnen and Call → Anruf.
- **Form of address:** the German texts use the informal "du", never "Sie".
- **Stage changes in timelines:** the backend sends the old and new stage as keys rather than a finished English sentence, and the frontend builds the text in the chosen language, such as "Verschoben von Angebot nach Verhandlung".

## Not in this change

- Languages other than German and English.
- Currencies other than US dollars, or converting amounts.
- Translating the sample data, or the records the team types in, such as names and notes.
- Remembering the language per teammate across devices.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the dropdown switches the language, and that the choice is remembered after a reload.
3. With German chosen, no English text is left on any screen, apart from the sample data and the records the team types in.
4. Amounts and dates show in German format in German, and exactly as today in English.
5. Stage changes in timelines and the dashboard's recent activity show in the chosen language.
