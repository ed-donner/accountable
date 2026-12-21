# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong. Look hardest at failed saves, quick repeated moves on the pipeline, dates at month and year ends, and rules that the frontend and backend both apply.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't. There's no sign-in yet, so the app must only be reachable from the computer it runs on.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra. If the documents disagree with each other or with `docs/intent.md`, report that instead of choosing one.

## Findings

For each finding, give the file and line, what goes wrong, and the steps or input that cause it. If it couldn't be confirmed from the code or by running it, say so.

Report problems that were there before the change in a separate list. They don't block the merge.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change does any of these:

- breaks behavior that should work, or leaves out something the spec requires
- loses or corrupts saved data, or shows a wrong figure
- leaks data
- breaks a rule in `AGENTS.md`
- adds or changes a business rule without a test that would fail if the rule broke

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
