# Coding Standards

## General Principles

- **Thoughtful Naming**: Code should read like natural language. Variable and function names must be descriptive enough to explain their purpose without needing comments.
- **Avoid Over-Commenting**: Do not comment on _what_ the code is doing (the code itself shows that). Comment on _why_ it is doing it if the business logic is not obvious.
- **Clean Abstractions**: Create abstractions only when there are at least 2-3 clear examples that warrant it. Avoid premature abstraction which leads to over-engineering.
- **Separation of Concerns**: Keep logic separated. UI components should not contain heavy business logic; services should not know about UI details.

## Testing

- **Avoid Brittle Tests**: Do not tie tests to implementation specifics (e.g., internal variable names or private methods). Test behavior and outcomes, not internal structure.
- **High Coverage**: Aim for high unit test coverage to ensure reliability.

## Code Hygiene

- **Delete, Don't Comment Out**: Never leave commented-out code in the repository. If code is not needed, delete it. Git history preserves the past.
- **Consistent Formatting**: All code must adhere to the project's formatting rules (enforced by Prettier/Ruff).
