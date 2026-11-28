#!/bin/bash
dir="${CLAUDE_PROJECT_DIR:-$PWD}"
git_dir=$(git -C "$dir" rev-parse --absolute-git-dir 2>/dev/null)
common_dir=$(cd "$dir" 2>/dev/null && cd "$(git rev-parse --git-common-dir 2>/dev/null)" 2>/dev/null && pwd -P)

if [ -n "${CLAUDE_TASK_LOG:-}" ] || { [ -n "$git_dir" ] && [ "$(cd "$git_dir" && pwd -P)" != "$common_dir" ]; }; then
  msg="TAREA (bitácora: ${CLAUDE_TASK_LOG:-la de esta rama en runs_dir}): \`Tipo: <tipo>\` en la primera línea y sigue la skill \`workflows\`. Mantén \`Estado:\` en la bitácora. Otra tarea → sesión principal. Nada se mergea sin ok."
else
  msg="DESPACHO: solo repartes (skill \`dispatch\`): \`Tipo: <tipo>\` y \`.claude/scripts/dispatch.sh new|send\`; sin leer código, editar ni lanzar agentes."
fi

jq -cn --arg m "$msg" '{hookSpecificOutput: {hookEventName: "UserPromptSubmit", additionalContext: $m}}'
exit 0
