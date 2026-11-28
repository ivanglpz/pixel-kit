---
paths:
  - "**/*.{ts,tsx}"
---

# Testing

The test policy, the tests folder and the commands are in `.claude/project.md` (`Test policy`, `{tests_dir}`, `{test_files}`, `{test_all}`). When they are `none`, don't write or run tests unless the user asks: verify with `{typecheck}` and `{lint_fix}`, and say which scenarios a test would cover. Load the skill `testing` before writing or planning tests.

- Code with logic gets tests: calculations, transformations, geometry and tree operations, dates, permissions and gating, query keys and invalidations, services, error handling, API handlers, reducers and state transitions (undo/redo). Copy, styles, className, layout and icons don't.
- Every test protects a real scenario that can happen in production. At most 10 cases for the whole request (usually 3 to 6), decided by the approved spec or the bug, never an exhaustive matrix.
- Tests come from what was asked, not from the code already written: in a fix, the test that reproduces the bug is written and fails before the fix; in a feature, the cases are in the approved spec and are written before the code. The task's single writer (main session or `implementer`) writes and runs them and owns the shared test support; `reviewer` checks they match the spec.
- Fix: a tagged test (`[B#]` bug, `[S#]` security) that reproduces the bug's scenario; it stays as the regression test.
- Refactor: no new tests; the existing ones stay green.
- Run the task's files with `{test_files}`; `{test_all}` when closing a feature or touching shared test support.
- No real backend, database, browser or dev server: every request is mocked.
- Tests live where `{tests_dir}` says and import app code through the path alias, never with relative paths into the source tree. App code never imports from tests.
