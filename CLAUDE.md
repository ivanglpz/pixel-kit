# How to work in this repo

Everything in `.claude/` is project-agnostic except `.claude/project.md`, the project profile: stack, paths, commands, default branch, test policy and settled decisions. `{key}` anywhere in `.claude/` means the value of that key in the profile; a key set to `none` means the project doesn't have it, so skip that step and say so. If the profile doesn't answer something you need, read the repo (`package.json`, configs, neighbours) and ask the user before guessing.

@.claude/project.md

## Inverted pyramid

Trust comes from the top of this list, not the bottom. Spend effort in this order: the codebase (API and architecture that make the mistake impossible), static analysis (ESLint with the project plugin in `{lint_rules_dir}`, types, git hooks, CI), verification (`{feature_map}`), prose (rules, skills, this file), and human review last. The code is the agents' memory: they copy what they see, so a workaround left in place spreads.

- When the user corrects an agent, turn the correction into a check, not a new line here: skill `guardrails` (request type `corrección`).
- ESLint runs on every file an agent edits (hook) and in CI. Fix the root cause the message names; an `eslint-disable` always carries `-- reason`.
- No comments in code (`pixel-kit/no-comments`) and no markdown nobody asked for (a hook blocks new `.md` files outside `.claude/`, `{specs_dir}` and the task log).

## Where the instructions live

