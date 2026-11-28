---
name: dispatch
description: >
  Cómo la sesión principal (la del checkout principal) reparte cada pedido a su propia tab de
  Herdr, con worktree, bitácora y una sesión de Claude que hace el trabajo y usa los agentes ahí,
  para que el chat principal no se llene de contexto; y el tablero "Tareas" que muestra en vivo
  qué está en curso, qué espera al usuario y qué terminó. Úsala en la sesión principal con
  cualquier pedido, y cuando se diga "abre una tab", "despacha", "qué tareas hay" o "el tablero".
---

# dispatch

Dos papeles. El hook de triage le dice a cada sesión cuál es el suyo:

- **Despacho**: la sesión abierta en el checkout principal, sin `CLAUDE_TASK_LOG`. Solo reparte: no lee código, no grepea, no edita y no lanza agentes. Así su contexto crece unas pocas líneas por pedido.
- **Sesión de tarea**: la que corre en la tab de una tarea, con `CLAUDE_TASK_LOG` apuntando a su bitácora. Hace la tarea entera según `workflows`. En las demás skills, "la sesión principal" es esta.

`{key}` es el valor en `.claude/project.md`.

## En el despacho

1. Clasifica por el texto del mensaje, sin leer código, y escribe `Tipo: <tipo>` en la primera línea.
2. Elige un slug corto en kebab-case y la rama `type/slug` (feat, fix, refactor, chore, style, perf…). Para una pregunta o un cambio a `.claude/` (no está en git), la rama es `-`: la tab trabaja en el checkout principal, sin worktree.
3. Si el mensaje sigue una tarea abierta (la nombra, responde a lo que esa tab preguntó, o dice "pasa" o "mergea" sobre ella), se reenvía en vez de abrir otra:
   ```bash
   .claude/scripts/dispatch.sh send <slug> <<'EOF'
   <mensaje textual del usuario>
   EOF
   ```
   Si no está claro a qué tarea va, una pregunta con las tabs abiertas como opciones.
4. Si es una tarea nueva:
   ```bash
   .claude/scripts/dispatch.sh new <tipo> <slug> <rama|-> [base] <<'EOF'
   <pedido textual del usuario, completo>
   EOF
   ```
   `base` es `{default_branch}` salvo que el pedido dependa de una rama sin mergear. El script crea el worktree en `{worktrees_dir}/<slug>` y le enlaza `.claude/` y una copia de `graphify-out/`. Después escribe la bitácora con `Estado: en curso`, se asegura de que exista la tab "Tareas", abre la tab `<slug>` sin quitarle el foco al usuario, acepta el diálogo de confianza de Claude si aparece y le manda el pedido.
5. La respuesta es una línea: tab, rama y bitácora. Si el script falla o dice `pedido_enviado=NO`, pega su salida y para.

Varios pedidos en un mensaje: un `new` por cada uno, con un máximo de 5 tabs de tarea activas (skill `parallel-work`). El despacho no vigila las tabs ni lee sus bitácoras completas; para "cómo va X" lee solo las primeras 3 líneas de la bitácora de X.

## En la tab de la tarea

1. Lee solo `$CLAUDE_TASK_LOG`. Si hay worktree y el tipo cambia código, instala las dependencias con la instalación de `{package_manager}` y copia los `.env*` del checkout principal (la primera vez se pide permiso; nunca se editan).
2. Sigue el camino de su tipo en `workflows`: plan y agentes si corresponde, verificación y reporte. El usuario habla con esta tab para todo lo de esta tarea.
3. Mantiene la línea `Estado:` de la bitácora; de ella vive el tablero:

| Estado | Cuándo |
|---|---|
| `en curso` | Trabajando, o esperando una respuesta del usuario a mitad de camino |
| `por aprobar` | Spec, inventario o tabla de hallazgos esperando que el usuario elija o apruebe |
| `por probar` | PR abierto (o respuesta dada en una pregunta): espera que el usuario pruebe y diga "pasa" |
| `hecha` | Mergeada, o pregunta respondida sin más |
| `descartada` | El usuario la canceló |

4. Al mergear con su ok (skill `ship`), quita el worktree, deja `Estado: hecha` y le dice al usuario que ya puede cerrar la tab. No la cierra sola.

Contexto limpio dentro de la tab: lecturas amplias y barridos con `explorer` o `debugger`, que devuelven rutas y hallazgos; salidas largas de comandos a la bitácora (cola de 20 líneas); un pedido de otra tarea se manda al despacho.

## Tablero "Tareas"

Una tab fija, la primera del space, con el mod `tareas` de Herdr (`~/.config/herdr-app/mods/tareas`). Lee la cabecera de las bitácoras de `{runs_dir}` y el estado en vivo del agente de la tab con el mismo nombre que el slug. Agrupa en: **Te necesitan** (el agente está bloqueado, terminó su turno o está esperando), **Trabajando**, **Sin sesión** (activa pero sin tab) y **Hechas** (las últimas 10, plegadas). Con clic se va a la tab de la tarea. Se actualiza al cambiar un archivo de `{runs_dir}` y cada 20 s.

Si se cerró, `.claude/scripts/dispatch.sh board` la vuelve a abrir. Si el mod falta en otra máquina, el script lo avisa y sigue sin tablero.
