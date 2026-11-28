---
name: workflows
description: >
  Triage de cada pedido y el camino de cada tipo (pregunta, exprés, fix, bug, refactor, feature,
  auditoría o limpieza, git): quién lo hace, si lleva plan y aprobación, qué se verifica, la
  bitácora de la tarea y el reporte al usuario con evidencia. Úsala al empezar cualquier pedido
  sobre el repo, antes de leer código o lanzar agentes, y al cerrar una tarea.
---

# workflows

Cada pedido entra por el despacho (la sesión del checkout principal), que lo clasifica y le abre su propia tab de Herdr (skill `dispatch`). La sesión de esa tab es la "sesión principal" de la tarea: vuelve a escribir `Tipo: <tipo>` en la primera línea y sigue aquí el camino de ese tipo. El usuario le habla a esa tab para todo lo de la tarea. Si el pedido cae entre dos tipos, una sola pregunta. Si el mensaje no pide nada, no aplica.

`{key}` es el valor de esa clave en `.claude/project.md`.

## Caminos

| Tipo | Cuándo | Pasos y quién | Plan / aprobación | Se verifica | Se entrega |
|---|---|---|---|---|---|
| Pregunta | Quiere saber o entender, no cambiar | Sesión principal con graphify; `explorer` solo si cruza áreas | No | Que la respuesta cite `archivo:línea` | Respuesta corta |
| Exprés | El diff se describe en una frase, ≤3 archivos, sin decisiones | Sesión principal: edita, `{lint_fix}`, `{format}`, `{typecheck}`; test solo si hay lógica y la política lo permite | No | Comandos en verde | Qué cambió, dónde verlo, salida de los comandos (sin bitácora) |
| Fix | Causa conocida o evidente en 2-3 lecturas | Sesión principal: test que reproduce el bug (rojo) si la política lo permite → fix → verde; `reviewer` solo si toca estado persistido, sesión, permisos o lógica compartida | No | Rojo antes, verde después; typecheck, lint | Causa en una línea, test rojo→verde o escenario a probar |
| Bug | No se sabe la causa | `debugger` ‖ `explorer` (solo lectura) → causa con evidencia en la bitácora → si el arreglo es obvio sigue como Fix; si hay decisión o está fuera del repo, pregunta | No; pregunta solo si hay decisión | Causa con evidencia (log, issue, `archivo:línea`) | Causa, evidencia, propuesta |
| Refactor | Cambiar estructura sin cambiar comportamiento | Chico: Exprés. De un sistema: inventario por capa (`planner` o `explorer`) en la bitácora → el usuario aprueba alcance → un escritor de punta a punta → `reviewer` completo | Sí, solo para sistema | Tests existentes en verde; sin tests nuevos | Inventario con estado por archivo, qué probar |
| Feature | Algo que no existe | Idea → spec (`planner` opus; `designer` en paralelo; lo visual se acuerda primero), con la sección Guardrails (qué API o regla evita que la feature se escriba mal) y la entrada nueva del `{feature_map}` → el usuario aprueba la spec con sus criterios y casos de test → un escritor (`implementer` o la sesión) escribe tests, código y la entrada del `{feature_map}`, en su worktree si hay otras tareas → `reviewer` contra la spec → verificación de la sesión → el usuario prueba con el `{feature_map}` → merge con su ok | Sí, spec en `{specs_dir}/<slug>/spec.md` | Tests de la spec, typecheck, lint, revisión | Criterio por criterio con evidencia, qué probar y dónde |
| Corrección | El usuario corrige algo que hizo un agente, un `reviewer` bloquea dos veces por lo mismo o un patrón malo se repite | Sesión principal con la skill `guardrails`: cambio de API o regla en `{lint_rules_dir}` con mensaje de causa raíz → limpiar todo lo existente → borrar la prosa que la regla reemplaza. Si la limpieza toca más de 10 archivos, la hace `maintainer` o `implementer` | Una pregunta solo si el alcance de la regla es dudoso (¿vale para todo el repo?) | La regla en `error`, `{lint_all}` con 0 problemas, `{typecheck}` | Corrección → check (`id`), violaciones limpiadas, prosa borrada |
| Auditoría / limpieza | Revisar calidad, rendimiento, UI o código muerto | `{guardrail_stats}` como foto inicial → `reviewer` ‖ `debugger` ‖ `designer` (solo lectura) → una tabla de hallazgos por severidad, con una columna `Guardrail` que dice qué check evitaría que vuelva → el usuario elige → cada elegido entra como Corrección (si se puede volver check), Exprés, Fix o Refactor. Limpieza mecánica: `maintainer` | El usuario elige de la tabla | Hallazgos con `archivo:línea` | Tabla de hallazgos y candidatos a guardrail |
| Git | "comitea", "sube", "PR", "mergea" | Sesión principal con la skill `ship` | Merge solo con el ok del usuario | `git status`, checks del PR | Hash, rama, link del PR |

No hay camino de release: `{merge_effect}`.

Al cerrar una tarea que cambió código (Exprés, Fix, Refactor, Feature), la sesión corre `ship` hasta el PR: commit, push y PR solos. El merge espera a que el usuario diga "pasa" o "mergea".

## Reglas de todos los caminos

