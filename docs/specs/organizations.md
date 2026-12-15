# Spec: Organizations

Part of `docs/spec.md`.

## Organization

A company we do business with. It has many contacts and many deals.

| Field | Rules |
| --- | --- |
| name | Required |
| website | Optional. Shown as a link in the table and on the detail page, with `https://` added if it has no `http://` or `https://` |
| industry | Optional free text, suggested from industries already used |
| notes | Optional, multi-line |

## Organizations (`/organizations`, `/organizations/:id`)

Table columns: Name, Industry, Website, Contacts (count), Open deals (count), Open value. The detail page shows the organization's fields and notes, its contacts in a small table with "New contact", and its deals in a small table with their stage chips and "New deal". It shows who added and last changed the organization. It has Edit and Delete.
