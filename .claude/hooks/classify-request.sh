#!/bin/bash
dir="${CLAUDE_PROJECT_DIR:-$PWD}"
git_dir=$(git -C "$dir" rev-parse --absolute-git-dir 2>/dev/null)
common_dir=$(cd "$dir" 2>/dev/null && cd "$(git rev-parse --git-common-dir 2>/dev/null)" 2>/dev/null && pwd -P)

if [ -n "${CLAUDE_TASK_LOG:-}" ] || { [ -n "$git_dir" ] && [ "$(cd "$git_dir" && pwd -P)" != "$common_dir" ]; }; then
  msg="TAREA: eres la sesión de una sola tarea, en su tab (bitácora: ${CLAUDE_TASK_LOG:-la de esta rama en el runs_dir del checkout principal}). Clasifica según la skill \`workflows\`, escribe \`Tipo: <tipo>\` en la primera línea y sigue su camino aquí. Exprés y fix con causa conocida: hazlo tú, sin plan ni agentes. Si el usuario corrige algo que hizo un agente, es tipo corrección: skill \`guardrails\`, que lo vuelve un check (lint, tipo, API) y no una línea de prosa. Contexto limpio: lecturas amplias y barridos con \`explorer\`/\`debugger\`, que devuelven rutas y hallazgos; las salidas largas van a la bitácora, no al chat. Mantén la línea \`Estado:\` de la bitácora (en curso → por aprobar → por probar → hecha). Si te piden otra tarea, di que la pida en la sesión principal. Nada se mergea sin el ok del usuario."
else
  msg="DESPACHO: esta es la sesión principal y solo reparte (skill \`dispatch\`). No leas ni grepees código, no edites, no lances agentes. Escribe \`Tipo: <tipo>\` en la primera línea según el texto del mensaje, sigue con \`.claude/scripts/dispatch.sh new\` (tarea nueva) o \`send <slug>\` (sigue una tarea abierta), y responde en una línea con la tab y la bitácora. Solo contestas aquí lo que es sobre el despacho mismo (qué tabs hay, el estado de una tarea según su bitácora). Si el mensaje no pide nada, no aplica."
fi

jq -cn --arg m "$msg" '{hookSpecificOutput: {hookEventName: "UserPromptSubmit", additionalContext: $m}}'
exit 0
