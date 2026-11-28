# QueryClient API

Get the client with `useQueryClient()` inside hooks. Build keys from the owning hook's `<NAME>_QUERY_KEY` constant.

```ts
const queryClient = useQueryClient();
const projectsKey = [...PROJECTS_QUERY_KEY, organizationId] as const;

queryClient.getQueryData<Project[]>(projectsKey);
queryClient.setQueryData<Project[]>(projectsKey, (projects) =>
	projects?.map((project) => (project.id === updatedProject.id ? updatedProject : project)),
);
queryClient.getQueryState(projectsKey);

queryClient.isFetching({ queryKey: PROJECTS_QUERY_KEY });
queryClient.isMutating();

queryClient.cancelQueries({ queryKey: projectsKey });
queryClient.invalidateQueries({ queryKey: projectsKey });
queryClient.invalidateQueries({ queryKey: projectsKey, exact: true });
queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] === "projects" });
queryClient.refetchQueries({ queryKey: projectsKey });
queryClient.resetQueries({ queryKey: projectsKey });

queryClient.prefetchQuery(projectQueryOptions(projectId));
await queryClient.ensureQueryData(projectQueryOptions(projectId));

queryClient.setQueryDefaults(PROJECTS_QUERY_KEY, { staleTime: PROJECTS_STALE_TIME_MS });
queryClient.getQueryDefaults(PROJECTS_QUERY_KEY);
```

- `invalidateQueries` marks matches stale and refetches the active ones; prefer it over `refetchQueries`.
- `ensureQueryData` returns cached data when present and fetches otherwise; use it inside a `queryFn` that depends on another query.
- `removeQueries` and `clear` drop cached data. Clearing the cache belongs to the logout flow in one place; don't call them from features.
