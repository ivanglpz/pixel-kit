---
name: functional-react
description: Immutable, functional-style TypeScript for React code. State, props, query cache, atoms and arguments are never mutated; domain logic lives in pure functions; values are derived instead of synced. Use when writing or refactoring components, hooks, reducers, atoms, React Query cache updates (setQueryData, optimistic updates), selection state, tree or array transformations, and when the user says "inmutable", "no mutes el estado", "programación funcional", "paradigma funcional", "sin acumuladores" or "código declarativo".
---

# Functional React with TypeScript

The immutability rules (data never mutated, `const` only, no in-place methods, no `Set`, no `undefined` returns) are in `.claude/rules/code-style.md`. Here are the examples that apply them.

Logic lives in pure functions; effects (network, toasts, monitoring, navigation, storage, canvas APIs) stay at the edges: services, mutation callbacks, event handlers and effects. A value that can be computed from props, state, atoms or query data is computed, not stored.

## Updating values

| Intent | Write | Never |
|---|---|---|
| Add an element | `[...shapes, createdShape]` | `shapes.push(createdShape)` |
| Remove an element | `shapes.filter((shape) => shape.id !== shapeId)` | `splice`, `delete` |
| Replace one element | `pages.map((page) => (page.id === updatedPage.id ? updatedPage : page))` | `pages[index] = updatedPage` |
| Insert at a position | `[...layers.slice(0, index), layer, ...layers.slice(index)]` | `splice` |
| Sort or reverse | `shapes.toSorted(compareByZIndex)` or `[...shapes].sort(compareByZIndex)` | `shapes.sort(...)` on state, props or cache data |
| Change a field | `{ ...shape, x }` | `shape.x = x` |
| Change a nested field | `{ ...shape, style: { ...shape.style, fill } }` | assigning deep properties |
| Update a node in a tree | a recursive `updateShapeInTree(tree, shapeId, update)` that rebuilds the path to the node | finding the node and assigning to it |
| Drop a key | `const { password, ...safePayload } = payload` | `delete payload.password` |
| Merge objects | `{ ...DEFAULT_SETTINGS, ...savedSettings }` | `Object.assign(settings, savedSettings)` |
| Branch a value | `const label = isLocked ? "Unlock" : "Lock"` | `let label` plus `if` assignments |
| Branch a value three or more ways | a module-level pure `function formatSaveLabel(isSaving, hasUnsavedChanges, lastSavedAt)` with early returns | nested ternaries, an IIFE `(() => { if … return … })()` |
| Switch JSX by load state | `const status = resolveContentStatus({ isLoading, isError, isEmpty })`, then `{status === "empty" && <Empty />}` per state | an IIFE returning JSX, nested ternaries in JSX |
| Value from a `try` | `const document = parseProjectDocument(raw)` returning `ProjectDocument \| null` | `let document;` assigned inside `try` |
| Toggle an id | `selectedIds.includes(id) ? selectedIds.filter((selectedId) => selectedId !== id) : [...selectedIds, id]` | `new Set`, `set.add(id)` |
| Accumulate | `map`, `filter`, `reduce` returning new values | `let total = 0` plus a mutating loop |

## Plain patterns only

Functional means pure functions, derived values and new references, written with the most common, boring syntax. A reader should never stop to decode a trick.

```tsx
function formatSaveLabel(isSaving: boolean, hasUnsavedChanges: boolean): string {
	if (isSaving) return "Saving…";
	if (hasUnsavedChanges) return "Unsaved changes";
	return "Saved";
}

export function ProjectsPanel() {
	const projectsStatus = resolveContentStatus({ isLoading, isError, isEmpty: projects.length === 0 });
	const saveLabel = formatSaveLabel(isSaving, hasUnsavedChanges);

	return (
		<div>
			{projectsStatus === "loading" && <p>Loading…</p>}
			{projectsStatus === "error" && <p>Projects couldn't load</p>}
			{projectsStatus === "empty" && <p>No projects yet</p>}
			{projectsStatus === "ready" && <ProjectList projects={projects} />}
			<span>{saveLabel}</span>
		</div>
	);
}
```

Banned because they hide simple logic: IIFEs `(() => { ... })()`, nested ternaries, `&&` or `||` used for side effects, comma operators, `void` expressions, ref or closure flags, getters with side effects, and any "clever" one-liner that a plain `if` with early return or a named function says better.

## Types that enforce it

- Mark received data as read-only where it's cheap: `readonly` fields, `readonly Shape[]` for lists passed in.
- Literal catalogues use `as const`: `export const EXPORT_FORMATS = ["png", "jpeg", "svg"] as const;` and derive the union from them.
- Model transitions as a discriminated union on `kind` instead of several booleans that can contradict each other:

