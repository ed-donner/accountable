# Plan: multi-lingual

How to build what `docs/changes/multi-lingual/intent.md` asks for and `docs/spec.md` and `docs/specs/` describe (see `languages.md`, and the changes to `accounts.md`, `architecture.md`, `look-and-feel.md`, `records.md`, `ui.md` and `testing.md`). The spec is the authority: where this plan and the spec disagree, fix the plan or ask.

The approach:

- **A catalog per language.** One English file is the reference. Each other language is a file of the same shape, typed from English, so a missing or extra message is a compile error. Messages take `{name}`-style values, and a count takes a form for one and a form for many, chosen with `Intl.PluralRules`.
- **One provider.** It holds the language, and a `useT()` hook turns a key into text. Changing language re-renders the tree in place, without remounting it, so an open form keeps what was typed.
- **Formatting follows the language.** `lib/format.ts` stops using fixed `en-US` formatters. A `useFormat()` hook gives the same functions bound to the language's locale.
- **Errors carry a code.** The backend adds `code` and `values` to every error. The frontend writes the message from them, and shows the English `detail` only for a code it doesn't know.
- **Set before React starts.** `index.html`'s inline script sets the page's `lang` from `localStorage`, next to the theme.

New dependencies: none. `Intl` covers numbers, dates, money and plural rules, and the catalogs are plain TypeScript. An i18n library (i18next) would add a dependency to do what a 60-line module does for five languages with only singular and plural.

## Files that change

Every file is in exactly one part, so a different agent can build each part. Tests sit with the code they test. A part may import a file another part owns, but not edit it.

### Part A: Backend error codes

| File | Change |
| --- | --- |
| `backend/errors.py` | Each error class takes optional `code` and `values`. Defaults per class: `rule`, `conflict`, `not_found`, `unauthorized`, `unavailable` |
| `backend/repo/__init__.py` | `get_row` raises `not_found` with `{record: label}`. `require` raises `link_missing` with `{record: label}` |
| `backend/repo/activities.py` | `activity_one_parent` |
| `backend/repo/organizations.py` | `organization_has_deals` with `{name, count}` |
| `backend/auth.py` | `unauthorized` and `unavailable` keep their codes |
| `backend/main.py` | The handlers answer `{detail, code, values}`. The validation handler answers code `invalid` with the first problem's `{field, kind}` (`kind` is `required` or `other`). `detail` stays as it is today |
| `backend/tests/test_error_codes.py` (new) | Listed under Proof |

### Part B: Language core (frontend)

| File | Change |
| --- | --- |
| `frontend/src/i18n/languages.ts` (new) | The five languages: key, name in its own language, locale (`en-US`, `es-ES`, `fr-FR`, `de-DE`, `nl-NL`). `readLanguage` (English unless a valid one is stored), `applyLanguage` (sets `<html lang>` and `localStorage` key `accountable-language`) |
| `frontend/src/i18n/translate.ts` (new) | `translate(catalog, locale, key, values)`: fills `{values}` and picks the form for a count |
| `frontend/src/i18n/catalogs/en.ts` (new) | The reference catalog, filled in Part C to F as each file is converted |
| `frontend/src/i18n/catalogs/es.ts`, `fr.ts`, `de.ts`, `nl.ts` (new) | Typed from English. Written in Part H |
| `frontend/src/i18n/I18nProvider.tsx`, `useT.ts` (new) | The provider holds the language and exposes `t`, `language`, `setLanguage`. Two files, as `AuthProvider` and `useAuth` are |
| `frontend/index.html` | The inline script sets `lang` from `accountable-language` if it is one of the five |
| `frontend/src/main.tsx` | Wraps the app in `I18nProvider` |
| `frontend/src/test/render.tsx`, `setup.ts` | Render helpers wrap in the provider, in English, so existing tests don't change. Each test starts with an empty `localStorage` |
| `frontend/src/i18n/*.test.ts(x)` (new) | Listed under Proof |

### Part C: Formatting and labels (frontend)

| File | Change |
| --- | --- |
| `frontend/src/lib/format.ts` | `makeFormat(locale)` returns `money`, `moneyCompact`, `formatDate`, `formatShortDate`, `formatDateTime`, `formatLongToday` and a number formatter, built with that locale. The pure helpers (`parseDate`, `daysBetween` and the rest) stay as they are. `formatWhen` takes `t` |
| `frontend/src/i18n/useFormat.ts` (new) | `useFormat()` returns `makeFormat` for the current language, cached per language |
| `frontend/src/lib/stages.ts` | Keeps colors, inks and probabilities. `label` goes, and `STAGE`, `STATUS` and `ACTIVITY_LABEL` labels come from the catalog by key |
| `frontend/src/components/StageChip.tsx`, `StatusChip.tsx`, `TypeIcon.tsx` | Show the label from `t` |
| `frontend/src/lib/format.test.ts` | Existing tests move to `makeFormat('en-US')`. Per-language tests are listed under Proof |

