---
name: ship
description: Flujo fijo para commitear, subir una rama y abrir el PR contra la rama por defecto, y para mergearlo solo cuando el usuario dice que pasa, con limpieza de ramas y del worktree de la tarea y graphify actualizado en segundo plano. Lo corre la sesión principal. Úsala al cerrar una tarea que cambió código y cuando se diga "comitea", "sube", "pushea", "abre el PR", "pasa", "mergea" o "pásalo a main".
---

# ship

Lo corre la sesión de la tarea (su tab, skill `dispatch`), sin agentes: son comandos deterministas y un agente solo gastaría tokens en releer el contexto. `{key}` es el valor en `.claude/project.md`; `<base>` es `{default_branch}` (si falta, `git symbolic-ref --short refs/remotes/origin/HEAD | sed 's#origin/##'`); `<main>` es la raíz del checkout principal, la primera ruta de `git worktree list`.

## Qué significa cada pedido

| El usuario dice | Se hace |
|---|---|
| Nada, pero la tarea que cambió código terminó | Pasos 1 a 4: commit, push y PR solos |
| "comitea" | Pasos 1 y 2 |
| "sube", "pushea", "comitea y sube" | Pasos 1 a 3 |
| "abre el PR", "manda el PR" | Paso 4 (y 1 a 3 si hay cambios sin subir) |
| "pasa", "mergea", "pásalo a `<base>`" | Pasos 5 a 7 (y 1 a 4 si hay cambios sin subir) |

`{merge_effect}`. Con su "pasa" o "mergea" la sesión mergea sola; si no lo dijo, no se intenta. Nada se sube a mitad de una iteración visual que el usuario sigue ajustando.

## Pasos

1. **Stage y revisión barata.** Agrega solo los archivos de la tarea (`git add <archivos>`; nunca `.env*` ni credenciales), `git diff --staged --stat | tail -1` y `{check_comments}` si existe. No releas el diff completo: ya lo revisó `reviewer` o lo escribiste en esta tarea.
2. **Commit.** Conventional commit en español según `.claude/docs/git-conventions.md`, con cuerpo que explica el porqué. Si estás en `<base>`, crea antes la rama `type/kebab-description`; nunca se commitea en `<base>`.
3. **Push de la rama.** `git push -u origin <rama>`.
4. **PR contra `<base>`.**
   ```bash
   gh pr create --base <base> --head <rama> --title "<asunto del commit>" --body "<por qué, qué probar y dónde>"
   ```
   Si ya hay un PR abierto de esa rama, se reutiliza. Su link va en el reporte y en la bitácora, y la bitácora pasa a `Estado: por probar`.
5. **Merge**, solo con el ok del usuario, con commit de merge, y `<base>` local al día. En un worktree no se hace `switch` a `<base>`: se actualiza desde el checkout principal si lo tiene, o solo la ref si no:
   ```bash
   gh pr merge <rama> --merge && git fetch -q --prune origin
   if [ "$(git -C <main> branch --show-current)" = <base> ]; then git -C <main> pull --ff-only -q origin <base>
   else git -C <main> fetch -q origin <base>:<base>; fi
   ```
   Si el PR tiene conflictos o checks en rojo, para y avisa; no hagas rebase, merge manual ni force-push por tu cuenta.
6. **Limpieza**, todo con `git -C <main>` porque el worktree desaparece. Primero el worktree de la tarea, sin `--force` (si git lo rechaza por cambios, se avisa y no se fuerza), y después las ramas que ya están en `<base>`, en local y en origin. `-d` rechaza las que no están mergeadas, así que nunca se pierde trabajo:
   ```bash
   git -C <main> worktree remove {worktrees_dir}/<slug>
   git -C <main> branch --merged <base> --format='%(refname:short)' | grep -vx <base> \
     | while read -r b; do git -C <main> branch -d "$b"; done
   git -C <main> branch -r --merged origin/<base> --format='%(refname:lstrip=3)' | grep -vxE '<base>|HEAD' \
     | while read -r b; do git -C <main> push -q origin --delete "$b"; done
   ```
   Una rama que sigue en uso en otro worktree o en el checkout principal no se borra (git lo rechaza); las ramas sin mergear no se tocan, menciónalas si quedan. La bitácora pasa a `Estado: hecha`.
7. **graphify.** Después de todo push y de todo merge, lánzalo en segundo plano con `run_in_background`, en el checkout principal:
   ```bash
   cd <main> && {graphify} update . --force > /dev/null 2>&1
   ```
   No lo vigiles: nada de tail del log, polling ni comprobaciones. Cuando llegue la notificación, una línea basta.

## Nunca

- Merge ni push directo a `<base>` sin que el usuario diga que pasa.
- `git commit --amend`, `git rebase`, `git reset --hard`, `--no-verify`, ni force-push sin permiso explícito en ese momento.
- Borrar `<base>`, tags o ramas sin mergear.

## Respuesta

Una o dos líneas: hash y asunto del commit, la rama subida, el link del PR y si quedó mergeado, qué ramas y worktree se quitaron y que graphify quedó corriendo. Después del merge, que ya puede cerrar la tab. Sin recap del cambio.
