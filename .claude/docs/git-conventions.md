# Git conventions: extended detail

> Summarizes the `Git` section of `CLAUDE.md` (format, types, subject limits, branch pattern, review before committing) and adds the meaning of each type and branch prefix, scope examples, breaking changes and good and bad examples.

---

## Conventional Commits

### Format

```
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

### Types

| Type       | When to use                                             |
| ---------- | ------------------------------------------------------- |
| `feat`     | A new feature or capability                             |
| `fix`      | A bug fix                                               |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `chore`    | Maintenance tasks (deps, config, tooling, CI)           |
| `docs`     | Documentation only changes                              |
| `style`    | Formatting, whitespace, semicolons (no logic change)    |
| `test`     | Adding or updating tests                                |
| `perf`     | Performance improvement                                 |
| `ci`       | CI/CD configuration changes                             |
| `build`    | Build system or external dependency changes             |
| `revert`   | Reverts a previous commit                               |

### Scope

The scope is **optional** but recommended. It names the feature or area affected:

```
feat(export): exporta la selección en png con fondo transparente
fix(auth): redirige al login cuando expira la sesión
chore(deps): sube tanstack query a la última versión menor
perf(canvas): evita re-render de las capas al mover una forma
```

### Rules

1. **Breaking changes** — add `!` after type/scope and explain in the footer:

   ```
   feat(api)!: cambia el formato de respuesta del endpoint de proyectos

   BREAKING CHANGE: /api/projects now returns an object instead of an array
   ```

2. **One logical change per commit** — don't mix unrelated changes.

### Good examples

```
feat(editor): agrega atajos para agrupar y desagrupar formas
fix(selection): conserva la selección al cambiar de página
refactor(shapes): mueve el cálculo de bounds a una función pura
chore(config): agrega la config agnóstica de claude
```

### Bad examples

```
❌ Updated stuff
❌ Fix bug
❌ feat: Add New Feature For The Login Page.
❌ fix(auth): fixed the login bug and also updated the dashboard and refactored permissions
```

---

## Branch Naming

### Types

| Prefix      | When to use               |
| ----------- | ------------------------- |
| `feat/`     | New features              |
| `fix/`      | Bug fixes                 |
| `refactor/` | Code refactoring          |
| `chore/`    | Maintenance, config, deps |
| `docs/`     | Documentation changes     |
| `test/`     | Adding or updating tests  |
| `hotfix/`   | Urgent production fixes   |
| `release/`  | Release preparation       |

### Rules

1. **kebab-case** — all lowercase, words separated by hyphens.
2. **Short and descriptive** — 2-5 words max.
3. **No ticket numbers alone** — the name must be meaningful on its own.
4. **No slashes beyond the type prefix** — only one `/` separator.

### Good examples

```
feat/shape-grouping
fix/login-redirect-loop
refactor/extract-shape-bounds
chore/update-tanstack-query
hotfix/autosave-race
```

### Bad examples

```
❌ feature/MyNewFeature
❌ john/working-on-stuff
❌ fix_login_bug
❌ FEAT/ADD-PERMISSIONS
❌ feat/add/new/permissions/to/the/auth/system
```

---

## Workflow Rules

**PR and merge** — when a task that changed code is done, the main session commits, pushes and opens a PR against `{default_branch}` on its own (skill `ship`). The merge happens only when the user says "pasa" or "mergea". Update the local `{default_branch}` with `git pull --ff-only`.

**Atomic commits** — each commit should compile and pass lint independently.
