# Spec: Accounts and the user menu

Part of `docs/spec.md`.

A small team shares one Accountable. Everyone signs in, works on the same organizations, contacts, deals and activities, and can do everything: there are no roles or permissions.

## People

- Sign-in uses Supabase Auth with an email and password. People are added in Supabase's dashboard, and new sign-ups are turned off there. There is no sign-up page, no password reset, and no sign-in with Google or by magic link.
- A person's name is the `display_name` in their Supabase user metadata, set in the dashboard. Where there is none, their email address is shown in its place.
- Initials are the first letters of the first and last words of the name, in capitals. A one-word name, or an email address, gives its first two letters (for an email, the first two before the @).

## Signed out

- Every page shows the sign-in screen, and nothing else of the app. The address is kept, so after signing in the person lands on the page they asked for.
- Every API route refuses the request, except `GET /api/health`, which only reports that the API is up.
- The sign-in screen is a white card, rounded 16 px with no outline, centered on the page background. It holds the Accountable logo (a Sea Green rounded square with an "A"), the heading "Sign in to Accountable", Email and Password fields and a "Sign in" button in Sea Green with Midnight text. It follows the chosen theme, light, dark or system, and the chosen language (see `languages.md`).
- A wrong email or password shows "Wrong email or password" under the form, in Raspberry. If Supabase can't be reached it shows "Can't reach the sign-in service. Check your connection." The button is disabled while it signs in.

## Signed in

- The session is kept in the browser, so it's still there after a refresh and after a restart, until the person signs out.
- Every request to the backend carries the person's token. The backend checks it on every request and takes the user from it, never from anything the request says.
- If the token is refused and can't be renewed, the person goes back to the sign-in screen, with "Your session has ended. Sign in again." above the form, and the address is kept.

## Who added and changed a record

- Each organization, contact, deal and activity records who added it and who last changed it. Both come from the token, never from the request.
- The name is stored with the record as it was when the person made the change, so it stays when the person's name changes or their account is removed.
- Any edit counts as a change, including marking a follow-up done and moving a deal on the pipeline. A contact made a customer because their deal moved to Won is changed by the person who moved the deal. Other deals renumbered in a column because a card moved are not changed.
- Records from the sample data show "Sample data" as who added and changed them.
- The detail pages of organizations, contacts and deals show it under the heading, in secondary text: "Added by Dana Lee". When someone else changed it last, it adds "· Last changed by Sam Roy". Each activity in a timeline shows the same, after its date. Stage changes, and the tables, don't show it.

## User menu

- At the right end of the top bar, on every page, a round button in Sea Green with the person's initials in Midnight opens the menu. Its accessible name is "Account menu".
- The menu is a rounded panel like other menus. At the top it shows the person's name and, under it in secondary text, their email address.
- Under "Theme" are three choices with a Lucide icon each: Light (sun), Dark (moon) and System (monitor). The current one is marked. Choosing one applies at once and keeps the menu open.
- Under "Language" are the five languages, each written in its own language, with the current one marked. Choosing one applies at once and keeps the menu open (see `languages.md`).
- "Sign out" ends the session and shows the sign-in screen. It leaves the theme alone.
- It works with the keyboard: Enter or Space opens it, the arrow keys move, Escape closes it and focus goes back to the button.
