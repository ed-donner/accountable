# Plan: German and English

This plan turns the intent and the spec, already updated on this branch, into build work: which files change, in what order, what could go wrong and how we'll know it works. IDs such as G7 and S2 are the spec's requirements, and [language.md](../../specs/language.md) holds most of them. The intent wins over the spec and the spec wins over this plan. If the build shows the spec is wrong, fix the spec in the same change and say so in `docs/STATUS.md`.

There's no new dependency. Dates use the `de` locale that ships in date-fns, money, counts, percentages and plurals use the browser's built-in `Intl`, and the texts are plain TypeScript objects.

## Files that change

Each part below could go to a different agent: no file is in two parts. The texts files belong to one part only (Texts), so the parts that switch components over to texts never edit them. They name the keys they need, and the Texts part adds any that are missing.

### Part 1: Backend

The backend stops sending text meant for the screen (G7, G8). Its error messages stay as they are.

| File | Change |
|---|---|
| `backend/accountable/crm/timeline.py` | A stage-change entry carries `from_stage` and `to_stage` as keys and no description. `STAGE_NAMES` is no longer imported |
| `backend/accountable/crm/schemas.py` | `TimelineEntry` gets `from_stage` and `to_stage`, both `str \| None`, and `description` becomes `str \| None`: set on activities, null on stage changes. `MonthFigures` loses `label` |
| `backend/accountable/crm/routers/meta.py` | Stages are sent as `key`, `probability` and `open`, with no `name` |
| `backend/accountable/crm/rules.py` | `STAGE_NAMES` goes, as nothing uses it any more |
| `backend/accountable/crm/routers/dashboard.py` | `MONTH_LABELS` goes. Each month is sent as `month`, such as `2026-10`, with its figures, and the frontend names it |
| `backend/tests/test_timeline.py` | Stage-change entries are checked by their two keys and a null description, in place of the English sentence |
| `backend/tests/test_dashboard.py` | Months are checked by `month`, with no `label` |
| `backend/tests/test_records_api.py` | `test_meta_lists_stages_statuses_and_types` also checks that no stage has a `name` |

### Part 2: Language setup

