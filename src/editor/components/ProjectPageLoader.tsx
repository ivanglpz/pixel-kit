import type { ReactNode } from "react";
import { ProjectPageLoadContext } from "../hooks/ProjectPageLoadContext";
import { useProjectPageLoader } from "../hooks/useProjectPageLoader";
import { useRouteProjectId } from "../hooks/useRouteProjectId";

interface ProjectPageLoaderProps {
  readonly children: ReactNode;
}

export function ProjectPageLoader({ children }: ProjectPageLoaderProps) {
  const projectId = useRouteProjectId();
  const load = useProjectPageLoader(projectId);

  return (
    <ProjectPageLoadContext value={load}>{children}</ProjectPageLoadContext>
  );
}
