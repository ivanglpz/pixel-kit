---
name: testing
description: >
  Cómo se prueban los cambios: qué casos valen la pena y cuáles no, la lista corta de casos por
  pieza, dónde va cada test y cómo se corre, según la política de tests del proyecto. Úsala al
  escribir, revisar o planificar los tests de un fix, feature o cambio con lógica, o cuando se
  diga "pruebas", "tests", "pruébalo" o "cubre esto".
---

# testing

Un test existe para atrapar un bug que puede pasar de verdad. Si no puedes nombrar el escenario real que protege, no se escribe.

## Primero, la política

`.claude/project.md` dice si hay test runner (`{tests_dir}`, `{test_files}`, `{test_all}`) y si hay permiso para correrlos (`Test policy`). Si son `none` o no hay permiso: no se crean ni se corren tests salvo pedido; la lista de casos de esta skill se usa igual para planificar y para el reporte ("escenarios a probar"), y se verifica con `{typecheck}` y `{lint_fix}`. Montar un test runner es una decisión del usuario.

## Cuándo hay tests

| Trabajo | Tests |
|---|---|
| Fix con lógica | Uno que reproduce el escenario del bug. Queda como regresión con tag |
| Feature o cambio con lógica | La lista corta de casos del plan o del brief |
| Refactor | Ninguno nuevo; los existentes siguen verdes |
| Copy, estilos, className, layout, íconos, orden | Ninguno |

Lógica es: cálculos y agregaciones, transformaciones de datos, geometría y operaciones sobre árboles, fechas, permisos y gating, query keys e invalidaciones, servicios que mapean respuestas, reducers y transiciones de estado (undo/redo), manejo de errores y API handlers.

## La lista de casos

Los casos salen de lo pedido, no del código ya escrito: en una feature los fija la spec aprobada (la arma `planner`); en un fix, el bug. Máximo 10 casos para todo el pedido (lo normal, 3 a 6). Los escribe y los corre el escritor de la tarea (la sesión principal o `implementer`) antes del código: en un fix, el test que reproduce el bug se ve fallar antes del arreglo. `reviewer` verifica que los tests coincidan con la spec. El dueño del soporte de tests compartido es el escritor de la tarea, uno a la vez. Se eligen de:

1. El camino feliz con datos realistas.
2. Los bordes que llegan de verdad desde el API o el usuario: lista vacía, un solo elemento, `null` o `0` donde el backend los manda, un árbol sin hijos o muy anidado, límites de un rango.
3. El fallo que el usuario puede ver: un error del API termina en estado de error con retry, no en vacío ni en spinner infinito; la espera tiene límite y un resultado tardío (cambió la selección, la página o el proyecto) se descarta. Un caso representativo por flujo; otro solo si la reacción cambia (403 frente a 500).
4. El bug que motivó el cambio, si lo hay.

Cada caso lleva una línea con el escenario real que protege.

Ejemplo, "agrupar formas seleccionadas":

- el grupo nuevo contiene exactamente las formas seleccionadas, en su orden de capa;
- sus bounds envuelven a todas y las posiciones de los hijos quedan relativas al grupo, sin moverse en pantalla;
- agrupar formas de padres distintos las saca de sus padres sin dejar padres vacíos huérfanos;
- un undo deja el árbol idéntico al de antes;
- con una sola forma seleccionada no se crea grupo.

No van: que el canvas pinte el borde de selección, que el ícono cambie, ni el redondeo probado con veinte números.

## Lo que no se prueba

- Lo que TypeScript ya garantiza, ni estados que los tipos hacen imposibles.
- El comportamiento de las librerías: que TanStack cachee, que el validador valide, que React renderice.
- Markup estático, clases, estilos, copy ni snapshots.
- Cada combinación de props o cada código HTTP.
- Detalles de implementación: qué hooks internos se llamaron o cuántas veces se renderizó.
- Datos que el backend no puede mandar. Si dudas, mira el handler o el esquema antes de inventar el caso.

## Dónde

- Donde diga `{tests_dir}`, siguiendo la convención que ya exista (carpeta espejo o junto al código). Importa el código con el alias del proyecto, nunca con rutas relativas largas al código fuente. API handlers en entorno node.
- Soporte compartido (setup, render con providers, servidor de mocks, fixtures por área) en su carpeta de soporte. Antes de crear un helper o fixture, busca si ya existe.
- El código de la app nunca importa de los tests.

## Cómo

- Imports explícitos del runner; sin globals si el proyecto no los usa.
- Mocks de red con `onUnhandledRequest: "error"` o equivalente: todo request se mockea; nunca backend real, base de datos ni internet.
- Afirma sobre lo observable: el resultado de la función o del hook, los requests registrados, la caché o el estado, lo que ve el usuario.
- Nombres en inglés y descriptivos. Un test de bug lleva tag al inicio, `[B#]` bug o `[S#]` seguridad; busca el último número con `grep -rhoE "\[B[0-9]+\]" <tests> | sort -V | tail -1`.
- Estilo del repo: `const`, sin mutar, comentarios según `{comments_policy}`.

## Comandos

```bash
{test_files} <archivos de la tarea>
{test_all}
```

La suite completa solo al cerrar una feature o si tocaste el soporte compartido. Nada de navegador, dev server ni backend.

## Antes de reportar

- Los tests de la tarea pasan.
- `{typecheck}` limpio: los tests también se typechequean.
- El reporte dice los casos escritos con su escenario, el resultado del comando (`N passed | M failed`) y los casos descartados por no tener sentido si alguien podría esperarlos. Sin tests por política: los escenarios que el usuario debería probar.
