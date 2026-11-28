---
name: parallel-work
description: >
  Cómo correr dos o más tareas independientes a la vez: una tab de Herdr y un git worktree con su
  propia rama por tarea, abiertos con el despacho (skill `dispatch`), cada una con su bitácora, sin
  cargar la conversación de las otras (máximo 5). Úsala cuando se piden varias tareas en un mismo
  mensaje, o se dice "en paralelo", "a la vez", "abre una tab por tarea" o "haz estas tres".
---

# parallel-work

`{key}` es el valor en `.claude/project.md`.

## Cuándo

- Dos o más tareas independientes: archivos disjuntos y un PR propio cada una.
- Máximo 5 tabs de tarea activas a la vez; lo normal, 3. El usuario decide cuántas. El tablero "Tareas" muestra cuántas hay.
- Dentro de una tarea no se paraleliza la escritura: un escritor por tarea (skill `workflows`).

## Cómo

El despacho corre un `.claude/scripts/dispatch.sh new` por tarea (skill `dispatch`), todos en el mismo turno. Cada uno crea el worktree desde `{default_branch}`, la bitácora, la tab y le manda el pedido. Dos tareas que tocan los mismos archivos no van en paralelo: la segunda espera a que la primera se mergee y sale desde ahí.

## Después de repartir

- El despacho no vigila las tabs ni carga su contexto; el usuario ve el tablero y entra a la tab que lo necesita.
- Cada tab cierra con su reporte (formato en `workflows`), su bitácora completa y su PR contra `{default_branch}`.
- El usuario prueba desde el worktree arrancando la app en esa carpeta; Claude no la arranca.
- Dos worktrees no corren tests pesados a la vez si comparten CPU.

## Al terminar

Después del merge aprobado, la tab corre `ship`, que quita el worktree sin `--force`. La bitácora queda en el checkout principal con `Estado: hecha`.
