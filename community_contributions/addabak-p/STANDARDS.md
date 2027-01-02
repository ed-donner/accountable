Follow these coding guidelines:

## Non-Negotiables
1. Keep changes strictly scoped to the requested feature or fix. Modify only files required by the task; do not refactor unrelated modules, rename public symbols, or weaken/delete existing tests to make a suite pass
2. Never return ORM entities from FastAPI endpoints; use explicit Pydantic response schemas.
3. Match `async def` to non-blocking I/O; offload CPU-heavy work to background jobs.
4. Do not introduce `any`, unguarded `!`, or hand-maintained API DTO copies in React.
5. Never alter existing tests to bypass failures; add regression tests for bug fixes.


## Apply to every repo:
- Be thoughtful and careful about naming things so that code is expressive and easy to read
- Dont comment out unused code, delete it.
- Favor short functions and methods with one purpose
- Make code readable so that only short comments are needed, and mostly comment the why
- Clean abstractions with clear separation of concenrs, but dont abstract before its needed
- Avoid brittle tests that are ties to implementation specifics
- Before finishing a task, run linters, type-checkers, and targeted tests—and report exact commands executed and any skipped checks


