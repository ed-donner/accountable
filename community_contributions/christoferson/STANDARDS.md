# Code Review Rules

Review only changed code. For each violation, report the rule ID, file and line,
a one-sentence reason, and a suggested fix. If unsure, don't report it.

Severity: MUST = blocks. SHOULD = warning.

## Naming
- N1 (SHOULD): Names state purpose or content. Flag vague names (`data`, `tmp`,
  `handle`, `process`, `Manager`) when a more specific one is evident.
- N2 (MUST): Names match behavior. Flag, for example, a `get*` function that
  mutates state.
- N3 (SHOULD): Booleans read as true/false statements (`isActive`, `hasAccess`).
- Exception: conventional short names in small scopes (`i`, `x`, `err`).

## Dead code
- D1 (MUST): No commented-out code.
- D2 (MUST): No unused imports, variables, parameters, or unreachable code.
- Exception: parameters required by an interface or framework.

## Functions
- F1 (SHOULD): Each function has one purpose. Flag it if describing it accurately
  requires "and", or if it mixes business logic with I/O.
- F2 (SHOULD): Flag functions over 40 lines or nested more than 3 levels deep.
- Exception: linear code that splitting would make harder to follow.

## Comments
- C1 (SHOULD): Comments explain why: constraints, tradeoffs, or workarounds.
  Flag comments that restate the code.
- C2 (SHOULD): If a comment explains what code does, suggest a rename or
  extraction instead.
- Exception: public API docs, licenses, and tool directives.

## Abstraction
- A1 (SHOULD): Each module has one area of responsibility. Flag business logic in
  UI, transport, or persistence layers.
- A2 (SHOULD): No speculative abstraction. Flag interfaces, factories, or options
  with only one current use, unless they isolate an external dependency or
  enable testing.
- A3 (SHOULD): Suggest extracting duplication only after 3 occurrences that would
  change for the same reason.

## Tests
- T1 (MUST): Tests assert observable behavior: return values, state, or external
  effects. Flag tests of private methods or internal call order.
- T2 (SHOULD): Mock only external boundaries such as network, clock, or
  third-party services.
- T3 (SHOULD): Test names describe the scenario and expected result.
- Check: would this test survive a refactor that preserves behavior? If not, flag it.