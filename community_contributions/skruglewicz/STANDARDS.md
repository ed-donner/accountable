# Coding standards

How I want code written in this repo.

## What I like

- **Clear names.** A name says what a thing is, so a comment is rarely needed.
- **Short functions.** Each one does one job and reads easily from top to bottom.
- **Simple over clever.** Write the plainest code that works, even if it's a little longer.
- **Comments that say why.** Explain the reason for something surprising, not what the code does.

## What I won't accept

- **Unexplained dependencies.** No new library without a stated reason.
- **Hidden errors.** No catching an error and carrying on silently.
- **Copied code.** No repeating the same rule or logic in several places.
- **Dead or extra code.** Nothing unused, and nothing built just in case it's needed later.

## What good looks like

- **Tested behavior.** Every new behavior or bug fix comes with a test that would fail without it.
- **Small and focused.** A change does one thing, with no unrelated edits.
- **Fits the codebase.** It follows the patterns already used in the files around it.
