# Spec: Dashboard

Part of `docs/spec.md`.

## Dashboard (`/`)

The landing page: how sales are going at a glance. Its heading shows today's date and a "New deal" button.

At the top, a Midnight summary band holds four figures and the pipeline-by-stage bars:

| Figure | Definition |
| --- | --- |
| Revenue won this month | Value of deals won with a close date this month, with the change from last month |
| Open pipeline | Total value of open deals, with how many there are |
| Expected revenue | Sum of open deals' expected revenue |
| Win rate | Won ÷ (won + lost), for deals closed in the last 12 months, with both counts. "–" when none have closed |

Charts, all over the last 12 months ending with the current month:

- **Revenue won (line chart):** value of deals won in each month, as a Sea Green line with a light area fill under it, and the current month's value labeled on the line.
- **Deals won and lost (bar chart):** count of deals won (Sea Green) and lost (Sea Mist) in each month, side by side. The axis stops at the busiest month.
- **Sales funnel (pipeline visual):** for each stage from New to Won, the value of deals that reached it, as a classic funnel: centered bands narrowing from top to bottom in the stage colors, joined by faint tapers, with the stage name on the left and the value and share kept from the stage before on the right. Each band has a tooltip on hover. A deal reached a stage if its current stage, or any stage in its history, is that stage or later in the order New, Qualified, Proposal, Negotiation, Won. A lost deal counts up to the furthest stage it reached before Lost.
- **Expected revenue by open stage (in the summary band):** one horizontal bar per open stage, labeled with the stage and its expected revenue. Negotiation's bar is Sea Mist here, since Midnight doesn't show on the band. Clicking it opens the pipeline.

Lists:

- **Follow-ups:** a tall column on the right, overdue first (oldest first, on a faint Raspberry tint, with "3d late" in Raspberry), then "Next 7 days" (soonest first, with "Today" for today). Each shows the type icon, the description, the contact or deal it's on (as a link), the date, and a checkbox to mark it done. When it's marked done it leaves the list. An empty list says "No follow-ups due this week."
- **Recent activity:** the 10 newest timeline entries across all records, activities and stage changes, as a table with What, On (a link to the record) and When ("Just now", "2 hours ago", "Yesterday" or "Mar 4").

Every figure is worked out by the backend from the data on each visit, so it always matches the data.