### Part D: Shell, sign-in, menu and errors (frontend)

| File | Change |
| --- | --- |
| `frontend/src/components/Rail.tsx`, `TopBar.tsx`, `PageHeader.tsx` | Text from `t` |
| `frontend/src/components/Rail.css` | The width is `var(--rail-width)`, 76 px by default. A rule per language on `:root[lang='es']`, `fr`, `de` and `nl` sets the width that language's longest section name needs, 100 px at most. English keeps 76 px, so it looks as it does today. The widths are measured in Phase 7, and nothing in JavaScript changes them |
| `frontend/src/components/UserMenu.tsx`, `UserMenu.css` | A "Language" section under "Theme": a `RadioGroup` of the five languages, each in its own name, current one checked. Choosing applies at once and keeps the menu open, as the theme does |
| `frontend/src/auth/SignIn.tsx`, `AuthProvider.tsx` | Labels and messages from `t`, including "Your session has ended. Sign in again." |
| `frontend/src/api/client.ts` | `ApiError` also holds `code` and `values` |
| `frontend/src/i18n/errorText.ts` (new) | `errorText(error, t)`: the translated message for a known code, else the error's own message, else "Something went wrong. Try again." |
| `frontend/src/components/FormDialog.tsx`, `ConfirmDialog.tsx`, `Field.tsx` | Their own text from `t`. A failed save shows `errorText` |
| `frontend/src/components/DataTable.tsx`, `Picker.tsx`, `DealList.tsx`, `AddedBy.tsx` | Their text from `t` |

### Part E: Forms and delete messages (frontend)

| File | Change |
| --- | --- |
| `frontend/src/forms/deleteMessages.ts`, `DeleteDialogs.tsx` | Messages built from catalog entries with counts, so each language gets its own plural forms. The functions take `t` |
| `frontend/src/forms/OrganizationForm.tsx`, `ContactForm.tsx`, `DealForm.tsx`, `ActivityForm.tsx` | Labels, errors, placeholders and confirmations from `t` |

### Part F: Pages, pipeline, timeline and search (frontend)

| File | Change |
| --- | --- |
| `frontend/src/pages/Organizations.tsx`, `Contacts.tsx`, `Deals.tsx`, `OrganizationDetail.tsx`, `ContactDetail.tsx`, `DealDetail.tsx` | Headings, column headings, filters, empty states and buttons from `t`, money and dates from `useFormat()` |
| `frontend/src/pages/Pipeline.tsx`, `frontend/src/pipeline/Column.tsx`, `DealCard.tsx`, `boardMath.ts` | Text from `t`, including the failed-move message and the keyboard announcements. `boardMath.ts` keeps stage keys |
| `frontend/src/components/Timeline.tsx` | "Moved from Proposal to Negotiation", the activity entries, "Overdue" and the delete message from `t` |
| `frontend/src/search/SearchBox.tsx` | Placeholder, group headings and "No matches" from `t` |

### Part G: Dashboard (frontend)

| File | Change |
| --- | --- |
| `frontend/src/pages/Dashboard.tsx`, `frontend/src/dashboard/SummaryBand.tsx`, `FollowUps.tsx`, `RecentActivity.tsx`, `Funnel.tsx`, `RevenueChart.tsx`, `WonLostChart.tsx` | Titles, labels, tooltips, "3d late", "Today" and "No follow-ups due this week." from `t`. Figures from `useFormat()` |
| `frontend/src/dashboard/chartParts.tsx` | The month formatters take the locale |

### Part H: The four translations

| File | Change |
| --- | --- |
| `frontend/src/i18n/catalogs/es.ts`, `fr.ts`, `de.ts`, `nl.ts` | Every message, in the brand's tone, with the polite form where a sentence addresses the person |

### Part I: End-to-end tests and screenshots

| File | Change |
| --- | --- |
| `e2e/language.spec.ts` (new) | Listed under Proof |
| `e2e/fixtures.ts` | A helper that picks a language in the menu, and one that finds text cut off or overlapping |
| `docs/changes/multi-lingual/*.png` (new) | The dashboard and the pipeline in each language |

