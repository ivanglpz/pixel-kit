#!/usr/bin/env bash
set -euo pipefail

root="$(git rev-parse --show-toplevel)"
cd "$root"

profile=".claude/project.md"
key_value() {
  grep -E "^\| \`$1\`" "$profile" | head -1 | awk -F'|' '{print $3}' | sed -E 's/^ *//; s/ .*//' | tr -d '`'
}

rules_dir="$(key_value lint_rules_dir)"
src_dir="${1:-src}"

count() { { grep -rEho --include='*.ts' --include='*.tsx' "$1" "$src_dir" 2>/dev/null || true; } | wc -l | tr -d ' '; }
prose_lines() { cat .claude/rules/*.md .claude/skills/*/SKILL.md .claude/agents/*.md .claude/docs/*.md CLAUDE.md 2>/dev/null | wc -l | tr -d ' '; }

custom_rules=0
if [ -n "$rules_dir" ] && [ -d "$rules_dir/rules" ]; then
  custom_rules="$(find "$rules_dir/rules" \( -name '*.js' -o -name '*.mjs' \) | wc -l | tr -d ' ')"
fi

printf '%-28s %s\n' \
  "custom lint rules" "$custom_rules" \
  "eslint-disable" "$(count 'eslint-disable')" \
  "line comments" "$(count '(^|[[:space:]])//[^/]')" \
  "block comments" "$(count '/\*')" \
  "useEffect" "$(count 'useEffect\(')" \
  "setTimeout/setInterval" "$(count 'set(Timeout|Interval)\(')" \
  "as casts" "$(count '[[:space:]]as[[:space:]]+[A-Z{(]')" \
  "prose lines (.claude+CLAUDE)" "$(prose_lines)"
