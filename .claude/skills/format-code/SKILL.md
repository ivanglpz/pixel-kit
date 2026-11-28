---
name: format-code
description: Formats the files you touched the way the editor does on save in this repo, with the right command per file type (lint fix then the formatter for code, the JSON formatter for data files). Use after creating or editing .ts, .tsx, .json or .md files and before reporting a task as done, and when the user says "formatea", "quedaron espacios", "prettier", "pasale el lint" or "como cuando guardo".
---

# Format code like the editor on save

The commands are `{lint_fix}` and `{format}` from `.claude/project.md`. Before the first run in a repo, read what the editor does on save (`.vscode/settings.json` if present), the linter config and the formatter config (`.prettierrc*`, `prettier` key in `package.json`, `.prettierignore`), so you match it. With no formatter config, the formatter's defaults apply.

## Command

```bash
{lint_fix} <ts and tsx files>
{format} <ts and tsx files>
{typecheck}
```

Run them in that order, on the same files. When the linter has no formatter plugin, formatting problems never show up as lint errors: both commands are needed. A file already saved from the editor comes out unchanged.

For `.json`, don't run the linter; keep the file's indentation and key order. For `.md` outside `.claude/`, run only the formatter.

Paths with parentheses or brackets need quotes: `"src/pages/project/[id].tsx"`.

## When

- After you finish editing, once, on every file you created or modified in the task.
- List the files with `git status --short` or `git diff --name-only`, and include new untracked files.
- Never on the whole project: no lint without paths, no `prettier --write .`, no globs over source folders. Format only the files the task touched.
- Not on `{generated_dirs}` or `.claude/`.

## What it means for how you write code

- Imports are not reordered for you unless the editor config says so. Follow the order the file already has: external packages, then aliases, then relative imports, with `import type` where the file uses it.
- Remove unused imports yourself; the linter may report them but won't delete them.
- The formatter decides line breaks. Don't fight it with manual wrapping or alignment spaces.
- Class or style order is not enforced unless a plugin says so. Keep the order the surrounding code uses and don't reorder as a drive-by.

## Gotchas

- Lint fix only fixes what is autofixable. Fix the remaining errors and warnings by hand, including `react-hooks` rules.
- Running the formatter before the linter can leave a fix unformatted. Keep the order: lint, then format.
- If the linter can't load its config (version mismatch, legacy vs flat config), say so with the error and verify with `{typecheck}` alone; don't rewrite the lint config without asking.