```ts
type ExportResult =
	| { kind: "idle" }
	| { kind: "exporting" }
	| { kind: "exported"; fileName: string }
	| { kind: "failed"; reason: ExportFailureReason };
```

## React state

```tsx
setSelectedIds((previousIds) => [...previousIds, shapeId]);
setFilters((previousFilters) => ({ ...previousFilters, search }));
```

- Use the updater form whenever the next value depends on the previous one.
- Values that change together go in a `useReducer` with a pure reducer in the feature's utils, so it can be tested without React:

```ts
type ExportEvent = { kind: "started" } | { kind: "finished"; fileName: string };

export function reduceExportResult(state: ExportResult, event: ExportEvent): ExportResult {
	switch (event.kind) {
		case "started":
			return { kind: "exporting" };
		case "finished":
			return { kind: "exported", fileName: event.fileName };
	}
}
```

- "Do this once" is a state transition (a `kind` that records it happened), never a ref used as a flag or a closure holding a mutable flag.
- Never mutate a prop or a value returned by a hook. Build a new one.

## React Query cache

```ts
queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (previousProjects) =>
	previousProjects?.filter((project) => project.id !== projectId),
);
```

- The updater receives the cached value: return a new one, never edit it.
- Optimistic updates: snapshot the previous value in `onMutate`, write a new one, restore the snapshot in `onError`.
- Paginated data is rebuilt level by level: `{ ...page, results: page.results.map(...) }`.
- If the cache is persisted, a change in a persisted shape bumps its buster.

## Atoms

```ts
const deleteShapesAtom = atom(null, (get, set, shapeIds: readonly string[]) => {
	set(shapesAtom, get(shapesAtom).filter((shape) => !shapeIds.includes(shape.id)));
});
```

- Atoms hold client state. Server data never goes into an atom.
- Write a new value; never mutate the current one, not even inside a write atom.
- Derived atoms compute from other atoms instead of storing a copy that has to be synced.
- History (undo/redo) stores immutable snapshots; replaying one writes it back, it never patches the current value.

## Pure functions

- Domain calculations (trees, bounds, series, rows, date ranges, permission checks) live in utils as typed pure functions; pass `now` or new ids in instead of reading the clock or generating them inside.
- Sequential async work is a chained `reduce` over a promise:

```ts
await files.reduce(
	(previousUpload, file) => previousUpload.then(() => uploadsService.upload(projectId, file)),
	Promise.resolve(),
);
```

## Return values: no `undefined`

Rule in `code-style.md`. In practice:

- Library calls that yield `undefined` (`find`, `at`, a missing key) are converted at once: `shapes.find(isSelected) ?? null`.
- Third-party option objects that treat an explicit `undefined` as an override: omit the key with a conditional spread, `...(maxWidth === null ? {} : { maxWidth })`.
- Narrow before calling instead of widening the parameter: filter the items that have an image with a type guard, then call `toImageUrl(image: string): string`.
- `undefined` only appears where something outside our code defines it: optional props and optional API fields we read, and a JSX attribute that React must omit (`aria-current={isActive ? "page" : undefined}`).

## Services and side effects

- Services are stateless object literals over the shared HTTP client. No module-level `let`, no caches in variables, no flags.
- Each side effect happens in one place: a handler, `onSuccess`/`onError`, or an effect. Compute what to do with a pure function, then perform the effect.

## Gotchas

- `const` only prevents reassignment. `const rows = []` can still be mutated; immutability means never calling mutating methods.
- Spread copies are shallow. Every nested level you change needs its own spread.
- A `forEach` that pushes into an outer array is a `map` or `filter` in disguise.
- Deep-cloning (`structuredClone`, JSON round trips) so that you can then mutate is a smell. Build the new value directly.
- Library options objects are props too: build new objects instead of patching the previous ones.
- Canvas and DOM nodes are external systems: changing them imperatively is allowed only inside their own event handlers or effects, and the source of truth stays in state.

## Review checklist

- [ ] No mutating method touches state, props, cache data, atom values or arguments.
- [ ] Every changed level of a state update is a new reference.
- [ ] Selection state is a `string[]`, not a `Set`.
- [ ] Values derivable from existing data are computed, not stored.
- [ ] No mutable `let`, accumulator or ref flag outlives a single expression.
- [ ] Domain logic sits in pure, typed functions outside the component.
- [ ] No synchronous function returns `undefined`: a concrete value, or `null` when absence is real.
- [ ] No IIFE and no nested ternary: branching values are named module-level functions.
