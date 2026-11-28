---
name: feature-architecture
description: Decides where every piece of code goes in a feature-based architecture (routes, features, shared, infrastructure, config, as mapped in .claude/project.md) so that each concern lives in one obvious file - endpoint, service, query or mutation hook, atom, pure util, reducer, component, view, public API - and the code stays easy to read, change and grow. Use when creating a feature, screen, endpoint, hook, service, atom, util or component, when deciding between a feature and shared, when a feature or folder grows, when exposing something to another feature, and when checking or auditing whether code follows the architecture. Also when the user says "feature based", "arquitectura", "dónde va esto", "separa responsabilidades", "está todo mezclado", "escalable" or "fácil de modificar".
---

# Feature-based architecture

The goal is that anyone can guess the file from the concern and the concern from the file. One concern per file, one owner per concept, and data that only flows in one direction:

```
endpoint → service (HTTP + mapping) → hook (query / atom) → component (JSX + handlers) → XxxView → route file
                                        ↑
                          utils (pure rules, reducers, transforms)
```

The project's folders are the `Paths` keys in `.claude/project.md`; layer boundaries in `.claude/rules/architecture.md`; names in `.claude/rules/naming.md`; order inside a file in the `component-structure` skill. This skill decides placement. When the existing layout differs, follow the existing layout for the folder you're in and propose the move instead of mixing styles.

## 1. Find the owner

Ask in order and stop at the first yes:

1. Is it routing, a route param, a layout or an API route handler? → `{routes_dir}`, and a page only renders a feature's `XxxView` or `XxxLayout`; a handler only validates, authorizes and calls a service.
2. Is it an HTTP client, the query client, i18n, monitoring, a provider or the database connection? → infrastructure.
3. Is it an endpoint path, a cache policy, an env var or an app constant? → config.
4. Does it name a domain concept? → the feature that owns that concept. Another feature that needs it imports it from the owner's public API; it never moves to shared.
5. Is it generic, with no domain word in its name or types, and used by two or more features? → `{shared_dir}`.
6. Otherwise → the feature where it's used, even if it might be reused some day. Move it when the second user appears.

A concept has one owner. When two features both render the same entity, its types belong to the feature that owns the data, and the other one imports them.

## 2. Where each piece goes

| I need to… | File | Rule |
|---|---|---|
| Call a new endpoint | The central endpoints module + a method in the resource's service | The service returns domain types, never raw HTTP responses |
| Map the API shape to the UI shape | Module-level `toX` mapper in the service file | `XxxResponse` in, domain type out |
| Read server data | `use<Resource>.ts` with `useQuery` | Exported `<NAME>_QUERY_KEY`, cache policy, `enabled` or `skipToken` for missing params |
| Write server data | `use<Action>.ts` with `useMutation` | Invalidates the owner's query keys; the component only calls `.mutate` and shows feedback |
| Hold client state shared across the tree | An atom in the feature's state folder (`{state_dir}`) | Read atoms for values, derived atoms for computations, write atoms for transitions |
| Combine several queries or atoms for a screen | One hook that composes the others | Returns named, ready-to-render values |
| Compute, filter, sort, group, format or validate domain data | `utils/<concept>.ts` | Pure function, no React, named verb plus object |
| Handle complex local UI state (wizard, picker, drag) | Reducer and initial state in `utils/<concept>.ts`, `useReducer` in the component | Events with a `kind` discriminant, the reducer is pure |
| A form schema | Next to the feature's types, with its inferred `XxxFormValues` | Constants it needs in the feature's constants file |
| Domain types | The feature's types file | Types only, plus schemas and the pure validators they need |
| Render a piece of UI | `components/<WhatItShows>.tsx` | Props in, JSX out, handlers that call hooks; no fetch, no domain rule |
| A full screen | `components/<Feature>View.tsx` | Composes the feature's components; the route renders only this |
| Hide UI by permission | The project's guard component or hook | Never inline role checks; the server checks too |
| Expose something to another feature or to routes | The public API (barrel or narrow entry point) | Section 4 |

A function that a component computes inline with more than a `map` or a ternary is a domain rule; it goes to utils. A hook or atom that does more than call services or hold state (sorting, grouping, building trees or series) moves that work to utils and calls it.

## 3. Growing without making a mess

- Feature folder: components, hooks, services, state, types, utils, public API. Create only the folders you need.
- When four or more files in a folder share a sub-concept, group them in a subfolder named after it. The subfolder doesn't get its own barrel.
- When a feature has sub-domains with their own screens, hooks and services that don't import each other, and it passes about 40 files, propose splitting it. Ask before moving files across features.
- A file over about 250 lines usually mixes concerns. Before splitting, look for the domain logic or reducer that should go to utils, and the sub-component that has its own state. Don't split only to make the file shorter.
- The same block in two components becomes one pure util in the owner feature, or in shared if it has no domain words. Two real uses are enough to extract; one use is not.
- No new layer, folder kind or wrapper without a second real user. No `managers/`, `helpers/`, `common/` or `lib/` inside a feature.

## 4. Public API between features

What the public API exports is what other code really uses (views, hooks, atoms, types, query keys that others invalidate), never services, mappers or internal utils; check that something outside will import an export before adding it, and remove one only when the user asks.

Dependency direction: base features (auth, session, permissions, shared state) never import domain features. If A imports B and B needs something from A, the thing moves to the owner of the concept or to shared if it's generic.

## 5. Readable and easy to change

- A file is named after the one concept it holds, so a search by concept finds it.
- A change touches the fewest layers possible: a new field changes the type, the mapper and the component that shows it; a new rule changes one util. If a small change needs edits in five layers, the rule is in the wrong place.
- The component reads like the screen: data from hooks, values from utils, events to handlers, JSX. Follow `component-structure` for the order and `functional-react` for immutability.
- No comments to explain where something is or what it does; the path and the name already say it.

## 6. Checks

Before reporting work as done, check the files you touched, and the whole source tree when asked whether the architecture is being followed. Adapt the folders to the `Paths` keys; each search must print nothing:

- Deep imports into another feature's internals instead of its public API.
- HTTP clients or endpoint constants imported from components, shared or routes.
- `useQuery`, `useQueries` or `useMutation` called directly in components, shared or route files.
- `react`, `@tanstack/*` or state-library imports inside services or utils.
- Domain imports from shared, infrastructure or config.

Then answer:

1. Can each new file be found by searching its concept?
2. Is every domain rule in utils or a service, and every component free of fetches and calculations?
3. Does every cross-feature import go through the public API, in the allowed direction?
4. Is there anything in shared with a domain word in its name or types?
5. Is anything duplicated between two components or two features?

For an audit, report findings with `archivo:línea` sorted by severity, as the skill `workflows` describes, and don't edit until the user chooses what to fix.
