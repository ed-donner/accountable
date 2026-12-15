# Spec: Search

Part of `docs/spec.md`.

A search box in the top bar, on every page when signed in, finds any organization, contact or deal.

- The box is on the left of the top bar, up to 480 px wide, with a Lucide search icon and the placeholder "Search organizations, contacts and deals".
- Matching ignores case and finds part of a name, anywhere in it: "ac" finds "Acme" and "Pacific Freight". It matches the name of an organization, a contact or a deal, and nothing else. It works the same on SQLite and Postgres.
- Results show as you type, in a panel under the box, grouped as Organizations, Contacts and Deals, with at most 5 in each group. A group with no match is left out.
- Each result shows its name, with secondary text: an organization's industry, a contact's organization, a deal's organization. A deal also shows its stage chip.
- Choosing a result, by click or with Enter, opens its detail page and closes the panel. The arrow keys move through the results across the groups, and Escape closes the panel and keeps what was typed.
- With nothing typed, there is no panel. When nothing matches, the panel says "No matches" in Instrument Serif.
- The search boxes in the tables stay as they are and still filter that table only.