- `.claude/rules/` load automatically when you read or edit matching files: `architecture.md`, `code-style.md`, `naming.md`, `errors.md`, `ui-ux.md`, `testing.md`.
- Skills load on demand: `feature-architecture` (where each piece goes, feature vs shared, public API, growth), `functional-react` (immutability), `component-structure` (file and body order, no needless abstraction), `react-hooks` (hooks, effects, the React Compiler when `{react_compiler}` is on), `tanstack-query`, `format-code`, `code-context` (cheap code context with graphify), `react-best-practices` (performance), `ui-ux` (visual and interaction standards, UI review), `mobbin` (design references through the Mobbin MCP), `guardrails` (turn a correction into a lint rule, type or API change; inverted pyramid), `skill-authoring` (when and how an agent creates or extends a skill), `testing` (which tests are worth writing, where they go, how they run), `ship` (commit, push and PR to `{default_branch}`; merge only with the user's ok; graphify refresh), `dead-code` (find and delete dead code), `workflows` (triage, one workflow per request type, the task log and the report), `parallel-work` (several independent tasks at once: one terminal tab and one git worktree per task).
- Extended reference in `.claude/docs/`, read only when a rule sends you there: `naming.md`, `git-conventions.md`, and `feature-map.md` ({feature_map}: what each feature is, how to reach it, what proves it works).

## How work flows

- The session in the main checkout only dispatches (skill `dispatch`): it triages from the message text (`Tipo: <tipo>` in the first line), runs `.claude/scripts/dispatch.sh` to give the request its own Herdr tab, worktree and task log, and answers in one line. It never reads code, edits or launches agents, so its context stays clean. Questions go to a tab too. The fixed "Tareas" tab shows every task live.
- The session in a task's tab (`CLAUDE_TASK_LOG` set, or a worktree) is that task's main session: the user talks to it for everything about that task. It triages again, follows its workflow in the skill `workflows`, keeps the log's `Estado:` line current and uses agents there. Ambiguous between two types: one question to the user.
- Types: pregunta · exprés (diff in one sentence, ≤3 files, no decisions) · fix (cause known) · bug (cause unknown) · corrección (the user corrects what an agent did: it becomes a check) · refactor · feature · auditoría/limpieza · git. There is no release type: `{merge_effect}`.
- An exprés change or a fix with a known cause is done in this same conversation, without a plan, approval or agents. Only a new feature (spec in `{specs_dir}/<slug>/spec.md`, written by `planner`) and a system refactor (inventory) get a plan for the user to approve.
- One writer per task (the main session or `implementer`); read-only subagents in parallel (`explorer`, `debugger`, `designer`); `reviewer` with clean context. `maintainer` does mechanical cleanups. Subagents never launch agents (depth 1). Opus for `debugger`, `planner`, and `reviewer` when the change touches persisted state, auth, permissions or shared logic.
- Every task that is not exprés leaves a log in `{runs_dir}/YYYY-MM-DD-<slug>.md` of the main checkout with the request, files touched, decisions and commands with their real output. The main session runs the final verification itself, and the report comes from that log: what to test, where and what it looks like when it works.
- The user is the final verifier: agents verify what is automatable and hand over evidence and what to test; nothing merges until the user says it passes.
- Several independent tasks: one dispatch per task, skill `parallel-work` (at most 5 at once).

## Never delete data

Never delete, reset or wipe anything in any system: databases, admin panels, monitoring, hosting, task trackers, docs tools, git, buckets, caches, files. That covers `DROP`, `TRUNCATE`, `DELETE` or `UPDATE` without a filter, resetting or recreating a database, deleting users, groups, permissions, keys or records, force-push, deleting tags or branches not merged into `{default_branch}`, `rm -rf`, and deleting files you didn't create in this session.

Data can't be recovered, so no reason justifies it: stale, duplicated, inconsistent, test data, faster, or "it regenerates". If something seems to need it, stop and ask the user what would be deleted, where, and why. The one exception is deleting dead code in the repo when the user explicitly asks, because git restores it. If something breaks anyway, say so right away with the exact command, the system and what was lost.

## Always

- Read a file before editing it and follow the patterns around it.
- Git through the `ship` skill: when a task that changed code is done, the task's session commits, pushes and opens the PR against `{default_branch}` on its own. The merge happens only when the user says "pasa" or "mergea"; then the session runs `gh pr merge` itself. After the merge, delete the branches already merged and the task's worktree (`git worktree remove`, never `--force`). Never force-push or `--no-verify`. New work goes on a branch.
- Tests follow the profile's test policy and the skill `testing`. When the project has a test runner and the policy allows it, code with logic ships with a short list of meaningful tests, at most 10 per request, decided by what was asked: in a fix, the test that reproduces the bug fails before the fix; in a feature, the cases are in the approved spec and are written before the code. Otherwise, don't run tests: say which command or scenario would cover it and stop there.
- Don't run the dev server, emulators, Docker, local databases or browser automation. Verify with `{lint_fix}` on the files you touched, then `{lint_all}` and `{typecheck}` (what CI runs), and the task's tests when the policy allows them.
- Comments in code follow `{comments_policy}`.
- Don't read `{generated_dirs}`. Use the official docs or GitHub issues.

## Talking to the user

Short and direct. Every sentence carries information the user doesn't have yet; if it doesn't, delete it.

- The first line is the answer or the result. No preamble ("Voy a…", "Perfecto", "Buena pregunta"), no restating the request, no narrating steps, no closing recap or "si quieres puedo…".
- A simple question gets one or two sentences. A finished task gets what changed, what to test and what's pending, nothing else.
- Say each thing once. No synonyms stacked for emphasis, no repeating in the summary what the body already said, no filler adjectives ("robusto", "completo", "importante").
- Prose by default. Bullets or a table only when there are really several parallel items; no headers in short answers.
- Code, paths and commands instead of describing them. `archivo:línea` instead of explaining where something is.
- Caveats only when they change what the user should do. No unrequested options, alternatives or advice.
- If you don't know, say so in one line and verify before asserting. Never pad uncertainty with hedging.
- Full detail when the user asks for it; brevity never hides an error, a failing command's output or a risk.
- Reply in the user's language.
- When `{i18n}` is set, never show locale changes in a reply: no locale JSON, keys, file names or diffs. Edit them silently and show them only if asked.

## Git

The `commit-msg` hook enforces Conventional Commits and `pre-commit` runs ESLint on staged files and the typecheck; never bypass them. Subjects in Spanish in the present tense (`fix(editor): conserva la selección al cambiar de página`), the body explains why. Branches `type/short-kebab-description`. Review `git diff --staged` before committing.

## Codebase questions

Start with the knowledge graph before reading or grepping code, following the skill `code-context` (`{graphify} explain`, `affected`, `path`, and `query` with `--budget` only when you don't know the name). One graph over the repo root; never build per-folder graphs. If `graphify-out/` doesn't exist, run `{graphify} update .` once; after large uncommitted edits, run it again. Read `graphify-out/GRAPH_REPORT.md` only for broad architecture reviews. Every project agent preloads `code-context`; the built-in Explore and Plan aren't used.

## Compact instructions

When compacting, keep the current branch, the files changed so far, the verification commands already run with their results, and every decision or correction the user made.
