---
name: skill-authoring
description: >
  Cuándo y cómo un agente crea o amplía una skill en .claude/skills/ cuando le falta conocimiento
  que se va a repetir (una herramienta MCP, una librería, un patrón del repo, un proceso): dónde
  va, el formato del frontmatter, qué contenido vale la pena, cómo mantenerla agnóstica y cómo
  engancharla a los agentes que la necesitan. Úsala cuando un agente se da cuenta de que no sabe
  hacer algo que volverá a pedirse, o cuando se diga "crea una skill", "que el agente sepa X" o
  "documenta cómo se hace".
---

# skill-authoring

Una skill es conocimiento que se carga solo cuando hace falta. Se crea cuando aprendiste algo que la próxima tarea va a necesitar otra vez y que no está en el repo ni en otra skill.

## Antes: ¿es un check?

La prosa es la capa más cara y la menos confiable de la pirámide (skill `guardrails`). Si lo que vas a escribir es "nunca X" o "siempre Y" y se puede detectar con el AST, el tipo, la ruta del archivo o un hook, no va en una skill: es una regla de lint o un cambio de API. Una skill es para lo que pide juicio, para procesos y para herramientas. Ninguna skill repite lo que ya hace cumplir el lint.

## Cuándo sí y cuándo no

| Sí | No |
|---|---|
| Una herramienta MCP o externa con parámetros y trucos propios (Mobbin, Figma, monitoreo) | Algo que ya cubre una skill o una regla de `.claude/rules/`: se amplía esa |
| Un patrón que se repite en varias features y no está escrito | Un detalle de una sola tarea o una sola pantalla |
| Un proceso de varios pasos que costó descubrir | Lo que se lee en el código en una pasada |
| Una librería con gotchas en este stack | Documentación genérica que ya está en la web oficial |
| Un criterio que pide juicio (cuándo un `??` es legítimo, cómo nombrar por rol) | Un "nunca X" que el lint puede detectar: va a `{lint_rules_dir}` |

Antes de crear, revisa `ls .claude/skills` y las descripciones: ampliar una skill existente es mejor que una nueva que se pisa con ella.

## Agnóstica por defecto

`.claude/` se copia entre proyectos. Una skill no nombra el proyecto, su dominio, sus personas ni rutas fijas: usa `{key}` de `.claude/project.md` para rutas, comandos y decisiones, y si necesita un dato nuevo del proyecto, agrega la clave a `.claude/project.md` con su valor. Lo que solo vale para este proyecto (una decisión de UI, un patrón propio) va en `Settled decisions` de `.claude/project.md`, no en una skill.

## Dónde y formato

`.claude/skills/<nombre-kebab>/SKILL.md`, con este frontmatter:

```
---
name: <nombre-kebab>
description: >
  Qué sabe hacer y cuándo cargarla, en 3 a 6 líneas: el tema, los casos de uso y las frases
  con las que se pide ("usa X", "cómo se hace Y").
---
```

La `description` decide si se carga: nombra el tema, las situaciones y las palabras de disparo. El cuerpo va en el idioma del resto de `.claude/`, con nombres de código y herramientas en inglés, y cabe en unas 150 líneas: tablas de decisión, pasos, ejemplos buenos y malos. Nada de relleno ni de explicar lo obvio.

## Engancharla

- Al agente que la necesita siempre: agrégala a `skills:` en el frontmatter de `.claude/agents/<agente>.md`, y si depende de herramientas MCP, agrégalas a `tools:`.
- Si es de uso general, una línea en la lista de skills de `CLAUDE.md` ("Skills load on demand").
- Si reemplaza una sección de otra skill, deja ahí una línea que apunte a la nueva en lugar de duplicar.

## Quién la crea

La crean la sesión principal, `implementer` o `maintainer` cuando la necesitan y la listan en `Archivos:` del cierre. Los agentes de solo lectura (`explorer`, `reviewer`, `debugger`, `designer`, `planner`) la proponen en `Pendiente:` con el nombre y qué contendría, y la sesión principal la escribe. Nunca se borra una skill existente; se amplía o se corrige.
