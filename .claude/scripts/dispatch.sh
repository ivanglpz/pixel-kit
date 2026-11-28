#!/bin/bash
# Despacho de pedidos a tabs de Herdr (skill `dispatch`).
#   dispatch.sh new <tipo> <slug> <rama|-> [base]   pedido textual por stdin
#   dispatch.sh send <slug>                          mensaje por stdin
#   dispatch.sh board                                asegura la tab "Tareas"
# Rama "-": la tab trabaja en el checkout principal, sin worktree (preguntas, cambios a .claude/).
set -euo pipefail

main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
profile="$main/.claude/project.md"

val() {
  awk -F'|' -v k="\`$1\`" '
    { key=$2; gsub(/^ +| +$/, "", key) }
    key == k {
      v=$3; gsub(/^ +| +$/, "", v)
      if (match(v, /`[^`]*`/)) v=substr(v, RSTART+1, RLENGTH-2); else sub(/ .*/, "", v)
      print v; exit
    }' "$profile"
}

die() { echo "dispatch: $*" >&2; exit 1; }

space_id() {
  local sid=""
  [ -n "${HC_TERMINAL_ID:-}" ] && sid=$(hc get "$HC_TERMINAL_ID" --json 2>/dev/null | jq -r '.labels["herdr.space"] // empty')
  [ -n "$sid" ] || sid=$(herdr-app ls | jq -r '.spaces[] | select(.active) | .id' | head -1)
  [ -n "$sid" ] || die "no encuentro el space de Herdr (¿Herdr abierto?)"
  echo "$sid"
}

tab_terminal() {
  herdr-app ls | jq -r --arg n "$1" --arg s "$2" \
    '.spaces[] | select(.id == $s) | .tabs[] | select(.name == $n) | .terminals[0].terminal // empty' | head -1
}

runs_dir="$main/$(val runs_dir)"

board() {
  local sid="$1"
  [ -d "$HOME/.config/herdr-app/mods/tareas" ] || { echo "board: falta el mod tareas en ~/.config/herdr-app/mods" >&2; return 0; }
  local exists
  exists=$(herdr-app ls | jq -r --arg s "$sid" '.spaces[] | select(.id == $s) | .tabs[] | select(.name == "Tareas") | .id' | head -1)
  if [ -z "$exists" ]; then
    herdr-app do tab.new --name Tareas --space "$sid" --mod tareas \
      --props "$(jq -cn --arg f "$runs_dir" '{folder: $f}')" --focus false > /dev/null
    exists=$(herdr-app ls | jq -r --arg s "$sid" '.spaces[] | select(.id == $s) | .tabs[] | select(.name == "Tareas") | .id' | head -1)
    [ -n "$exists" ] && herdr-app do tab.move --id "$exists" --index 0 > /dev/null || true
  fi
  echo "board: Tareas ${exists:-no se pudo crear}"
}

deliver() {
  local t="$1" msg="$2" st
  for _ in $(seq 1 60); do
    st=$(hc get "$t" --json 2>/dev/null | jq -r '.status // empty')
    if [ -n "$st" ]; then
      hc send "$t" "$msg" > /dev/null && return 0
    fi
    if hc read --lines 0 "$t" 2>/dev/null | grep -qiE 'trust (the files|this folder)|do you trust'; then
      hc keys "$t" enter > /dev/null
    fi
    sleep 1
  done
  return 1
}

cmd="${1:-}"; shift || true
case "$cmd" in
  new)
    tipo="${1:?tipo}"; slug="${2:?slug}"; rama="${3:?rama o -}"; base="${4:-$(val default_branch)}"
    [[ "$slug" =~ ^[a-z0-9][a-z0-9-]*$ ]] || die "slug inválido: $slug"
    pedido=$(cat)
    [ -n "$pedido" ] || die "falta el pedido por stdin"
    log="$runs_dir/$(date +%F)-$slug.md"
    [ -e "$log" ] && die "ya existe $log"
    sid=$(space_id)
    [ -z "$(tab_terminal "$slug" "$sid")" ] || die "ya hay una tab $slug"

    folder="$main"; wt="no"
    if [ "$rama" != "-" ]; then
      wtdir=$(val worktrees_dir)
      mkdir -p "$main/$wtdir"
      wt="$(cd "$main/$wtdir" && pwd)/$slug"
      [ -e "$wt" ] && die "ya existe $wt"
      git -C "$main" worktree add -q "$wt" -b "$rama" "$base"
      [ -e "$wt/.claude" ] || ln -s "$main/.claude" "$wt/.claude"
      [ -d "$main/graphify-out" ] && cp -R "$main/graphify-out" "$wt/"
      folder="$wt"
    fi

    mkdir -p "$runs_dir"
    titulo=$(printf '%s' "$pedido" | head -1 | cut -c1-90)
    {
      echo "# $titulo"
      echo "Tipo: $tipo · Rama: $([ "$rama" = "-" ] && echo no || echo "$rama") · Worktree: $wt"
      echo "Estado: en curso"
      echo
      echo "## Pedido (textual)"
      echo "$pedido"
      echo
      echo "## Criterios (listo cuando)"
      echo
      echo "## Entradas"
      echo
      echo "## Para probar"
    } > "$log"

    board "$sid"
    # Alias sin versión: siempre resuelven al último modelo de cada familia.
    case "$tipo" in
      pregunta|exprés|expres|git) model=sonnet; effort=medium ;;
      fix|auditoría|auditoria|limpieza) model=sonnet; effort=high ;;
      *) model="opus[1m]"; effort=high ;;
    esac
    argv=$(jq -cn --arg l "$log" --arg m "$model" --arg e "$effort" \
      '["env", "CLAUDE_TASK_LOG=" + $l, "claude", "--model", $m, "--effort", $e]')
    out=$(herdr-app do tab.new --name "$slug" --space "$sid" --folder "$folder" --argv "$argv" --focus false)
    t=$(printf '%s' "$out" | jq -r '.terminal // empty' 2>/dev/null || true)
    [ -n "$t" ] || t=$(tab_terminal "$slug" "$sid")
    [ -n "$t" ] || die "la tab no aparece en herdr-app ls; salida: $out"

    if deliver "$t" "Tarea $slug. Lee $log y haz el pedido."; then sent=sí; else sent="NO (revisa la tab)"; fi
    echo "tab=$slug terminal=$t rama=$rama worktree=$wt pedido_enviado=$sent"
    echo "bitácora=$log"
    ;;
  send)
    slug="${1:?slug}"
    msg=$(cat)
    [ -n "$msg" ] || die "falta el mensaje por stdin"
    sid=$(space_id)
    t=$(tab_terminal "$slug" "$sid")
    [ -n "$t" ] || die "no hay tab $slug en este space"
    hc send "$t" "$msg" > /dev/null
    echo "enviado a $slug ($t)"
    ;;
  board)
    board "$(space_id)"
    ;;
  *)
    die "uso: dispatch.sh new <tipo> <slug> <rama|-> [base] | send <slug> | board"
    ;;
esac
