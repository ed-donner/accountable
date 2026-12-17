# Spec: Records

Part of `docs/spec.md`.

All money is in US dollars, stored as whole dollars. Dates follow the time zone of the person's browser, which it sends with each request because the server's clock is UTC, and "today" means the date there. Stages, statuses and activity types are stored and sent as lowercase keys (`proposal`, `lead`, `call`), and the frontend shows them as labels, in the chosen language. Money, dates and numbers are shown the way that language writes them (see `languages.md`). Each organization, contact, deal and activity also records who added it and who last changed it (see `accounts.md`).

## Deleting

Deleting always asks first. The confirmation names the record and says what happens to the linked records, with counts:

- **Organization with deals:** it can't be deleted. The dialog says "Acme has 3 deals. Move or delete them before deleting Acme." and offers only Close.
- **Organization with no deals:** "Delete Acme? Its 4 contacts will be kept, with no organization."
- **Contact:** "Delete Jane Doe? Their 6 activities will be deleted. Their 2 deals will be kept, with no main contact." Only the activities logged on the contact are deleted; activities logged on their deals stay with the deals.
- **Deal:** "Delete Acme renewal? Its 5 activities and its stage history will be deleted."
- **Activity:** "Delete this call?"
