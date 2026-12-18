# Spec: Activities and timelines

Part of `docs/spec.md`.

## Activity

Something that happened, or needs to happen, with a contact or deal.

| Field | Rules |
| --- | --- |
| type | Note, Call or Email |
| linked to | Exactly one contact or one deal: the record it was logged from |
| description | Required, multi-line |
| happened at | Date and time. Default now |
| follow-up date | Optional date |
| done | Only for activities with a follow-up. Default not done. An activity with no follow-up date is never done, so removing the follow-up date clears it |

- **Overdue follow-up:** not done, and its follow-up date is before today.
- **Upcoming follow-up:** not done, and due from today through 7 days from today.

## Stage change

Recorded by the app whenever a deal changes stage: the deal, the stage it moved from, the stage it moved to, and when. Stage changes are not activities: they can't be edited or deleted by hand, and they go when their deal is deleted. A deal created straight into a stage records no stage change.

## Timelines

A timeline lists activities and stage changes, newest first by when they happened.

- **Deal timeline:** activities logged on the deal and its stage changes.
- **Contact timeline:** activities logged on the contact, plus the activities and stage changes of every deal where they are the main contact. An entry from a deal shows the deal's name as a link. If a deal's main contact changes, the deal's entries move to the new contact's timeline.

Each activity entry shows an icon for its type, its description, when it happened, who added it (and who last changed it, if someone else), and its follow-up date with a done checkbox if it has one, marked "Overdue" when it is. It has Edit and Delete. A stage change entry reads "Moved from Proposal to Negotiation" with a small chip in each stage's color, and has no actions.
