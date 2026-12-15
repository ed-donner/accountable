# Spec: Contacts

Part of `docs/spec.md`.

## Contact

A person we deal with. A lead is a contact with the lead status, so there's no separate list of leads.

| Field | Rules |
| --- | --- |
| name | Required |
| email | Optional, must look like an email address |
| phone | Optional |
| job title | Optional |
| organization | Optional, so a lone lead can be added quickly |
| status | Lead, Qualified or Customer. Default Lead |

Status is set by hand, except that when a deal moves to Won, its main contact's status becomes Customer. Reopening the deal later leaves them a customer.

## Contacts (`/contacts`, `/contacts/:id`)

Table columns: Name, Organization, Job title, Email, Phone, Status (chip). Above the table, a status filter with four options: All, Lead, Qualified, Customer, each with its count. The filter is kept in the address (`?status=lead`). The detail page shows the contact's fields, a link to their organization, their deals with "New deal", "Log activity", and their timeline. It shows who added and last changed the contact. It has Edit and Delete.
