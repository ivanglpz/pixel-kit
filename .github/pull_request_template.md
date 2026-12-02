## What and why

## Checklist

- [ ] `guardrails check --json` returns `verdict: clean`
- [ ] No `eslint-disable`, `@ts-ignore` or `any` was added to silence a rule
- [ ] No rule was moved from `error` to `warn` or removed
- [ ] Tests cover the behaviour that changed
- [ ] The branch is `type/kebab` and this PR targets the base branch
- [ ] Rollback is a plain revert of this PR (no data migration or manual step)
