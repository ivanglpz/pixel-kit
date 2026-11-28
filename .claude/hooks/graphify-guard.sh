#!/bin/sh
# Reminds every session and agent to query the graphify graph before reading code.
# Modes: read (PreToolUse Read|Grep|Glob), bash (PreToolUse Bash), seen (PostToolUse Bash), reset (SessionStart).
FLAG=graphify-out/.graphify_seen

case "$1" in
  read)
    [ -f "$FLAG" ] && exit 0
    jq -r '.tool_input | (.file_path // .path // "") + " " + (.pattern // "")' | grep -qE '(^|/)(src|app)/' || exit 0
    echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow","additionalContext":"GRAPHIFY FIRST: aun no consultaste el grafo en esta sesion. Antes de leer o grepear codigo usa graphify explain, affected, path o query --budget (skill code-context). Read, Grep y Glob solo para abrir lo que el grafo senalo o lo que no extrae."}}'
    ;;
  bash)
    [ -f "$FLAG" ] && exit 0
    jq -r '.tool_input.command // ""' | grep -qE '(grep|rg|sed|cat|head|tail) .*(src|app)/' || exit 0
    echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"GRAPHIFY FIRST: antes de leer o grepear codigo por Bash consulta graphify explain, affected, path o query --budget."}}'
    ;;
  seen)
    jq -r '.tool_input.command // ""' | grep -qE 'graphify.*(query|explain|path|affected)' || exit 0
    mkdir -p graphify-out && touch "$FLAG"
    ;;
  reset)
    rm -f "$FLAG" 2>/dev/null
    ;;
esac
exit 0
