---
paths:
  - "**/*.{ts,tsx}"
---

# Code style

Before writing or refactoring components, hooks, state updates or cache updates, load the skills `functional-react` (immutability) and `component-structure` (file and body order, no needless abstraction). Hooks and effects: `react-hooks`. Queries, mutations and cache: `tanstack-query`.

These rules apply to every line you write. Don't rewrite existing code only to make it comply unless the user asks.

Lo mecánico lo hace cumplir ESLint (`{lint_config}` y el plugin `{lint_rules_dir}`): el mensaje de cada error dice la causa y el arreglo, y no se repite aquí. Esta rule guarda solo lo que pide juicio.

## TypeScript

- Components, hooks and module-level helpers are `function` declarations. Handlers and callbacks inside them are arrow consts. Services are object literals of arrow methods.
- No `as` except to narrow `unknown` after a runtime check.
- `interface` for object shapes, `type` for unions. Declare types at module level, never inside a function body.
- Prefer `satisfies`, discriminated unions with a `kind` field, exhaustive `switch` statements and type predicates over assertions.
- Only `.ts` and `.tsx` for new code. No `eval`, `new Function` or `for…in` on arrays.
- A value with three or more branches is a named pure `function` at module level with early returns. JSX that switches between loading, error, empty and content derives one `status` value and renders one `{status === "loading" && ...}` block per state. Skill `functional-react`.
- Plain, well-known patterns only: no clever tricks (IIFE, `void` expressions, comma operators, `!!` chains, `&&` used for side effects, ref flags, getters with effects). If the straightforward version needs more lines, write more lines.
- Synchronous functions never return `undefined`: a concrete value of the declared type, or `null` when the absence is real. Optional fields of third-party option objects are omitted with a conditional spread, not set to `undefined`.
- No magic numbers or strings: extract named constants. Remove unused exports.

### Exact data shapes

Types say exactly what the data is, so TypeScript catches every place a change touches.

- No optional fields (`?:`) or optional parameters in domain types, state, atoms, configs, hook options or function signatures. A value that can be missing is `T | null` and is always written, even as `null`.
- Fields that only exist in one variant form a discriminated union, never several optionals checked with `!== undefined`: `fill: { kind: "solid"; color: string } | { kind: "image"; src: string }`, not `color?: string` plus `src?: string`.
- Data from outside (API, request bodies, query params, `localStorage`, files, persisted cache, database documents) is parsed once at the boundary into the exact type; inside the app the types are trusted, without defensive `?.` or `??`.
- When a shape changes, update every producer and consumer in the same change. Never add an optional field or a default to avoid touching call sites, and never keep a field nobody sets.
- Allowed exceptions: third-party option objects, DOM and library props a component passes through (`className`, `children`, `onClick`), API types that mirror what the backend really omits, and partial lookups keyed by id (`Partial<Record<Id, Value>>`).

## Immutability

Data is never mutated after it is created. Memoization (React, the Compiler, Jotai, the query cache) compares by reference, so a mutated value renders stale UI and a mutated cache entry corrupts every reader.

- Build values with expressions, `map`, `filter`, `reduce`, `flatMap`, `Object.fromEntries`, a function that returns the value, and a chained `reduce` for sequential async work.
- Never mutate or reassign state, props, hook results, query cache data, atom values, function parameters or module constants.
- No property assignment (`shape.x = x`, `rows[index] = row`), no `delete`, no `Object.assign` onto an existing object. Use `{ ...shape, x }` and rest destructuring to drop keys.
- No mutable module state: no module-level `let`, caches in variables or flags. State lives in React, atoms or the query cache.
- A `forEach` that writes to an outer variable is a `map`, `filter` or `reduce`. `forEach` is only for side effects at the edges.
- Selection state is a `string[]` of ids handled with `includes` and `filter`, never a `Set`.
- Type received data as read-only where it's cheap (`readonly` fields, `readonly T[]` parameters) and catalogues `as const`.
- Pure functions in utils: same input, same output. No `Date.now()`, `new Date()` or `Math.random()` inside; pass `now` or the id in.
- The only exception is a library API that requires mutation (an HTTP interceptor's `config`, a canvas node inside its own event handler, a request object in middleware).

## React

- No prop drilling: a component that needs app-level data (current user, route params, global atoms, cached queries, feature hooks) calls the hook itself instead of receiving it as a prop, and no value is forwarded through a component that doesn't use it. Skill `component-structure`.
- Where the framework has Server and Client Components, client files start with `"use client"` and the boundary stays as low in the tree as the hooks allow.
- Forms follow the form library the surrounding code uses; don't introduce a second one.

## Styling

- Use the project's styling system (`{styles_dir}`) and its tokens. Inline styles only for values computed at runtime.
- Never `!important`; fix specificity through class order or structure. No global selectors outside the global stylesheet.

## Strings and config

- When `{i18n}` is set, UI text goes through it, with every key in every locale.
- API paths and environment values come from their central module; never hardcode them.

## Before finishing

`{lint_fix}` and `{format}` on the files you touched, then `{lint_all}` and `{typecheck}`. Skill: `format-code`. Never format the whole project.
