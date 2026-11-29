import { createContext, useContext } from "react";

export type ProjectPageLoadStatus = "ready" | "loading" | "error";

export interface ProjectPageLoad {
  readonly status: ProjectPageLoadStatus;
  readonly retry: () => void;
}

export const ProjectPageLoadContext = createContext<ProjectPageLoad | null>(
  null,
);

export function useProjectPageLoad(): ProjectPageLoad {
  const load = useContext(ProjectPageLoadContext);
  if (load === null) {
    throw new Error(
      "useProjectPageLoad must be used inside a ProjectPageLoader",
    );
  }
  return load;
}