- **Pirámide invertida** (skill `guardrails`): el esfuerzo va primero al código (API y arquitectura que hacen imposible el error), después al análisis estático (lint, tipos, hooks, CI), después a la verificación (`{feature_map}`), y recién después a la prosa. La revisión humana va al final. Una corrección del usuario se vuelve un check, no una línea nueva en rules, skills ni `CLAUDE.md`.
- **El lint es la primera revisión**: el hook de edición corre ESLint sobre cada archivo que toca un agente y devuelve el error en el momento. El error se arregla en la causa que dice el mensaje. Un `eslint-disable` lleva siempre `-- motivo`, y esa excepción se reporta.
- **Sin comentarios en el código ni markdown que nadie pidió**: lo que hay que recordar va en la bitácora o se vuelve un check. Los dos los bloquea un check (`pixel-kit/no-comments` y el hook de markdown).
- **Un escritor por tarea**: la sesión principal, o `implementer` cuando la feature es grande y conviene dejar limpio el contexto. El escritor hace también i18n (si existe) y los tests. Nunca dos agentes escriben la misma tarea.
- **Subagentes de solo lectura en paralelo**, todos en un mismo mensaje: `explorer` (haiku, ubicar código), `debugger` (opus, causa raíz y rendimiento), `designer` (sonnet, referencias y spec visual). Nunca lanzan agentes (depth 1).
- **`reviewer`** con contexto limpio: recibe el diff, la spec o el bug y los criterios, nunca la conclusión del escritor. Sonnet por defecto; opus si toca estado persistido, sesión y tokens, permisos o lógica compartida. Revisa también que los tests cubran la spec.
- **Brief mínimo** a cualquier agente: el pedido textual del usuario, la ruta de la bitácora, los archivos y nodos de graphify ya conocidos, qué puede tocar y qué es done. Nunca la conversación entera.
- **Tests desde lo pedido**, según la política de `.claude/project.md`: en un fix, el test que reproduce el bug se escribe y falla antes del arreglo; en una feature, los casos los fija la spec aprobada y se escriben antes del código. Refactor sin tests nuevos. Solo casos que protegen un escenario real, según la skill `testing`.
- **La verificación final la corre la sesión principal**: `{lint_fix}` y `{format}` en los archivos tocados, después `{lint_all}` y `{typecheck}` (lo mismo que corre CI), los tests de la tarea con `{test_files}` si la política lo permite y `git diff --stat`, en primer plano y nunca dos a la vez. La salida real va a la bitácora; el reporte sale de ahí, no del resumen de un agente.
- **El usuario es el verificador final**: lo visual y lo del navegador lo prueba él. Nada se mergea hasta que diga que pasa.
- **Lo que decide el usuario** se pregunta con 2 a 4 opciones reales, la recomendada primero: alcance ambiguo, una opción visual, una causa fuera del repo, borrar algo, una dependencia nueva, tocar `package.json`, configs del framework o del compilador, middleware o `.env*`.
- **Contexto limpio**: lo que se puede delegar a un agente de solo lectura no se lee en la sesión; las salidas largas van a la bitácora, no al chat; cada tab lleva una sola tarea, y un pedido de otra tarea vuelve al despacho.
- Varias tareas independientes a la vez: skill `parallel-work`.

## Bitácora

Toda tarea tiene un archivo en `{runs_dir}/YYYY-MM-DD-<slug>.md` del checkout principal; lo crea el despacho con el pedido textual. Va con ruta absoluta aunque la tarea corra en un worktree, para que no se pierda al quitarlo. La raíz del checkout principal es la primera línea de `git worktree list`. `{runs_dir}` va en `.gitignore`. En Exprés y Pregunta basta con el pedido, el `Estado:` y el reporte o la respuesta.

Las tres primeras líneas son la cabecera que lee el tablero "Tareas". `Estado:` se actualiza en cada cambio, con el vocabulario de la skill `dispatch`: en curso, por aprobar, por probar, hecha, descartada.

```
# <pedido en una línea>
Tipo: <tipo> · Rama: <rama> · Worktree: <ruta | no>
Estado: <estado>
## Pedido (textual)
## Criterios (listo cuando)
## Entradas
- <hora> <quién> — qué hizo · archivos · decisiones · comandos con su salida literal (cola)
## Para probar
Qué probar · dónde · cómo se ve si está bien
```

- Escriben la sesión principal e `implementer`. Lo que devuelve un agente de solo lectura lo pega la sesión principal tal cual, sin resumir.
- Los comandos van con su salida literal (las últimas 20 líneas como máximo) y `git diff --stat`; nunca "todo pasó".
- La spec de una feature vive en `{specs_dir}/<slug>/spec.md` y la bitácora la enlaza.

## Reporte

Sale de la bitácora y de los comandos que corrió la sesión:

```
Tipo: <tipo>
- [x] <criterio> — evidencia (archivo:línea o comando y resultado)
- [!] <criterio> — qué falta y por qué
Verificado: typecheck ✓ · lint ✓ (`{lint_all}`) · tests N passed (comando) | sin tests: política del proyecto
Guardrails: <ids de reglas, hooks o tipos nuevos> | ninguno
Prueba tú: <entrada del {feature_map} y pasos en la app, dónde>
Git: <rama, PR | sin subir>
Bitácora: <ruta>
```

Nunca se marca un criterio como hecho sin evidencia. Si cambia la forma de algo persistido, el reporte dice cómo se migra o invalida.
