# Spec: Deals

Part of `docs/spec.md`.

## Deal

A potential sale.

| Field | Rules |
| --- | --- |
| name | Required |
| organization | Required |
| main contact | Optional. Any contact can be chosen; the picker lists the organization's contacts first |
| stage | New, Qualified, Proposal, Negotiation, Won or Lost. Default New |
| value | Required, whole US dollars, from $0 to $1 trillion |
| probability | 0 to 100 percent. Default is the stage's usual probability |
| close date | Required. The expected close date while the deal is open, the actual one once it's closed. Default 30 days from today for a new open deal |
| position | Its place in its pipeline column. Managed by the app |

Usual probability by stage: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

- **Open** stages are New, Qualified, Proposal and Negotiation. **Closed** stages are Won and Lost.
- **Expected revenue** of a deal is its value times its probability.
- **Late:** an open deal whose close date is before today.
- **Changing stage**, by dragging a card or by editing the deal:
  - records a stage change (from, to, when)
  - sets probability to the new stage's usual probability, even if it was set by hand
  - on moving to Won or Lost, sets the close date to today. It can be edited afterwards, and revenue won counts in the month of that date
  - on moving to Won, makes the main contact a customer
  - when made by editing, puts the deal at the top of its new column
- Editing a deal's probability by hand without changing its stage keeps the new value.
- A new deal goes to the top of its column.
- **Reopening** a closed deal, by moving it from Won or Lost back to an open stage, gives it that stage's usual probability. Its close date is kept and becomes the expected close date again, so the deal may show as late at once.

## Deals (`/deals`, `/deals/:id`)

Table columns: Name, Organization, Main contact, Stage (chip), Value, Probability, Expected revenue, Close date. A late deal shows a Raspberry "Late" chip beside its close date. The detail page shows the deal's fields, links to its organization and contact, "Log activity", and its timeline. It shows who added and last changed the deal. It has Edit and Delete.
