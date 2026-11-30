import type { ReactNode } from "react";
import { ProjectPageLoadContext } from "@/editor/hooks/project/project-page-load-context";
import { useProjectPageLoader } from "@/editor/hooks/project/useProjectPageLoader";
import { useRouteProjectId } from "@/editor/hooks/project/useRouteProjectId";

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