### Part J: Docs

| File | Change |
| --- | --- |
| `docs/STATUS.md` | What's done, and the counts |
| `docs/changes/multi-lingual/plan.md` | Kept in step with what was built |

## Order of work

Run `npm run check:quick` at the end of every phase. From Phase 1 to Phase 5, every existing test passes untouched, apart from the files named: English is the default and must look exactly as it does today.

1. **The core (Part B).** Tests first for `translate`, `readLanguage` and the provider. English catalog with only the language names. `index.html` script. The app still shows all its text as before.
2. **Formatting (Part C).** Tests first for `makeFormat` in each language. Move the callers to `useFormat()`. Stage, status and type labels move to the catalog. English tests stay green, which proves English didn't change.
3. **Error codes (Part A, then `errorText` from Part D).** Backend tests first. The existing backend tests, which check `detail`, stay as they are.
4. **Text, one area at a time, English only.** Shell, sign-in and menu (D). Forms and delete messages (E). Pages, pipeline, timeline and search (F). Dashboard (G). After each area, the area's existing tests pass in English with no edit but the render helper.
5. **The language menu (UserMenu).** Choosing a language works with the English catalog and one test catalog, so the switch itself is proven before any translation exists.
6. **Translations (Part H).** Spanish first, as the template, then French, German and Dutch. The parity test runs the whole time.
7. **Look at each language (Part I).** The end-to-end tests, the overflow check, and every page by eye in each language, in both modes. Measure each language's rail width, set it in `Rail.css`, and shorten wording where something still doesn't fit. Screenshots saved.
8. **Docs and `npm run check`.**

## Risks

- **English left behind.** A string missed during conversion shows in English in every language, and no test can see it. Mitigations: a unit test that no message in another language equals its English one (with a short allowed list, such as "Email"); `git grep` for JSX text and quoted sentences in each converted file before moving on; and the by-eye pass in every language, which is the real check.
- **Many call sites.** About 45 files change, and most of the change is mechanical. The risk is a slip in one. The English tests that stay green through Phases 2 to 5 are the guard.
- **Text that doesn't fit.** The icon rail is 76 px wide, and "Organizaciones" or "Organisationen" won't fit at its size. The rail is wider in the other languages, as wide as its longest label needs, up to 100 px, with the width set by a rule on the page's `lang`. If a label still doesn't fit at 100 px, its wording is shortened. The cost is that the content area is up to 24 px narrower in those languages, which the pages must still fit at 1280 px. The summary band, chips, buttons and table headings are also tight, and there the wording or the wrapping gives way first. The overflow check fails the build if anything is cut off.
- **Date pickers.** The browser draws its own date and date-time inputs in the browser's language, not the app's, and the app can't change that. Their labels are ours, and their contents are the browser's. The spec doesn't promise otherwise.
- **Switching with a form open.** Anything that remounts loses what was typed. The provider changes a context value and nothing else, and a test types in a form, switches language and checks the text is still there.
- **Untranslated errors.** A new backend error with no code shows in English everywhere. A backend test fails if any error raised in the app has no code, and a frontend test fails if a code has no message in a language.
- **Translation quality.** The catalogs are written by the coding agent. A native speaker should read each before release. Stage names (Proposal, Negotiation) and CRM words are the likeliest to read oddly.
- **Plural rules.** French counts 0 as singular, and a translator may expect otherwise. The test for each language's forms uses 0, 1, 2 and 5 on `Intl.PluralRules`, not hand-written rules.
- **ICU differences.** Node and Chrome can format a locale slightly differently. Unit tests compare with `Intl` for the same locale instead of fixed strings, apart from a few that check a separator or the sign's place.

What was decided against:

- **i18next or a similar library.** More code and a dependency, for five languages with singular and plural only.
- **The language in a request header, with the backend translating.** It needs a catalog on the backend as well, and every new message is written twice. Codes keep all the wording in one place.
- **Remounting the app on a switch, keyed by language.** It's the simplest way to re-render everything, and it loses open forms.
- **Choosing the language from the browser's own setting.** The intent says English first.

## Proof

Every unit test runs in under a second.

### Backend (`test_error_codes.py`)

