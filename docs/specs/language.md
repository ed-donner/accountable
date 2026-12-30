# Spec: Language

Part of the [spec](../spec.md), which has the summary, the terms, the quality rules and the index of every area file.

The spec's examples, such as the texts in [Words](visual-design.md#words), are in English, the default language. Each other language has the same texts in its own file (G9).

## Language

- **G1.** Accountable speaks English and German today, and is built so more languages can be added. English is the default. A dropdown in the menu ([N7](shell.md#app-shell)) and on the sign-in screen ([Sign-in screen](sign-in.md#sign-in-screen)) lists every language, each named in its own words, such as English and Deutsch.
- **G2.** The choice is remembered in this browser, like the theme ([L2](shell.md#theme)): it survives a refresh, a restart and signing out, and belongs to the browser, not the person. A browser with no saved choice, or one whose choice can't be read or names a language Accountable doesn't have, starts in English. Nothing about it is kept in the database, so `npm run seed` and `npm run empty` leave it alone, and another browser starts in English.
- **G3.** Switching is instant, with no reload. It changes the words and the way amounts and dates are written, and nothing else: no data is read again, and what's typed into the sign-in screen stays.
- **G4.** Every text on screen follows the chosen language, including the sign-in screen, dialogs, messages, field errors, chart labels and the labels for screen readers. The page's `lang` follows it too. What isn't translated: the sample data, the records the team types in, teammates' names and emails, and the name Accountable.
- **G5.** Stages, contact statuses and activity types are stored and sent as English keys, such as `won`, and only their labels are translated, such as Won → Gewonnen and Call → Anruf in German. Nothing in the database depends on the language.
- **G6.** Amounts and dates are written the way the chosen language writes them ([Formats](#formats)). English looks exactly as it did before languages were added. Amounts are always US dollars: only the way they're written changes, and nothing is converted.
- **G7.** A stage change reads "Moved from Proposal to Negotiation". The backend sends the old and new stage as keys, and the frontend writes the sentence in the chosen language, on timelines and in the dashboard's recent activity.
- **G8.** The backend sends no text meant for the screen. Its error messages stay in English for anyone reading the API, and the frontend shows its own text for each kind of error and each field, chosen by why the field was refused, such as a close date in the future (F2, F7, N4).
- **G9.** Every text on screen lives in one file per language in `frontend/src/texts/`, so a text is changed in one spot. Every file has the same keys as the English one, and the type check fails if one is missing a text or has one English doesn't. Adding a language means adding its file and its formats, with no change to any screen.
- **G10.** A text is a whole sentence written for its case, never put together from translated words, because other languages change words with the count, the case or the gender. Texts that differ by count have their own wording for each form the language needs.
- **G11.** Texts in every language follow the tone in [Words](visual-design.md#words): plain business language, short labels, no exclamation marks. German uses the informal "du", never "Sie", and keeps Dashboard, Pipeline, Deal, Lead and Follow-up as they are, as German CRMs usually do.
- **G12.** Labels fit wherever they show in every language, including the longer German ones, such as on the pipeline band, the funnel and the column headers.
- **G13.** The browser's own controls, such as the date and time pickers, follow the language Chrome is set to, not Accountable's. That's the one exception to G4.

### Formats

| What | English | German |
|---|---|---|
| Money | `$48,000` | `48.000 $` |
| Money on chart axes | `$40k`, `$1.2M` | `40.000 $`, `1,2 Mio. $` |
| Counts | `1000` | `1.000` |
| Percentages | `40%` | `40 %` |
| Dates | `Oct 31, 2026` | `31.10.2026` |
| Dates without the year | `Oct 12` | `12.10.` |
| Dates and times | `Oct 31, 3:20 PM` | `31.10., 15:20` |
| Months | `Oct`, `October` | `Okt.`, `Oktober` |

Each language writes amounts, counts and percentages as the browser's built-in `Intl.NumberFormat` does for its locale, with no rules of Accountable's own. English keeps the forms it had before languages were added: its own short forms on the axes, and counts with no separators.

Numbers typed into forms, such as a deal's value, are whole numbers with no separators in every language (F6).
