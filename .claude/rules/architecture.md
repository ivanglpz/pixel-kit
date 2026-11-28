---
paths:
  - "**/*.{ts,tsx}"
---

# Architecture

The project's folders are in `.claude/project.md` (`{routes_dir}`, `{features_dir}`, `{shared_dir}`, `{services_dir}`, `{state_dir}`, `{architecture_doc}`). When the profile and the code disagree, follow the code around you and say so. Placement decisions: skill `feature-architecture`.

## Layers

| Layer | Holds | May import |
|---|---|---|
| Routes (`{routes_dir}`) | Routing, route params, layouts and API route handlers: composition only | features through their public API, shared, infrastructure, config |
| Features (`{features_dir}`) | One domain per folder: components, hooks, services, state, types, utils, and its public API | other features' public API, shared, infrastructure, config |
| Shared (`{shared_dir}`) | Domain-agnostic components, hooks, types and utils | infrastructure, config, primitives |
| Infrastructure | HTTP clients and interceptors, the query client, providers, monitoring, i18n, database connection | config, external packages |
| Config | Endpoints, cache policies, env access, app constants | nothing from the app |

- Lo mecánico lo hace cumplir ESLint (`{lint_config}` y el plugin `{lint_rules_dir}`): el mensaje de cada error dice la causa y el arreglo, y no se repite aquí. Esta rule guarda solo lo que pide juicio.
- A fat barrel on a hot path loads the whole feature into every route that touches it. On hot cross-feature paths, expose a narrow entry point named after its concern with a handful of symbols; never deep-import internals.

## Responsibilities

| Layer | Can contain | Cannot contain |
|---|---|---|
| Route files | Imports and composes feature screens | Business logic, API calls, complex state |
| Components | JSX, styles, event handlers | API calls, business logic, domain rules |
| Hooks | Queries and mutations, local state, service calls, atom reads and writes | Business logic, direct HTTP calls, JSX |
| Services | Calls over the shared HTTP client, response mapping, typed promises | React, hooks, state, JSX |
| State (atoms or stores) | Client state and the write atoms that transition it | Server data copies, JSX, HTTP calls |
| Types | Interfaces, types, `as const` objects, schemas | Logic, imports from other layers |
| Utils | Pure functions | Hooks, API calls, state, side effects |
| API route handlers | Auth check, input validation, a call to a domain service, the response | Business rules inline, persistence details |

- Domain rules, transformations and calculations live in utils or services, never in components or hooks.
- Never create HTTP clients, query clients or monitoring setup inside a feature; use what infrastructure exports.
- Shared stays domain-agnostic: no domain words in its names or types.

## Server state

- Server data goes through TanStack Query hooks; never copy server data into local state or atoms.
- A query key constant is exported when another feature invalidates it, through that feature's public API. If the query cache is persisted, a change in a persisted shape bumps its buster. Skill `tanstack-query`.
- Global state (atoms, stores) holds client state only.

## Adding a feature

Types, then services, then hooks and state, then components, then the public API. Register endpoints where the project keeps them, add the route, and add i18n keys to every locale when `{i18n}` is set. File and symbol names: `.claude/rules/naming.md`.
