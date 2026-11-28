#!/bin/sh
# PreToolUse (Write): agents don't create markdown nobody asked for. Allowed: .claude/**, planning/**, ARCHITECTURE.md, README.md. Editing an existing .md is always allowed.
file=$(jq -r '.tool_input.file_path // empty')
case "$file" in
  *.md) ;;
  *) exit 0 ;;
esac
[ -e "$file" ] && exit 0

case "$file" in
  */.claude/*) exit 0 ;;
esac

dir=$(dirname "$file")
while [ ! -d "$dir" ] && [ "$dir" != "/" ]; do dir=$(dirname "$dir"); done
root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null) || exit 0

case "${file#"$root"/}" in
  planning/* | ARCHITECTURE.md | README.md) exit 0 ;;
esac

printf 'Blocked: %s is a new markdown file nobody asked for. Return findings in your reply instead. Markdown is allowed only under .claude/, planning/, and as ARCHITECTURE.md or README.md; ask the user first if this file is really needed.\n' "$file" >&2
exit 2
