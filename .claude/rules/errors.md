---
paths:
  - "**/*.{ts,tsx}"
---

# Errors, monitoring and missing data

## Where errors get reported

- When `{error_monitoring}` is set, failed requests are reported once, at the shared HTTP client (an interceptor), with method, URL, status and a sanitized body. Services and hooks don't report them again.
- Data that breaks the contract without an HTTP error is reported through the project's single reporting helper, with an English message as the title and the ids needed to reproduce it. Features never call the monitoring SDK directly.
- Without monitoring, the same cases surface to the user (error state or toast) and, on the server, as a structured error response.

## What the user sees

- Every failed mutation shows an error toast (or the project's equivalent) in its `onError`; confirmations use a success toast.
- Every failed query renders an error state with retry. Empty results render an empty state with its reason.
- Retries live in one place (the query client defaults): no retry for 4xx client errors, backoff for 429, a few retries for network errors. Set `retry` on a query only when it needs something different.

## Throwing

- Services return typed promises and let errors propagate. No `try/catch` that turns a failure into `undefined`, `false` or a default value; the hook or component decides what the user sees.
- Throw inside `queryFn`, `mutationFn`, a service, an API handler, or a pure function they call. Never throw from event handlers, effects, `onSuccess` or `onError`: show a toast or an error state and return.
- Every `catch` reports, shows feedback or rethrows. Error messages in English, with the original error as `cause`. Wrap `JSON.parse` in `try`.
- API route handlers answer every failure with a status and a structured body (`{ error: { code, message } }` or the project's existing shape); never a 200 with an error inside, never a stack trace to the client.
- No mixing `await` with `.then()` in one function.

## No silent fallbacks

- Never invent a value for missing data (the literal fallbacks are lint errors; placeholder names and defaults built elsewhere are not): detect it, report it, then render the empty or error state or skip the operation.
- `?? []` is for data that hasn't loaded yet (`query.data?.items ?? []`), not for a field the contract says always arrives.
- Don't report expected outcomes: an empty list with its empty state, or a cancelled request.

## Resilience

The goal is not code that never fails but code that survives failure: when something goes wrong, the app keeps working, tells the user and offers a way out.

- Every async operation (request, upload, file or image load, lazy library load, autosave, navigation, timer) can fail, take too long, or finish after its screen, tab or selection is gone. Each one has a defined path for all three: an error the user sees with a way to retry or leave; a loading state with a limit; and cancellation (the `signal` TanStack passes to `queryFn`, effect cleanup, `AbortController`, results checked against the current id) so late results never land on the wrong view.
- Model async state as a union with `kind` (`idle | loading | ready | failed`), not as combined booleans, so every state is handled and an impossible mix can't exist.
- A failure in one piece degrades only that piece: the panel or card shows its error state with retry, the rest of the screen keeps working. The page never goes blank, and the user is never stuck without an action. Unsaved user work is never lost to a failed save: keep it and offer retry.
- Plans and reviews list the failure modes of each piece and how each is handled; a piece without a failure path is not done.
