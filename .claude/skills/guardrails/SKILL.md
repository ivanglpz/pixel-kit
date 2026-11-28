---
name: guardrails
description: >
  Convierte cada corrección al agente en un check determinista (cambio de API o de arquitectura,
  regla de lint con mensaje de causa raíz, tipo, hook o CI) en lugar de otra línea de prosa, y
  limpia el código existente para que los agentes no copien el anti-patrón. Úsala cuando el
  usuario corrige algo que un agente hizo mal, cuando un reviewer bloquea dos veces por lo mismo,
  cuando un patrón malo aparece en varios archivos, y cuando se diga "que no vuelva a pasar",
  "hazlo regla", "agrega un lint", "prohíbe esto", "guardrail" o "pirámide invertida".
---

# guardrails

El código es la memoria del agente: copia lo que ve, no lo que dice la prosa. Una regla en markdown es un pedido y una regla de lint es un hecho. El esfuerzo va de arriba hacia abajo, y cada capa de abajo cuesta más y da menos confianza:

| Capa | Qué es | Ejemplo |
|---|---|---|
| 1. Código | API y arquitectura que hacen imposible el error | un hook con nombre en vez de `useEffect` suelto; una carpeta que no puede importar a otra |
| 2. Análisis estático | lint, tipos, compilador, hooks, CI | `{lint_rules_dir}`, `{lint_config}`, `{typecheck}`, `.githooks/`, CI |
| 3. Verificación | evidencia de que funciona | escenario del `{feature_map}` que el usuario prueba |
| 4. Prosa | rules, skills, `CLAUDE.md` | solo lo que pide juicio |
| 5. Revisión humana | el usuario | lo que nada de lo anterior puede decidir |

## El ciclo de una corrección

Cuando el usuario corrige a un agente, o el mismo error aparece dos veces:

1. **¿Se puede hacer imposible?** Cambia la API, el tipo o la carpeta para que el código malo no compile o no tenga dónde vivir. Es la opción preferida.
2. **Si no, ¿se puede detectar?** Escribe la regla en `{lint_rules_dir}` (pasos abajo), o activa una regla existente de un plugin ya instalado en `{lint_config}`. Si es de proceso (git, archivos, comandos), va en un hook de `.claude/hooks/` o de `.githooks/`.
3. **Limpia todo lo existente en el mismo cambio.** La regla entra como `error` con 0 violaciones. Nunca como `warn`, nunca con baseline ni lista de archivos ignorados: el agente copia el anti-patrón que queda en el código.
4. **Borra la prosa que la regla reemplaza.** Si en `.claude/rules`, skills o `CLAUDE.md` había una línea que la decía, se borra. Lo que hace cumplir el lint no se repite en prosa.
5. **Solo si pide juicio**, una línea en la rule o skill que corresponda, nunca un archivo nuevo. Si una línea de prosa se rompe dos veces, vuelve al paso 1.

En la bitácora, la entrada dice qué corrección se volvió cuál check (`id` de la regla, hook o tipo).

## Escribir una regla de lint

- Un archivo por regla en `{lint_rules_dir}/rules/<id>.mjs`, registrado en `{lint_rules_dir}/index.mjs` y activado en `{lint_config}` con el scope de carpetas que corresponde. Una regla que depende de la carpeta va en el plugin o en una regla de zonas; `no-restricted-syntax` y `no-restricted-imports` en bloques con scope se pisan entre sí.
- Antes de escribir una regla, busca si un plugin ya instalado la tiene (`pnpm exec eslint --print-config <archivo>`). Nunca agregues una dependencia sin preguntar.
- El mensaje es la documentación y lo lee el agente en el momento del error. Va en cuatro partes:
  `<qué está mal>. <por qué rompe aquí>. Arreglo: <qué escribir en su lugar>. Ver: <skill o archivo>.`
  Ejemplo: `useEffect fuera de un hook. Los efectos sueltos en componentes derivan estado y se re-ejecutan en cada render. Arreglo: mueve la lógica a un hook use<Algo> en src/editor/hooks o src/hooks y llámalo desde el componente. Ver: skill react-hooks.`
- El mensaje apunta a la causa raíz, nunca a cómo silenciarlo. Si el arreglo depende del caso, el mensaje da las 2 o 3 salidas válidas.
- Detecta con el AST o con el tipo (`parserServices`), nunca con regex sobre el texto. Si hay falsos positivos (por ejemplo `router.push` frente a un array), usa el tipo.
- Una excepción real va con `// eslint-disable-next-line <id> -- <motivo>` en esa línea. El motivo es obligatorio porque lo exige el lint. Las excepciones se cuentan con `{guardrail_stats}`, y si crecen, la regla o la API está mal.

## Convenciones que hablan solas

El nombre del archivo o la carpeta puede cargar la restricción, así el agente la ve antes de escribir:

- `*.hot.ts` corre en cada frame y no puede asignar memoria (`pixel-kit/no-alloc-in-hot` en este proyecto, o lo que liste `{lint_config}`).
- Una carpeta de core puro no importa UI. Una carpeta de servidor no importa código de cliente. Los tipos compartidos viven en un lugar que ambos pueden importar.

Una convención nueva entra igual que una regla: con su check, con lo existente limpio y sin prosa extra.

## Qué no hacer

- No escribir comentarios para justificar un atajo. Un comentario que explica por qué algo está mal se convierte en el permiso que el próximo agente copia.
- No crear markdown que nadie pidió (notas, resúmenes, TODO.md): lo bloquea un hook. Lo que hay que recordar va en la bitácora de la tarea o se vuelve un check.
- No tratar una corrección puntual del usuario como una ley universal. Primero se pregunta si vale para todo el repo. Si vale, se vuelve un check. Si no, se queda en esa tarea.
- No agregar `warn`: o es error, o no es regla.

## Jardinería

El código crece por flujo, no por PRs aislados: un parche ignorado hoy se copia en todo el repo en semanas. En una auditoría o limpieza, `{guardrail_stats}` da la foto (reglas propias, excepciones, comentarios, efectos, timers, líneas de prosa). Cada patrón malo que se repite sale de la tabla de hallazgos como candidato a guardrail, con el ciclo de arriba.
