# .claude

Config de Claude Code agnóstica: agentes, skills, rules, docs, hook de triage y settings. Lo único propio del proyecto es `project.md`.

## Pirámide invertida

La confianza en los agentes sale de arriba hacia abajo: código (API y arquitectura que impiden el error) → análisis estático (ESLint con el plugin propio en `{lint_rules_dir}`, tipos, `.githooks/`, CI) → verificación (`{feature_map}`) → prosa (rules, skills, `CLAUDE.md`) → revisión humana. Cada corrección al agente se vuelve un check con la skill `guardrails` (tipo `corrección` en `workflows`), no una línea de prosa. Los hooks `lint-on-edit` y `block-unrequested-md` le devuelven el error al agente en el momento. `scripts/guardrail-stats.sh` da la foto: reglas propias, excepciones, comentarios, efectos, timers y líneas de prosa.

## Importar en otro repo

1. Copia la carpeta: `cp -R <origen>/.claude <repo>/` (sin `runs/` ni `settings.local.json`).
2. Reescribe `.claude/project.md`: stack, rutas, comandos, rama por defecto, política de tests y decisiones ya tomadas. Una clave que no aplica va como `none`. El plugin de lint (`{lint_rules_dir}`), `.githooks/` y CI viven en el repo, no en `.claude/`: se copian aparte o se empieza con `lint_rules_dir: none`.
3. Agrega al `.gitignore` del repo: `/.claude/runs/` y `/.claude/settings.local.json`.
4. Opcional: `graphify update .` en la raíz para el grafo de código.
5. El despacho a tabs (skill `dispatch`) necesita Herdr; el tablero "Tareas" necesita el mod `~/.config/herdr-app/mods/tareas`, que vive fuera del repo.

Nada más se edita. Rules, skills y agentes leen `{clave}` de `project.md`; `CLAUDE.md` (raíz) lo importa con `@.claude/project.md`.
