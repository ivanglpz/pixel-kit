# Project profile

The only project-specific file in `.claude/`. Everything else (agents, skills, rules, docs, hook) reads its paths, commands and decisions from here. To reuse this config in another repo: copy `.claude/`, rewrite this file, and add `{runs_dir}` to `.gitignore`. Rules, skills and agents write `{key}` to mean the value of that key below. A key set to `none` means the project doesn't have it: skip that step and say so in the report.

## Project

| Key                | Value                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`             | pixel-kit                                                                                                                                                                                                                                                                                                                                                                                                             |
| `summary`          | Figma-like design editor: projects with pages and a recursive shape tree drawn by a native canvas renderer in a Worker, undo/redo, PNG export, organizations and users, image uploads, AI helpers                                                                                                                                                                                                                     |
| `stack`            | Next.js 16.4 Pages Router (Turbopack), React 19.3 with the React Compiler, TypeScript 6.0 strict, TanStack Query 5, a pure-TypeScript editor core with a custom OffscreenCanvas renderer in a Worker (no Konva, no Jotai), Tailwind 4 (only styling system), Radix primitives, Formik + Yup and React Hook Form, axios, sonner, framer-motion; backend in Next API routes with Mongoose (MongoDB), Cloudinary, OpenAI |
| `package_manager`  | pnpm                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `default_branch`   | main                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `merge_effect`     | the merge to `main` is what gets released; it happens only with the user's ok                                                                                                                                                                                                                                                                                                                                         |
| `react_compiler`   | on (`reactCompiler` + `experimental.turbopackRustReactCompiler` in `next.config.ts`) — no `useMemo`/`useCallback`/`memo` for handlers or cheap values                                                                                                                                                                                                                                                                 |
| `i18n`             | none                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `locales`          | none                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `error_monitoring` | none                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `comments_policy` | no comments in code: `pixel-kit/no-comments` fails the lint; only `eslint-disable*` directives with `-- reason`, `/// <reference` and `@ts-expect-error` with a reason. Intent goes into names, types and the task log |
| `theme`            | light and dark through `next-themes` (`attribute="class"`)                                                                                                                                                                                                                                                                                                                                                            |

## Paths

| Key                | Value                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `routes_dir`       | `src/pages` (Pages Router; API routes in `src/pages/api`)                                                                                                        |
| `features_dir`     | `src/editor` (editor domain: `core/` pure TS, `bridge/`, `renderer/` (Worker), `input/`, `canvas/`, `sidebar/`, `components/`, `hooks/`, `utils/`, `constants/`) |
| `shared_dir`       | `src/components` (app components; primitives in `src/components/ui`), `src/utils`, `src/lib/utils.ts` (`cn()`)                                                   |
| `services_dir`     | `src/services` (client services over the axios instance in `src/services/axios.ts`)                                                                              |
| `state_dir`        | `src/editor/core` (document and interaction state), `src/editor/bridge` (React access), `src/stores` (client state outside the editor)                           |
| `db_dir`           | `src/db` (Mongoose schemas and middleware; `projects`, `pages`, `nodes`)                                                                                         |
| `styles_dir`       | `src/styles` (`globals.css` holds the Tailwind `@theme` tokens)                                                                                                  |
| `generated_dirs`   | `node_modules/`, `.next/`, `styled-system/`, `graphify-out/`                                                                                                     |
| `tests_dir`        | none                                                                                                                                                             |
| `specs_dir`        | `planning`                                                                                                                                                       |
| `runs_dir`         | `.claude/runs` (in the main checkout, gitignored)                                                                                                                |
| `worktrees_dir`    | `../pixel-kit.worktrees`                                                                                                                                         |
| `architecture_doc` | `ARCHITECTURE.md`                                                                                                                                                |
| `lint_config` | `eslint.config.mjs` |
| `lint_rules_dir` | `eslint/pixel-kit` (project ESLint plugin: one rule per file in `rules/`, registered in `index.mjs`) |
| `feature_map` | `.claude/docs/feature-map.md` |

