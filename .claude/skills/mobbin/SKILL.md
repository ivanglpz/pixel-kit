---
name: mobbin
description: >
  Cómo sacar referencias útiles de Mobbin con el MCP (search_screens, search_sections,
  search_flows): qué herramienta usar, cómo escribir la query, qué parámetros pasar, cómo leer las
  imágenes, quedarse con el patrón que se repite y traducirlo a los tokens y primitives del repo,
  y cómo citarlo. Úsala antes de diseñar o rediseñar una pantalla, panel, filtro, popover, tabla,
  formulario, dialog o chart, y cuando se diga "usa mobbin", "busca referencias", "cómo lo hacen
  otras apps", "mejora la ux" o "dale más diseño".
---

# mobbin

Mobbin es la fuente de referencias de diseño. Se busca antes de dibujar nada, y lo que se toma es un patrón que se repite en varias apps, nunca el estilo de una.

## Qué herramienta

| Necesito ver | Herramienta | `limit` |
|---|---|---|
| Una pantalla o un componente dentro de ella (panel de propiedades, popover, tabla, dialog, empty state) | `mcp__mobbin__search_screens` | 8 |
| Un recorrido de varios pasos (onboarding, invitar, exportar, wizard) | `mcp__mobbin__search_flows` | 3 |
| Una sección de sitio de marketing (pricing, hero) | `mcp__mobbin__search_sections` | 6 |

Casi siempre es `search_screens`.

## Parámetros

- `platform`: la del producto (`"web"` para apps de escritorio en navegador; iOS o Android solo si el producto es mobile).
- `output_destination: "code"` cuando la referencia termina en código del repo; `"doc"` si solo va a una especificación o auditoría. Igual en todas las llamadas de la tarea.
- `task_intent`: una frase en inglés que resume la tarea, idéntica en todas las llamadas ("Redesign the properties panel of a web-based design editor").
- `image_format: "jpg"`, `mode: "deep"` (default).
- `exclude_screen_ids` con los ids ya vistos cuando se repite una búsqueda parecida.

## La query

Una pantalla o componente por query, en inglés, con el tipo de producto. Sin palabras de estilo ("modern", "clean") ni listas de keywords.

- Bien: `"design editor layers panel"`, `"B2B admin users table filters"`, `"export dialog with format and scale options"`.
- Mal: `"modern clean export popover with chips dropdown and button"`.

Haz 2 o 3 queries con formulaciones distintas del mismo problema (el componente, el patrón alternativo, una app concreta del mismo tipo de producto). Si una vuelve pobre, reformula en vez de subir el `limit`.

## Leer los resultados

1. Mira las imágenes, no la metadata: qué hay en pantalla, cómo se agrupa, qué es primario.
2. Descarta lo que no sea del mismo tipo de producto y plataforma o no resuelva la pregunta.
3. Quédate con el patrón que aparece en la mayoría. Lo que hace una sola app no es patrón.
4. Anota por referencia: app, `mobbin_url`, qué resuelve y qué se toma.

## Traducir al repo

- Tokens, tipografía, radios y botones del proyecto (skill `ui-ux`); nunca los colores de la app de referencia.
- Primitives y componentes compartidos antes que nada hecho a mano. Si el patrón necesita un primitive que no existe, dilo en la especificación en lugar de inventarlo.
- Mantén lo que ya está resuelto (`Settled decisions` en `.claude/project.md`); una referencia no lo reabre sin que el usuario lo pida.

## Citar

En la especificación o el reporte, de 2 a 4 referencias como links markdown a su `mobbin_url`, con una línea de qué se tomó de cada una. Las `image_url` vencen: no se linkean. Si el resultado trae `ai_usage_notice`, se copia tal cual en el reporte.

## Guardar

Solo si el usuario pide guardar referencias: `mcp__mobbin__save_content` en una colección existente (`list_collections`); nunca se crean ni borran colecciones sin pedido.
