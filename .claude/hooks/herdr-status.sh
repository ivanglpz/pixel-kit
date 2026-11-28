#!/bin/bash
# Reporta el estado de la sesión a Herdr (OSC 7501) escribiendo en la pty de Claude:
# los hooks no tienen terminal propia. Uso: herdr-status.sh idle|working|blocked|done
state="${1:-idle}"
cat > /dev/null
[ -n "${HC_TERMINAL_ID:-}" ] || exit 0
pid=$PPID
for _ in 1 2 3 4 5 6; do
  t=$(ps -o tty= -p "$pid" 2>/dev/null | tr -d ' ')
  if [ -n "$t" ] && [ "$t" != "??" ] && [ -w "/dev/$t" ]; then
    printf '\e]7501;state=%s:app=claude-code\e\\' "$state" > "/dev/$t" 2>/dev/null
    exit 0
  fi
  pid=$(ps -o ppid= -p "$pid" 2>/dev/null | tr -d ' ')
  [ -n "$pid" ] && [ "$pid" != 1 ] || exit 0
done
exit 0
