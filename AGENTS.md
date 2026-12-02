# AGENTS.md

<!-- guardrails:start -->

## Guardrails: the environment validates, you generate

You write code; this repo's tooling decides if it is correct. Never judge your own output. Run the loop below and fix what it reports. All commands take `--json`, never ask questions, and never delete or overwrite files they do not own.

### Flow

0. New repo or first time here: `pnpm exec guardrails init --json` does steps 1 to 3 in one run: it activates the packs, installs the strongest set of constraints, writes the ratchet baseline (`.guardrails/baseline.json`) and AGENTS.md, and ends with `next[]`, the steps for you. `--dry-run` shows what it would do; it never overwrites your files and backs up what it edits in `.guardrails/backup/`.
1. `pnpm exec guardrails detect --json`: read the repo and write `.guardrails/profile.json`.
2. `pnpm exec guardrails plan --json`: list gaps against the constraint catalog (`items[].status` is `gap`, `installed` or `not-applicable`). If `install` is set, run that command first.
3. `pnpm exec guardrails apply <id> --json` for each gap, in plan order. It installs the rule, hook or workflow and verifies it. Rules start at `warn` if the repo already violates them and move to `error` once violations reach 0.
4. `pnpm exec guardrails check --json`: after every change. Fix every entry in `diagnostics[]` (`file`, `line`, `rule`, `message`, `fix`) and run it again until `verdict` is `clean` (or `debt`: only warnings inside the baseline remain). The ratchet: a rule at warn may have at most the baseline count of violations, it can only go down, and at 0 it moves to error by itself. More than the baseline is an error `ratchet/<rule>`.
5. `pnpm exec guardrails audit --json` (or `pnpm exec guardrails self-check --json` for check + audit with eslint and tsc run once, in parallel): metrics (violations, `eslint-disable` without reason, rules at warn, branch protection).
6. `pnpm exec guardrails add-rule <name> --message "<how to fix>" --selector "<esquery>" --bad "<code>" --good "<code>" --json`: when you were corrected for a mistake a rule could catch, turn the correction into a rule plus test. Clean existing violations to 0, then `add-rule <name> --promote`.
7. `pnpm exec guardrails learn --json`: proposes new constraints and rules from your check history, fix commits, review comments and CI failures. Run it after a stretch of work and apply what it proposes with `apply <id>` or `add-rule`.

### Exit codes

| code | meaning                                                               |
| ---- | --------------------------------------------------------------------- |
| 0    | ok / clean                                                            |
| 1    | findings: fix the diagnostics or violations reported                  |
| 2    | usage error: fix the command                                          |
| 3    | precondition, conflict or missing dependency: read `error.fix`        |
| 4    | verification failed after installing: read `checks[]` and `error.fix` |

Errors in JSON look like `{ ok: false, error: { code, message, file, rule, fix } }`: change `file` as `fix` says.

### PR loop: CI answers, you fix

Tests run in CI (Vitest, or Jest with jest-expo on React Native), not on your machine unless the user asks. A changed logic file needs a `.test` next to it (components and styles are exempt) and line coverage only goes up: the floor lives in `.guardrails/baseline.json`.

1. Open the PR into `main` and push. CI runs lint, typecheck, tests and `check`, then the `status` job posts one PR comment (updated in place) with the diagnostics JSON, uploads it as the `guardrails-diagnostics` artifact and sets the required `status` check.
2. `pnpm exec guardrails pr-repair --wait --json`: waits for the checks, then returns `failing[].diagnostics[]` (`check`, `file`, `line`, `rule` or `test`, `message`, `fix`) and `attempts` (`used`, `left`). `pr-status` is the same read-only view.
3. Fix every entry, run `pnpm exec guardrails check --json` until `verdict` is `clean`, commit, push, and run `pr-repair --wait` again.
4. Repeat until `verdict` is `green`, then `gh pr merge --auto --squash`.
5. `verdict` `escalate` (exit 3) means 3 repair pushes did not turn the PR green: stop, do not try a fourth, and ask the user for help with `failing[]`.

### Packs

The core (detect, plan, apply, check, audit, add-rule) knows no language: it asks the active packs for constraints, tools, hooks and CI steps. Active here: `js-ts` (confidence 1), `node` (confidence 0.5), `react` (confidence 1), `nextjs` (confidence 1). Packs stack through `extends`; each declares its own constraint catalog.

- `js-ts`: JavaScript and TypeScript: strict tsconfig, ESLint with the guardrails plugin, immutability, no any, no comments
- `node`: Node backends and CLIs: env read only in config, process.exit only at the entry point, no shared mutable module state
- `react`: React: rules of hooks, effects only in hooks, no state mutation, pure components, React Compiler and query conventions
- `nextjs`: Next.js (App and Pages Router): server/client boundary, no unnecessary 'use client', thin routes, thin API routes

### Adding a pack for another language (Python, Go)

A new ecosystem is one folder, `src/packs/<id>/`, that exports a `Pack` (`src/core/domain/pack.ts`) and one line in `src/packs/index.ts`. `detect(facts)` returns a confidence from the files named in `probe` (`pyproject.toml`, `go.mod`) and `profile(facts)` returns the facts the rest of the pack needs. `constraints` is the pack's own catalog (ruff or golangci-lint rules, mypy strict or `go vet`, an immutability rule, a layer-limit rule), each with `install`, `verify` and a test. `tools` names the linter, typecheck, formatter and test adapters, and `analyze` runs them and returns diagnostics in the shared `{ file, line, rule, message, fix }` shape. `commands` says how to install and run things (`uv add --dev`, `go install`), `hooks` supplies the shell fragments for pre-commit and the Claude edit hook, and `ci` supplies the setup and check steps and the Dependabot ecosystem.

The core never imports a pack, so adding one cannot break another: `import-boundaries` enforces it. Reuse a base pack with `extends` (a Django pack would extend `python`) so shared constraints are declared once, and keep `domain` pure with I/O in `infra`, as every pack does. Nothing in `src/core` changes: `detect` activates the pack when its confidence is at least 0.5, `plan` and `apply` list its constraints, and `check` and `audit` run its `analyze`. This is documented, not implemented: there is no Python or Go pack in the repo.

### Rules for you

- Do not silence a failing check: no suppression comments (`eslint-disable`, `@ts-ignore`), no `any`, no `--no-verify`, no lowering a rule from `error` to `warn`. Change the code until the check passes.
- A rule you cannot satisfy is a rule to discuss with the user, not to bypass.
- Always work on a branch `type/kebab-case` and open a PR into `main`. Never push to `main`; never force-push.
- Merge only through `gh pr merge --auto --squash`: it waits for every required check to be green.
- If `main` breaks, revert with the rollback workflow (`gh workflow run guardrails-rollback.yml -f sha=<sha>`) instead of patching forward.

### Layers, closest to you first

1. Claude hook (`.claude/hooks/guardrails-check.sh`): linters and typechecks after every edit; its stderr is the fix list.
2. `.githooks/pre-commit`: linters on staged files and typechecks.
3. `.githooks/commit-msg`: Conventional Commits.
4. CI (`.github/workflows/guardrails-ci.yml`): blocking linters, typechecks, tests, build and `guardrails check --json`.
<!-- guardrails:end -->
