#!/bin/sh
# PostToolUse (Edit|Write|MultiEdit): lints the edited .ts/.tsx under src/ or scripts/ and returns the errors to the agent.
file=$(jq -r '.tool_input.file_path // empty')
[ -n "$file" ] || exit 0

case "$file" in
  *.ts | *.tsx) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0

root=$(git -C "$(dirname "$file")" rev-parse --show-toplevel 2>/dev/null) || exit 0
case "$file" in
  "$root"/src/* | "$root"/scripts/*) ;;
  *) exit 0 ;;
esac
[ -d "$root/node_modules" ] || exit 0

cd "$root" || exit 0
if output=$(pnpm exec eslint "$file" 2>&1); then
  exit 0
fi

printf 'eslint found problems in %s. Fix the cause (each message says how and which skill to read), do not silence the rule:\n%s\n' "$file" "$output" >&2
exit 2
