---
name: tanstack-query
description: TanStack Query v5 conventions - query key constants, cache policies, enabled and skipToken, pagination with keepPreviousData, useQueries for parallel data, mutations that invalidate and give feedback, optimistic updates, retries, and a persisted cache with its buster when the project has one. Use when writing or debugging useQuery, useQueries, useMutation, queryClient.invalidateQueries or setQueryData, and when the user says "no se actualiza", "invalida la query", "se queda con data vieja", "cache", "buster" or "reintenta".
---

# TanStack Query

Before writing, find how this repo sets up the client: where the `QueryClient` is created (defaults, retry policy), whether there is a central cache-policy module, whether the cache is persisted (a `PersistQueryClientProvider` or persister) and whether Jotai integrations (`jotai-tanstack-query`) are used. Follow what exists; the rules below say what to do when something is missing.

## References

- `references/query-client-api.md`: read when you need a QueryClient method not shown here (`getQueryState`, `isFetching`, `ensureQueryData`, `setQueryDefaults`).

## 1. Setup it expects

| Piece | Rule |
|---|---|
| One `QueryClient` | Created once (module-level or in a lazy `useState`), never per render or inside a feature |
| Defaults | `staleTime`, `gcTime`, `refetchOnWindowFocus` and the retry policy in the client's defaults, not repeated in every hook |
| Cache policies | If the project has a policy module (`CACHE_CONFIG`), spread the matching entry into each query; a new kind of data gets a new entry, never an inline `staleTime` |
| Persisted cache | Only when the project has one: a `buster` string and a dehydration filter that keeps transient and sensitive queries out |

## 2. Query keys

```ts
export const PROJECTS_QUERY_KEY = ["projects"] as const;

queryKey: [...PROJECTS_QUERY_KEY, organizationId, "page", pageQuery] as const;
```

- A hook that anything else invalidates exports a `<NAME>_QUERY_KEY` constant: the root, then the scope ids (user, organization, project), then the params.
- The key includes every variable the `queryFn` reads; otherwise one scope's data is served to another.
- Invalidation matches prefixes: `invalidateQueries({ queryKey: [...PROJECTS_QUERY_KEY, organizationId] })` refreshes the list and every page of that scope.
- Another feature invalidates your data by importing your constant through your public API. Never retype another hook's key as a string literal.
- A key used by `ensureQueryData` or `prefetchQuery` lives in a `queryOptions(...)` factory next to the hook.

## 3. Queries

```ts
export function useProject(projectId: string | null) {
	return useQuery({
		queryKey: [...PROJECT_QUERY_KEY, projectId] as const,
		queryFn: projectId === null ? skipToken : ({ signal }) => projectsService.getById(projectId, { signal }),
		...CACHE_CONFIG.project,
	});
}
```

- A missing id is `skipToken`, which keeps the types honest without `!`. Use `enabled` for conditions that aren't ids and when the component needs `refetch()`: `refetch` doesn't run a query whose `queryFn` is `skipToken`.
- Pass the `signal` to the HTTP client so a cancelled or superseded query aborts its request.
- Types come from the service's return type. Don't pass generics to `useQuery`.
- Derive in the component or with `select`; `select` runs on every render with a new function, so keep it a module-level function when the work is heavy.
- A hook returns the `useQuery` result, or a shaped object named by resource when it merges several sources. Never return `data` or the whole result under a generic name.

Consumers destructure and rename by resource, and render the four states:

```tsx
const { data: project, isLoading: isLoadingProject, isError, refetch } = useProject(projectId);

const status = resolveContentStatus({ isLoading: isLoadingProject, isError, isEmpty: project === undefined });
```

## 4. Pagination and parallel queries

- Pages keep the previous page on screen with `placeholderData: keepPreviousData`; dim the content while `isPlaceholderData`.
- Several independent resources for one screen use `useQueries` (or several `useQuery`), never a waterfall.
- Dependent queries chain through ids: the second query's `queryFn` is `skipToken` until the first one's data has the id.

