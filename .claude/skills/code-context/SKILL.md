---
name: code-context
description: >
  Cómo obtener contexto del código gastando pocos tokens: el grafo de graphify primero (explain,
  affected, path, query con presupuesto), después solo los archivos que el grafo señala, y Grep
  para lo que el grafo no ve. Úsala antes de leer o grepear código para ubicar algo, entender un
  flujo, medir el impacto de un cambio o planificar, y cuando se diga "dónde está", "qué usa
  esto", "qué se rompe si cambio", "cómo llega este dato" o "dame contexto".
---

# code-context

El grafo (`graphify-out/graph.json`) cubre el código del repo desde la raíz: funciones, componentes, hooks, archivos y sus relaciones (`imports`, `calls`, `re_exports`, `contains`). Responde en pocas líneas lo que leyendo archivos cuesta miles de tokens. Leer código va después, y solo lo que el grafo señaló. El comando es `{graphify}` de `.claude/project.md`.

## Quién usa el grafo

- La sesión principal: en el triage y en todo trabajo que hace ella misma (skill `workflows`).
- Los subagentes: precargan esta skill, parten de los archivos y nodos que trae el brief y completan con graphify solo lo que les falta.
- Si `graphify-out/` no existe, `{graphify} update .` una vez en la raíz. Después de crear o renombrar archivos sin commitear, otra vez, nunca en paralelo con otro.

## La escalera

Sube un peldaño solo si el anterior no alcanzó.

| Necesitas | Comando | Qué devuelve |
|---|---|---|
| Qué es algo y con qué se conecta | `graphify explain "<Nombre>"` | Archivo y línea, y sus conexiones directas |
| Quién lo usa, qué se rompe si cambia | `graphify affected "<Nombre>"` | Consumidores hasta 2 saltos, con archivo:línea |
| Cómo llega A hasta B | `graphify path "<A>" "<B>"` | El camino más corto con el tipo de cada arista |
| No sabes el nombre | `graphify query "<términos>" --budget 800` | Nodos de entrada (línea `Start:`) y vecinos |

Nombres de nodo: las funciones, componentes y hooks llevan `()` (`useResolvedShape()`, `LayersPanel()`); los archivos van con extensión (`projects.ts`); las constantes, tal cual (`PROJECTS_QUERY_KEY`).

Después del grafo:

1. **Lee solo los archivos que señaló**, y con `offset` y `limit` si son largos. Uno o dos vecinos con el mismo patrón, no la carpeta entera.
2. **Grep para lo que el grafo no extrae**: claves de i18n, strings y copy, query keys literales dentro de arrays, clases o tokens de estilo, rutas de endpoints, contenido de JSON y Markdown.
3. **Para** en cuanto puedas responder. Reporta `archivo:línea`, no pegues archivos.

## Trampas

- `query` hace un BFS y se llena de nodos hub (barrels, `cn()`, hooks de sesión o de estado global). Úsala solo para encontrar el punto de entrada, toma los nombres de la línea `Start:` y sigue con `explain`. Nunca sin `--budget`.
- `affected` es la forma barata de medir el impacto antes de cambiar una firma, un hook compartido, un atom o una query key: úsala en vez de grepear el nombre por todo el repo.
- Un barrel en el camino (`index.ts`) es normal en `path`: el import real lo confirma `explain` sobre el archivo consumidor.
- Si hay git hooks de graphify, el grafo se reconstruye en cada commit y checkout. Lo que se creó o renombró después no está: si el grafo no encuentra algo que debería existir, búscalo con Glob y Grep, y después de cambios grandes sin commitear corre `{graphify} update .`.

## Nunca

- Leer `graphify-out/graph.json` directo ni construir un grafo por carpeta: hay uno solo, en la raíz.
- Leer `graphify-out/GRAPH_REPORT.md` salvo en una revisión de arquitectura completa.
- Leer `{generated_dirs}`.