- A request for a record that doesn't exist answers 404 with code `not_found` and `{record: "deal"}`, and the same English `detail` as before.
- A link to a missing organization or contact answers 400 with `link_missing` and its record.
- Deleting an organization that has deals answers 409 with `organization_has_deals`, `{name, count}` and the same `detail`.
- An activity with two parents answers 400 with `activity_one_parent`.
- A missing field answers 400 with `invalid`, `{field: "name", kind: "required"}`. Any other validation problem has `kind: "other"`.
- No token answers 401 with `unauthorized`. An unreachable key set answers 503 with `unavailable`.
- Every error class raised anywhere in `backend/` is given a code, found by reading the source, so a new error can't skip it.

### Frontend unit tests

- `translate`: fills values; picks the one and many forms for 0, 1, 2 and 5 in each language from `Intl.PluralRules`; a missing value leaves its `{name}` visible.
- `languages`: English when nothing, or something invalid, is stored; each valid language is read back; `applyLanguage` sets `<html lang>` and the stored value.
- `I18nProvider`: `t` answers in the chosen language; `setLanguage` re-renders a consumer without remounting it (an input's value and focus survive).
- Catalogs: each language has exactly English's keys; each message has the same `{placeholders}` as English; no message equals its English one except an allowed few; no message ends with an exclamation mark.
- `format`: for each language, money is whole dollars with the dollar sign, a date has the right month name, a time is 12-hour in English and 24-hour in the others, and the compact money form holds "55" for 55,000 in every language. Run west of UTC, as the existing tests do.
- `formatWhen`: "Just now", minutes, hours, "Yesterday" and a date, in each language, with the one and many forms.
- `deleteMessages`: every message in each language names the record and gives the counts, with the right plural form.
- `errorText`: a known code gives the translated message with its values; an unknown code gives `detail`; no code gives the fallback.
- `UserMenu`: lists the five languages by their own names; the current one is checked; choosing one switches the menu's own text and keeps the menu open.
- `SignIn`: its labels, the wrong-password message and "Your session has ended. Sign in again." follow the stored language.
- Existing component and page tests pass unchanged in English.

### End-to-end (`language.spec.ts`)

Every test starts signed in as Ada Tester, in English, and fails on any console error.

- Choosing each of the four other languages in the menu changes the rail, the page heading, a table heading and the "New …" button at once, with no reload. Choosing English puts them back.
- The choice is still there after a reload, and after a restart of the browser context, on every page.
- A form opened in English and half filled keeps its text when the language is switched, and its labels change.
- A refused delete (an organization with deals) shows its message in the chosen language, with the count. A move that fails and a wrong password show theirs.
- Signed out, the sign-in screen is in the saved language.
- The stage chips, the funnel, the follow-ups and the charts' labels change.
- In each language, on the dashboard, each table, the pipeline and a detail page, nothing is cut off and nothing overlaps (the overflow check), with a window 1280 pixels wide, in light and in dark.
- The data the person typed, such as a deal's name, is not changed by the switch.
- The rail is 76 px wide in English, no wider than 100 px in any language, and in each language wide enough that every label is whole. The dashboard and the pipeline still fit at 1280 px with the widest rail.

### By eye, with Supabase (Phase 7)

Every section, in each language and both modes, signed in against Supabase: nothing cut off or overlapping, no English left behind, dates and money written the language's way, the console clean. Screenshots of the dashboard and the pipeline in each language are in `docs/changes/multi-lingual/`.


## As built (departures from this plan)

- `errorText`: an `ApiError` with no code shows its own message. The client uses the code `generic` when a reply has no string `detail`.
- `watchLanguage` listens for the `storage` event, so a change in another tab applies at once. A modal form blocks the menu, so another tab is the only way to change the language under an open form.
- New files: `i18n/fill.tsx` (puts elements into `{placeholder}` positions), `pipeline/announcements.ts` (translated drag-and-drop announcements), and a `Catalog` type in `catalogs/en.ts`.
- The e2e helpers (`chooseLanguage`, `findLayoutProblems`) are in `e2e/helpers.ts`, not `fixtures.ts`.
- `DataTable`'s `noun` is `'organization' | 'contact' | 'deal'`; `funnelGeometry`'s `kept` is a number, `'–'` or `null`; `Field` and `Errors` hold `MessageKey`s so errors re-translate.
- Delete messages reuse `error.organization_has_deals`. `field.*` keys label forms too.
- Layout fixes found by `findLayoutProblems` and by eye: rail widths per language in `Rail.css`; the stage-bars grid sizes its columns to its content; the revenue chart's axis is as wide as its labels (`axisWidth`); the funnel's value column is 112px; follow-up dates wrap; a deal card's amount and date wrap onto two lines instead of colliding.
