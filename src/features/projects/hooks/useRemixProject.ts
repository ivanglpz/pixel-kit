import type { IProject } from "@/domain/types";
import { track } from "@/analytics/client";
import { remixProject } from "@/features/projects/services/projects";
import { buildConnectProjectHref, buildProjectHref } from "@/config/routes";
import { pickRemixOrganization, type RemixGoal } from "@/domain/remix";
import {
  queryOptions,
  skipToken,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useRouter } from "next/router";
import { useEffect, useEffectEvent } from "react";
import {
  useLastOrganization,
  useOrganizations,
} from "@/features/organizations";
import { useTabs } from "@/editor/projects";
import { PROJECTS_ORGS_QUERY_KEY } from "@/hooks/useProjects";

const HTTP_NOT_FOUND = 404;
const REMIX_QUERY_KEY = "remix-project";
const REMIX_STALE_TIME_MS = Infinity;
const REMIX_GC_TIME_MS = 0;

export type RemixStatus =
  | { readonly kind: "copying" }
  | { readonly kind: "no-organization" }
  | { readonly kind: "not-found" }
  | { readonly kind: "failed"; readonly retry: () => void };

export interface RemixProjectState {
  readonly projectId: string | null;
  readonly status: RemixStatus;
}

function readProjectId(
  value: string | readonly string[] | undefined,
): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function useRemixTarget() {
  const router = useRouter();
  const organizations = useOrganizations();
  const lastOrganizationId = useLastOrganization();
  const target = organizations.isSuccess
    ? pickRemixOrganization(organizations.data, lastOrganizationId)
    : null;
  return {
    projectId: readProjectId(router.query.id),
    targetId: target?._id ?? null,
    organizations,
  };
}

function remixQueryOptions(projectId: string | null, targetId: string | null) {
  return queryOptions({
    queryKey: [REMIX_QUERY_KEY, projectId],
    queryFn:
      projectId === null || targetId === null
        ? skipToken
        : () => remixProject({ projectId, organizationId: targetId }),
    staleTime: REMIX_STALE_TIME_MS,
    gcTime: REMIX_GC_TIME_MS,
    retry: false,
  });
}

export function remixDestination(goal: RemixGoal, projectId: string): string {
  return goal === "connect"
    ? buildConnectProjectHref(projectId)
    : buildProjectHref(projectId);
}

export function useRemixProject(goal: RemixGoal): RemixProjectState {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addTab } = useTabs();
  const { projectId, targetId, organizations } = useRemixTarget();
  const remix = useQuery(remixQueryOptions(projectId, targetId));
  const remixed = remix.data;

  const finishRemix = useEffectEvent((project: IProject) => {
    track("project_remixed");
    void queryClient.invalidateQueries({ queryKey: [PROJECTS_ORGS_QUERY_KEY] });
    addTab(project);
    void router.replace(remixDestination(goal, project._id));
  });

  useEffect(() => {
    if (remixed !== undefined) finishRemix(remixed);
  }, [remixed]);

  if (organizations.isError) {
    const retry = () => void organizations.refetch();
    return { projectId, status: { kind: "failed", retry } };
  }
  if (organizations.isSuccess && targetId === null) {
    return { projectId, status: { kind: "no-organization" } };
  }
  if (remix.isError) {
    if (
      isAxiosError(remix.error) &&
      remix.error.response?.status === HTTP_NOT_FOUND
    ) {
      return { projectId, status: { kind: "not-found" } };
    }
    const retry = () => void remix.refetch();
    return { projectId, status: { kind: "failed", retry } };
  }
  return { projectId, status: { kind: "copying" } };
}
