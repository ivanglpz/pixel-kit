---
name: dead-code
description: Receta para encontrar y borrar código muerto gastando pocos tokens. Un script lista los candidatos, maintainer confirma los dudosos y borra, y reviewer revisa. Úsala con "borra código que no se usa", "limpia código muerto", "qué no se usa", "exports sin uso", "archivos huérfanos" o "limpia el i18n".
---

# dead-code

Es una limpieza (skill `workflows`): la corre `maintainer`, que es el único escritor de la tarea; la sesión principal lo lanza y pega su reporte en la bitácora. Nadie pega listados en la conversación: el script hace el barrido y `maintainer` la verificación y el borrado.

## Pasos

1. **Candidatos.** Con `{dead_code}` de `.claude/project.md`: `{dead_code} > <scratchpad>/dead-code.txt` y después solo `tail -1` para ver el total. Si es `none`, escribe en el scratchpad un script con la API del compilador de TypeScript que separe: archivos inalcanzables desde los entry points, símbolos sin referencias, usados solo por tests, exports que nadie importa y entradas de barrel sin uso. No instales herramientas nuevas sin pedirlo.
2. **Confirmación.** Confirma cada candidato con `graphify explain` y Grep. Deja la lista confirmada en el formato `ruta:línea — símbolo — acción` y los descartes en una línea cada uno.
3. **Borrado.** Borra tú la lista confirmada con `git rm` o Edit. Si hay claves de i18n huérfanas, bórralas en todos los locales.
4. **Revisión.** La lanza la sesión principal al recibir el reporte de `maintainer`: `reviewer` quick (sonnet) con el diff y este criterio: "nada borrado sigue en uso y no cambia el comportamiento".
5. **Cierre.** `{typecheck}`, `{test_all}` si la política lo permite y `{check_comments}` si existe. Los corre la sesión principal y pega la salida en la bitácora; después `ship` hasta el PR.

## Qué no es código muerto

- Los entry points del framework (rutas, layouts, API handlers, middleware, `_app`, `_document`, archivos de instrumentación, metadata) y lo que cargan configs (`*.config.*`).
- Lo que se importa dinámicamente o por string (registros de formas o componentes por nombre, `import()` con variables).
- Un helper usado dentro de su propio archivo: ahí solo sobra el `export`.
- Los símbolos usados solo por tests, si los tests protegen lógica que sí corre en producción: se borran solo cuando la función tampoco la usa nadie en producción.
- Las claves de i18n armadas con prefijos dinámicos o con valores que vienen de la API.
- Código generado (`{generated_dirs}`).

## Respuesta

La lista de lo borrado, agrupada por tipo, más la verificación, en pocas líneas. Nunca las claves de i18n.