## Commands

In the foreground and one at a time. `lint_fix` and `format` run on the files the task touched; `lint_all` and `typecheck` on the whole project (the same as CI and the pre-commit hook).

| Key              | Command                              |
| ---------------- | ------------------------------------ |
| `lint_fix`       | `pnpm exec eslint --fix <files>`     |
| `format`         | `pnpm exec prettier --write <files>` |
| `lint_all` | `pnpm lint` |
| `typecheck`      | `pnpm exec tsc --noEmit`             |
| `test_files`     | none                                 |
| `test_all`       | none                                 |
| `check_comments` | none (`pixel-kit/no-comments` inside `lint_all`) |
| `guardrail_stats` | `.claude/scripts/guardrail-stats.sh` |
| `dead_code`      | none                                 |
| `codegen`        | none                                 |
| `graphify`       | `graphify`                           |

## Test policy

No test runner is set up. Don't add one or write tests unless the user asks. Verify with `{typecheck}` and `{lint_fix}` on the touched files; when logic changes, say in the report which scenarios a test would cover.

## Settled decisions

UI and architecture choices already made with the user. Follow them; change one only when the user asks. Add a line here each time a new one is settled.

- The editor core (`src/editor/core`) is pure TypeScript: no `react`, DOM, renderer or Konva imports. React reaches it only through `src/editor/bridge`; components never import `core/` except for types.
- No Jotai and no Konva in the app (P11, P12). Server data goes through TanStack Query; client state outside the editor is a small store with `useSyncExternalStore` (`src/stores`). `jotai` and `jotai-tanstack-query` stay in `package.json` until the user approves `pnpm remove`.
- The canvas is drawn by `src/editor/renderer` in a Worker (inline fallback on the main thread); it only reads scene diffs. Pan, zoom and drag never render React (P3 to P5: the core runs on the main thread, diffs go by `postMessage`, no SharedArrayBuffer).
- Undo/redo is the core's patch history: immutable steps, no partial rollback, no mutation during replay.
- Export and the thumbnail come from the same renderer (`rasterize`), never from a temporary stage or from UI state.
- Autosave sends the core's diff as `PATCH /api/projects/:id/changes { baseRev, ops[] }` after 3 s without commits, in idle; the thumbnail is uploaded apart.
- Projects live in MongoDB as `projects` + `pages` + `nodes` (P15, P17: `schemaVersion` in the JSON, hand-written validators). `PROJECT_STORAGE` is `legacy` (default, writes `data`) until `scripts/migrate-projects-to-nodes.ts` has run; then `nodes`.
- Up to 5 live editor sessions (P16); older ones are suspended as JSON.
- API routes are thin: logic in services, explicit authorization per route; Mongoose schemas hold no business logic.
- Modelos por costo: la sesión de despacho corre `sonnet` effort low (`.claude/settings.json`); cada tab de tarea arranca con el modelo de su tipo (`.claude/scripts/dispatch.sh`: pregunta/exprés/git → sonnet medium, fix/auditoría → sonnet high, bug/refactor/feature → opus high); los agentes fijan el suyo en el frontmatter. Siempre alias sin versión para usar el último modelo.
- Pirámide invertida (2026-11-28, charla de Lauren Tan "All Code Is Slop (Except Mine)"): cada corrección a un agente se vuelve un check en `{lint_rules_dir}`, un tipo o un cambio de API (skill `guardrails`, tipo `corrección`), entra como error con 0 violaciones y se borra la prosa equivalente. `useEffect` solo en hooks (`src/hooks`, `src/editor/hooks`, `src/editor/bridge`, `use*.ts`), timers solo en hooks, bridge, renderer y core, y los archivos `*.hot.ts` del renderer no asignan memoria. Gates: hook `lint-on-edit`, hook `block-unrequested-md`, `.githooks/` (`core.hooksPath`, que activa `pnpm install`) y CI en cada PR.