| File | Change |
|---|---|
| `frontend/src/lib/language.ts` | New. The list of languages: for each one its code (`en`, `de`), its own name (English, Deutsch), its texts, its `Intl` locale (`en-US`, `de-DE`), its date-fns locale and its date patterns. The saved choice under `accountable-language` in `localStorage`. A missing, unreadable or unknown choice gives English (G2). A `LanguageProvider` holding the chosen language and setting `<html lang>`, and a `useLanguage()` hook that returns the language, its texts, the formatters bound to it, and `setLanguage`. The context's default is English, so a component rendered without the provider, as in today's unit tests, shows English |
| `frontend/src/lib/money.ts` | `money` and `shortMoney` take a locale, `en-US` by default. English keeps its own code, so its output stays exactly as today (G6). Other languages use `Intl.NumberFormat` with the currency USD, and for `shortMoney` the compact notation. A new `count` and `percent` for counts and percentages |
| `frontend/src/lib/dates.ts` | `formatDate`, `formatShortDate` and `formatDateTime` take the language's pattern and date-fns locale, English by default. A new `formatMonth` and `formatMonthShort`, from a `2026-10` month, for the charts and the dashboard's headings. `todayIso` is unchanged |
| `frontend/src/lib/words.ts` | `plural` goes, as counts are now texts (G10). `capitalize` goes if nothing uses it once labels come from the texts |
| `frontend/src/main.tsx` | Wraps `App` in `LanguageProvider` |
| `frontend/index.html` | The script that applies the saved theme also sets `<html lang>` from the saved language, so the page never starts with the wrong `lang` |
| `frontend/src/test-setup.ts` | Clears the saved language and resets `<html lang>` after each test, so one test's language can't leak into the next |
| `frontend/src/lib/language.test.ts` | New. See [Proof](#proof) |
| `frontend/src/lib/money.test.ts`, `dates.test.ts`, `words.test.ts` | German cases added. English cases stay as they are. `words.test.ts` loses the cases for what goes |

### Part 3: Texts

| File | Change |
|---|---|
| `frontend/src/texts/en.ts` | New. Every text on screen, grouped by area: `shell`, `signIn`, `errors`, `crm`. Inside `crm`, groups for the stage, status and activity type labels by key, the tables, the forms with an error text for each field the backend checks, the delete dialogs, the record pages, timelines, search, the pipeline and the dashboard. A text that takes values is a function, such as `stageChange(from, to)` or `followUpsOverdue(count)`. Texts that differ by count choose their wording with `Intl.PluralRules`. The English wording is copied exactly from the components, character for character. `export type Texts = typeof en` |
| `frontend/src/texts/de.ts` | New. `export const de: Texts`, so tsc fails on a missing or extra key (G9). Informal "du" (G11), Dashboard, Pipeline, Deal, Lead and Follow-up kept as they are, Late → Verspätet, Overdue → Überfällig, Won → Gewonnen, Call → Anruf |
| `frontend/src/texts/texts.test.ts` | New. See [Proof](#proof) |

### Part 4: Shell and sign-in

| File | Change |
|---|---|
| `frontend/src/components/Shell.tsx` | Section names, today's date and the labels for screen readers come from `useLanguage()` |
| `frontend/src/components/UserMenu.tsx` | The theme labels come from the texts. A Language group after Theme, with each language in its own name and a check mark beside the current choice. Choosing one calls `setLanguage` and closes the menu (N7, G1) |
| `frontend/src/components/LanguagePicker.tsx` | New. The sign-in screen's dropdown: a small secondary button with lucide-react's `Languages` icon and the current language's name, opening a Radix dropdown menu styled like the user menu ([Sign-in screen](../../specs/sign-in.md#sign-in-screen)) |
| `frontend/src/components/SignIn.tsx` | Every text from the texts, including U2's and U6's messages and the local copy's line. `LanguagePicker` at the panel's top right. Switching keeps what's typed (G3) |
| `frontend/src/components/DataTable.tsx`, `RecordPicker.tsx`, `ConfirmDelete.tsx`, `LoadFailed.tsx`, `MissingRecord.tsx`, `ConnectionMessage.tsx`, `EmptyState.tsx`, `FormDialog.tsx` | Their own texts, such as Search, Show more, Try again, Cancel and the connection messages, from the texts. `DataTable` sorts text with the language's locale in place of `"en"` |
| `frontend/src/lib/api.ts` | `ApiError` keeps its kind and the names of the fields, and the messages it carries stay English, for the console. Screens show text by kind and by field from the texts, never `error.message` (G8) |
| `frontend/src/lib/session.ts` | Its message for the screen becomes a kind, which `SignIn.tsx` turns into text |
| `frontend/src/components/Shell.test.tsx`, `SignIn.test.tsx`, `UserMenu.test.tsx`, `LanguagePicker.test.tsx` | See [Proof](#proof). `LanguagePicker.test.tsx` is new |

### Part 5: CRM pages, timelines and search

| File | Change |
|---|---|
| `frontend/src/crm/queries.ts` | `Meta` stages lose `name`. `TimelineEntry` gets `from_stage` and `to_stage`, and `description` can be null. `MonthFigures` loses `label`. Any message it shows, such as P4's for a failed move, comes from the texts |
| `frontend/src/crm/Timeline.tsx` | A stage-change entry is written from its two keys with the texts' `stageChange` (G7, S2). Type labels, the "by" line, Show more and the follow-up controls from the texts. Dates through the hook |
| `frontend/src/crm/RecordLayout.tsx` | R6's lines from the texts, as whole sentences with the name and date put in |
| `frontend/src/crm/StageChip.tsx` | The label for the key from the texts |
| `frontend/src/crm/Search.tsx` | Group headings, "See all", K7's messages, the placeholder and the label for screen readers from the texts |
| `frontend/src/crm/deals.ts` | Any text it builds, such as P8's message, from the texts |
| `frontend/src/crm/pages/*.tsx` | Dashboard, Organizations, Organization, Contacts, Contact, Deals, Deal, Pipeline: titles, headings, column headings, filters, empty states, H1's summary, the headline figures and money, counts, percentages and dates through the hook. A table's stage and status cells search and show the label (T2) |
| `frontend/src/crm/Timeline.test.tsx`, `pages/Dashboard.test.tsx`, `pages/Organization.test.tsx` | The stage-change entries in their stand-in replies use `from_stage` and `to_stage`. The English they expect on screen stays the same |

### Part 6: CRM forms, board and charts

| File | Change |
|---|---|
| `frontend/src/crm/forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | Labels, options, buttons and field errors from the texts. Their Zod messages become keys turned into text when shown |
| `frontend/src/crm/forms/server-errors.ts` | Takes the texts. A field error from the backend shows the form's own text for that field, and anything else shows the texts' general error, never the backend's English (G8, F2) |
| `frontend/src/crm/forms/DeleteDialogs.tsx` | D1's dialogs as whole sentences per record kind, with counts through `Intl.PluralRules` (G10) |
| `frontend/src/lib/validate.ts` | `EMAIL_MESSAGE` and `WEBSITE_MESSAGE` go. Callers take the texts' versions |
| `frontend/src/crm/board/Board.tsx`, `Column.tsx`, `DealCard.tsx` | Stage names, totals, Add deal, Late and the card's money, percentage and date through the hook. `DealCard` reads the hook itself, so the memoized cards still change when the language does |
| `frontend/src/crm/charts/RevenueChart.tsx`, `DealsWonChart.tsx`, `SalesFunnel.tsx`, `PipelineBand.tsx`, `MonthsTable.tsx`, `ChartTooltip.tsx` | Month names from `formatMonthShort`, money on axes from `shortMoney`, "so far", tooltips, the funnel's percentages and the screen-reader tables from the texts. Labels fit in German (G12) |
| `frontend/src/crm/charts/geometry.ts` | If the funnel or the band needs more room for the longer German labels, such as a larger minimum block width |
| `frontend/src/crm/forms/forms.test.tsx`, `DealForm.test.tsx`, `server-errors.test.ts`, `charts/charts.test.tsx`, `board/Board.test.tsx` | Month labels in stand-in replies come from `month`. German cases added. See [Proof](#proof) |

### Part 7: End-to-end tests and the harness

| File | Change |
|---|---|
| `e2e/language.spec.ts` | New. See [Proof](#proof) |
| `.claude/agents/ui-check.md` | After light and dark mode, checks every page again in each other language, switching with the menu, and reports any English text on screen apart from the sample data, the browser's own controls (G13) and the name Accountable. Leaves the app in the language it found it in. Its reading list gains `language.md` |

### Docs

| File | Change |
|---|---|
| `docs/specs/backend.md` | The dashboard's months carry `month` with no `label`, a gap found while planning, so the spec still says the backend sends no text for the screen (G8) |
| `docs/STATUS.md` | German and English added to what's done, at the end |
| `docs/spec.md`, other area files | Already updated on this branch. Change only if the build shows they're wrong |

## Order of work

Each phase ends with `npm run check:quick` passing. English must look exactly as today from the first phase to the last, and the existing tests are what hold it there: no test changes the English it expects on screen, apart from the stand-in replies whose shape the backend changes.

**Phase 1: Backend (Part 1).** Stage changes as keys, `/meta` and the months without labels. The frontend breaks on the new shapes, so Part 5's changes to `queries.ts` and `Timeline.tsx`, and Part 6's to the charts' month labels, follow at once in the same phase, with the sentence and the months written in English as today. Ends with every existing test passing.

**Phase 2: Language setup and texts (Parts 2 and 3), side by side.** Part 2 builds `lib/language.ts`, the formatters with their German cases, the provider and the saved choice. Part 3 goes through every component listed in Parts 4 to 6 and copies each text into `en.ts`, then writes `de.ts`. Nothing on screen changes yet.

**Phase 3: Components to texts (Parts 4, 5 and 6), side by side.** Each part swaps its hard-coded texts and formatting for `useLanguage()`. A part that needs a key Part 3 missed asks for it rather than editing the texts files. Once all three are done, a search of `frontend/src` outside `texts/` for JSX text and quoted English sentences finds only class names, keys, test ids and `console` messages, and each one left is checked by eye.

**Phase 4: The dropdowns (rest of Part 4).** The Language group in the user menu, `LanguagePicker` on the sign-in screen, `<html lang>` and the script in `index.html`. Now German can be seen, and is gone through screen by screen in the local copy, with a temporary database.

**Phase 5: Tests and the harness (Part 7, Docs).** `e2e/language.spec.ts`, `ui-check.md`, the fix to `backend.md` and `docs/STATUS.md`. Then `npm run check` passes in full, and ui-check checks every page in English and German, light and dark.

## Risks

- **A text left in a component.** It shows English with German chosen, and nothing fails. The search at the end of Phase 3, `texts.test.ts`'s check that German texts differ from the English ones, and ui-check in German together find them. The project owner's walk through every screen in German is the last check (success criterion 3).
- **English drifting.** Copying a text into `en.ts` with a changed letter, space or apostrophe changes the screen. The existing unit and end-to-end tests assert the English texts, and stay unchanged so they catch it. The English formatters keep their own code rather than going through `Intl`, so `$40k`, `Oct 31, 3:20 PM` and the rest can't shift.
- **German formats use non-breaking spaces.** `Intl` writes `48.000 $` and `40 %` with U+00A0, and tests that type a normal space fail. Tests compare with the formatter's own output or name ` `.
- **Memoized components missing a switch.** The board's cards are memoized for speed (Q1). They read `useLanguage()` themselves, so a change of language re-renders them, and the board test switches language with cards on screen. The stress test checks that the hook costs no drag speed.
- **Switching losing what's typed.** If the provider remounted the app, the sign-in form would lose its email. Switching only changes the context value, and the sign-in test types, switches and checks the field (G3).
- **Messages built outside components.** Toasts from mutations, `server-errors.ts` and `deals.ts` can't call the hook. They take the texts as an argument from the component or hook that starts them.
- **German labels not fitting.** Qualifiziert, Verhandlung and Gewonnen are longer than the English. The pipeline band's minimum width, the funnel's segments and the column heads are checked in German at 1280 and 1440 wide, and `geometry.ts` gives more room if needed (G12).
- **The table search.** If a table searched the stored key, "gewonnen" would find nothing. The stage and status columns give the label as their search value (T2), with a unit test in each language.
- **A wrong `lang` before React starts.** Screen readers would read the first moment in the wrong voice. The script in `index.html` sets it from the saved choice, like the theme.

## Proof

**Backend (pytest):**

- `test_timeline.py`: stage-change entries on all three timelines carry `from_stage` and `to_stage` and a null description, and activities keep their description
- `test_dashboard.py`: recent activity's stage changes carry the same keys, and months carry `month` with no `label`
- `test_records_api.py`: `/meta` sends stage keys, probabilities and `open`, and no `name`

**Frontend (Vitest):**

- `lib/language.test.ts`: English with no saved choice, with one that can't be read and with an unknown one. A choice is saved and read back. `<html lang>` follows the choice. The list has English and German, each with its own name
- `lib/money.test.ts`: every existing English case unchanged, plus German `48.000 $`, `40.000 $` and `1,2 Mio. $` on axes, `1.000` and `40 %`
- `lib/dates.test.ts`: every existing English case unchanged, including near midnight, plus German `31.10.2026`, `12.10.`, `31.10., 15:20`, `Okt.` and `Oktober`
- `texts/texts.test.ts`: every German text, or the text a German function returns for sample values, differs from the English one, apart from a short named list that's meant to match, such as Dashboard, Pipeline, Lead and System. Count texts give the right form for 0, 1 and 2 in each language
- `components/UserMenu.test.tsx`: the Language group lists English and Deutsch, marks the current one, and choosing Deutsch switches the menu's own texts to German and saves the choice
- `components/LanguagePicker.test.tsx` and `SignIn.test.tsx`: the sign-in screen's picker switches the screen to German, keeps a typed email, and U2's and U6's messages show in German
- `components/Shell.test.tsx`: section names and today's date in German
- `crm/Timeline.test.tsx`: a stage change reads "Moved from Proposal to Negotiation" in English and "Verschoben von Angebot nach Verhandlung" in German, from the keys
- `crm/pages/Dashboard.test.tsx`: H1's summary, the months and recent activity in German
- `crm/forms/forms.test.tsx` and `server-errors.test.ts`: a 422 from the backend shows the form's own German text beside the field, and an unknown field shows the general German error, never the backend's English
- `crm/board/Board.test.tsx`: switching language with cards on screen changes their money, dates and column names
- A Deals table test: searching "gewonnen" in German finds Won deals, and "won" does in English
- Every existing unit test still passes with the English it expects

**End to end (Playwright):**

- `e2e/language.spec.ts`, new:
  - With no saved choice the sign-in screen is in English. The picker switches it to German, and a reload keeps German
  - Signed in, the menu switches to German, and the dashboard, a table and a deal page show German texts, `1.234 $`-style money and `30.12.2026`-style dates. A reload keeps German, and so does signing out and in
  - With German chosen, a deal's timeline and the dashboard's recent activity show "Verschoben von … nach …" after a move on the board (success criterion 5)
  - Switching back to English shows exactly the English texts and formats again
  - The sign-in screen's language button is reached by Tab with a focus ring, and the menu's languages by the arrow keys (Q3)
  - Waits for the exact text the next step needs, never for the page to settle
- Every existing end-to-end test passes unchanged, which shows English is as it was (success criterion 4)
- `e2e/stress.spec.ts` still meets Q1

**By hand and ui-check:** ui-check checks every page in English and German, light and dark, and reports any English left in German. The project owner goes through every screen in German, in the local copy and in the shared app, and checks that the sample data and the records typed in stay as they were (success criterion 3).

**Finally:** `npm run check` passes (success criterion 1).