## 5. Mutations

```ts
export function useDeleteProject() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (projectId: string) => projectsService.delete(projectId),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
	});
}
```

```tsx
const deleteProject = useDeleteProject();

const handleConfirmDelete = () => {
	deleteProject.mutate(project.id, {
		onSuccess: () => {
			toast.success("Project deleted");
			onClose();
		},
		onError: () => toast.error("The project couldn't be deleted"),
	});
};
```

- The hook owns the cache: invalidations in `onSuccess` for single calls and in `onSettled` for bulk mutations (some items may fail and the cache must still refresh), including other features' keys through their public API. The component owns the UI: toasts, closing dialogs, navigation, in the callbacks passed to `mutate`.
- Returning the `invalidateQueries` promise from the hook's callback keeps `isPending` true until the refetch lands. Do it when the dialog must close on fresh data.
- Callbacks passed to `mutate` don't fire if the component unmounts first. Anything that must always happen goes in the hook's callbacks.
- Every failed mutation shows an error toast. If the HTTP client already reports to monitoring, don't report it again.
- Use `mutate`, not `mutateAsync`, unless you need to await several mutations in order; then the caller handles the rejection.
- Bulk operations run `Promise.allSettled` over the single-item call and resolve with which ids succeeded and which failed, so the UI can keep only the failures.
- Name the mutation by the user's action and call it on the object: `deleteProject.mutate(...)`, `deleteProject.isPending`.
- Mutations don't retry by default.

## 6. Optimistic updates

Invalidate by default. When a toggle must feel instant:

```ts
onMutate: async ({ projectId, isFavorite }) => {
	await queryClient.cancelQueries({ queryKey: PROJECTS_QUERY_KEY });
	const previousProjects = queryClient.getQueryData<Project[]>(PROJECTS_QUERY_KEY);
	queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (projects) =>
		projects?.map((project) => (project.id === projectId ? { ...project, isFavorite } : project)),
	);
	return { previousProjects };
},
onError: (_error, _variables, context) =>
	queryClient.setQueryData(PROJECTS_QUERY_KEY, context?.previousProjects),
onSettled: () => queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY }),
```

The updater returns a new value and never edits the cached one (skill `functional-react`). Cancel before writing, snapshot, roll back on error, and still invalidate on settle.

## 7. Persisted cache (only if the project has one)

- Restored queries render immediately with their old data and refetch when stale.
- When the shape of a persisted query changes (a service maps fields differently, a key gains or loses a segment), bump the `buster`. Otherwise users keep reading the old shape until it expires.
- Transient queries (pages, pickers) and failed queries are never persisted. Sensitive data that shouldn't sit in `localStorage` gets excluded in the dehydration filter.

## 8. Query and client state together

- Server data stays in the query cache. An atom or store holds only client state (selection, active page, tool), and reads server data through the query, not a copy.
- Autosave of client state (an editor document) is a mutation: debounce it, keep the unsaved state on failure, show the save status, and never let a late response overwrite newer local edits (compare a version or timestamp).

## Pitfalls

- `initialData` counts as fresh data; for "show the previous page" use `placeholderData`.
- `staleTime` above `gcTime` lets data be collected while still "fresh".
- A key that misses a variable the `queryFn` reads serves the wrong data.
- Depending on the whole query result in an effect re-runs it every render; depend on `query.data` or a field.
- Calling hooks conditionally; use `skipToken` or `enabled`.

## Checklist

- [ ] Key built from the file's `<NAME>_QUERY_KEY` with every variable the `queryFn` reads.
- [ ] Policy from the project's cache defaults or policy module, not inline.
- [ ] Missing ids handled with `skipToken`, no `!`; `signal` passed to the request.
- [ ] Mutation invalidates every key it changes, through exported constants.
- [ ] The component shows an error toast on failure and the four states for queries.
- [ ] Persisted buster bumped if a persisted shape changed.
