# Spec: Screens and shared UI

Part of `docs/spec.md`.

A slim Midnight icon rail on the left links to the five sections. Above each page, a top bar holds the search box (see `search.md`) on the left and the user menu on the right (see `accounts.md`). The top bar sits on the page background, with no line under it. Each page has a heading with its main actions on the right, such as "New deal". Signed out, none of this shows, only the sign-in screen. All the text on these screens is in the chosen language (see `languages.md`).

## Tables

Every table has:

- a search box that matches any visible text column, case-insensitive, as you type
- sorting by clicking a column heading: first click ascending, second descending, with an arrow showing the direction
- a "New …" button that opens the form
- on each row, Edit and Delete in an actions menu at the end; clicking anywhere else on the row opens the record
- each record's name as a link, so the keyboard can open it too
- numbers and money right-aligned in JetBrains Mono
- an empty state for "no records" and another for "no matches"

Default sort: name ascending, except deals, which sort by close date ascending.

## Forms

Add and edit happen in a dialog over the current page. Required fields are marked. Errors show under the field when you try to save. If the save itself fails, its message shows inside the form and the dialog stays open. Saving closes the dialog, shows a short confirmation at the top center of the page ("Deal saved") and refreshes what's on screen. Escape or Cancel closes without saving, and focus goes back to what opened the dialog. Organization and contact pickers are selects you can type into to search. Optional pickers start with "No organization" or "No contact" to clear the choice.

The activity form has the type as a three-way switch (Note, Call, Email), the description, "happened at" (default now), and an optional follow-up date. When editing an activity with a follow-up, it also has "Follow-up done". It is always linked to the record it's opened from.
