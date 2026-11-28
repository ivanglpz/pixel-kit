#!/bin/bash
# Nombra "Claude Code main" la tab de Herdr de la sesión de despacho (checkout principal, sin tarea).
cat > /dev/null
[ -n "${HC_TERMINAL_ID:-}" ] && [ -z "${CLAUDE_TASK_LOG:-}" ] || exit 0
[ "$(git rev-parse --git-dir 2>/dev/null)" = "$(git rev-parse --git-common-dir 2>/dev/null)" ] || exit 0
tab=$(herdr-app ls 2>/dev/null | jq -r --arg t "$HC_TERMINAL_ID" '.spaces[].tabs[] | select(any(.terminals[]; .terminal == $t)) | .id' | head -1)
[ -n "$tab" ] && herdr-app do tab.rename --id "$tab" --name "Claude Code main" > /dev/null 2>&1
exit 0
