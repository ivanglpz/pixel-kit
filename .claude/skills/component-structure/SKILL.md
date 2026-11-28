---
name: component-structure
description: Fixed order for code inside files, components, hooks and functions, plus the rules against abstraction on top of abstraction and against prop drilling (components call the hook for app-level data instead of receiving it as a prop). Use when creating or refactoring a component, page, dialog, panel, table, hook or service, splitting a file, deciding whether to extract a helper, hook or component, or reviewing structure, and when the user says "ordena el código", "está todo revuelto", "reorganiza", "sin abstracciones", "no abstraigas", "muy enredado", "prop drilling", "muchas props" or "usa el hook directo".
---

# Component structure and minimal abstraction

## File layout, top to bottom

1. `"use client";` on the first line when the framework has Server Components and the file uses hooks, state, effects or browser APIs.
2. Imports: external packages, then aliases, then relative imports. Follow the order the file already has.
3. Types and interfaces, at module level. `interface` for props and object shapes, `type` for unions.
4. Constants in UPPER_SNAKE_CASE.
5. Pure helpers that only this file uses, as `function` declarations.
6. Small presentational sub-components that only this file uses.
7. The exported component or hook, as a named `function` declaration.

One exported component per file. When another file needs a helper or sub-component, move it to its own file in the feature. `export default` only where the framework requires it.

## Body order in components and hooks

Always these blocks, in this order, separated by one blank line, without section comments:

1. Environment hooks: router and route params, translation, the query client, current user or session, permissions.
2. Local state: `useReducer`, `useState`, `useRef`.
3. Data hooks that return values: queries, mutations, atoms and feature hooks.
4. Derived values: plain consts (or `useMemo` when `{react_compiler}` is off and the cost or identity needs it).
5. Handlers: arrow consts named `handle` plus the action (wrapped in `useCallback` only when the Compiler is off and a stable identity is needed).
6. Effect events, if the React version has `useEffectEvent`.
7. Effects: `useEffect` only for external systems.
8. Render: early returns for loading, error and empty states, intermediate JSX consts, then the final `return`. When only part of the JSX changes by state, derive one `status` with the other derived values and render one `{status === "..." && ...}` block per state. Never an IIFE.

If an earlier block needs a value that would be derived later, move that derivation into the hook that owns the data or into a module-level helper. Blocks never interleave.

Example (environment hooks, data hooks, derived values, handler, render):

```tsx
export function DeleteProjectDialog({ projects, open, onOpenChange, onSuccess }: DeleteProjectDialogProps) {
	const router = useRouter();

	const deleteProjects = useDeleteProjects();

	const count = projects.length;
	const [firstProject] = projects;

	const handleDelete = () => {
		if (count === 0) return;

		deleteProjects.mutate(
			{ projectIds: projects.map((project) => project.id) },
			{
				onSuccess: ({ succeededIds, failedIds }) => {
					if (failedIds.length > 0) toast.error(`${failedIds.length} projects couldn't be deleted`);
					onSuccess(succeededIds);
					router.push(PROJECTS_ROUTE);
				},
				onError: () => toast.error("The projects couldn't be deleted"),
			},
		);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogTitle>{count === 1 ? `Delete "${firstProject.name}"?` : `Delete ${count} projects?`}</DialogTitle>
				<Button variant="destructive" onClick={handleDelete} disabled={deleteProjects.isPending}>
					Delete
				</Button>
			</DialogContent>
		</Dialog>
	);
}
```

## Functions

- One function, one intent, named after what it does (`submitInvite`, `returnToProjects`), not after where it's called from (`goNext`). Split handlers that do several things.
- Inside a function: guard clauses and early returns, then the pure computation, then the effects (mutate, navigate, toast), then the return value.
- Up to three positional parameters; beyond that, one typed object.
- Keep nesting to about two levels. Flatten with early returns.

## No abstraction on top of abstraction

Write the code where it is used. Extract only when the extraction pays for itself.

Extract when:

- The same logic has two real callers. A single use stays inline, and an extraction with one caller is dead weight.
- The piece has its own domain name and responsibility and the call site reads better with it: a pure domain calculation, a presentational component reused across screens.
- It needs tests on its own: reducers, tree operations, geometry, date math.

Don't:

- Wrap a hook in another hook that only re-exports it. Call the real hook where it's used.
- Write a function that only forwards its arguments to another function.
- Add a factory, registry, config object, generic "engine", HOC, render prop or context to remove two duplicated lines.
- Create `helpers.ts`, `utils.ts`, managers or service layers that have a single caller.
- Make a component configurable through props for variants nobody uses yet (`variant`, `mode`, `isCompact`).
- Split a readable 120-line component into five 20-line components that only pass props down.
- Build hybrid or clever mechanisms when a straightforward path exists. Propose the simple option with its cost, and ask before building anything cleverer.
- Leave dead code, no-op stubs, unused exports or "just in case" parameters.

Depth limit: from a route, the reader reaches the code that does the work in at most two jumps (route → feature component or hook → service). A third layer needs a reason you can state in one sentence.

Naming test before extracting: if the only names you can find use "helper", "manager", "wrapper", "base", "generic", "common" or "utils", the extraction isn't a real concept. Leave the code inline.

## Derive before adding

Before adding `useState` or `useEffect`, check whether the value already exists: query flags, props, route params, atoms, loaded data. When two branches differ only in the data they use, choose the data once and run a single code path:

```ts
const isPageScope = pageId !== null;
const shapes = isPageScope ? pageShapes : projectShapes;
const hasSelection = shapes.some((shape) => selectedIds.includes(shape.id));
```

Don't force it: if the shared path is harder to read than two explicit branches, keep the branches.

## Review checklist

- [ ] File layout and body blocks follow the order above, without interleaving.
- [ ] Components, hooks and module helpers are named `function` declarations; handlers are arrow consts.
- [ ] Every extraction has a domain name and two real callers, or a testing reason.
- [ ] No passthrough hooks or functions; at most two jumps to the real work.
- [ ] No prop carries data the component could read with a hook; no value is forwarded through a component that doesn't use it.
- [ ] Handlers are named by intent; functions go guards, computation, effects.
- [ ] No unused exports, dead branches or speculative props.
- [ ] No IIFE or nested ternary anywhere; branching values live in named module-level functions.
