import { track } from "@/analytics/client";
import { pickRemixOrganization } from "@/domain/remix";
import type { IProject } from "@/domain/types";
import {
  useLastOrganization,
  useOrganizations,
} from "@/features/organizations";
import { useRemixProjectMutation } from "@/features/projects";
import { useProjects } from "@/hooks/useProjects";
import {
  ONBOARDING_TEMPLATE_COUNT,
  pickOnboardingTemplates,
  SHOWCASE_DESIGNS,
} from "@/utils/showcase";
import { useEffect, useEffectEvent, useRef } from "react";

export interface SampleProject {
  readonly id: string;
  readonly name: string;
}

const SAMPLE_TEMPLATE =
  pickOnboardingTemplates(SHOWCASE_DESIGNS, ONBOARDING_TEMPLATE_COUNT)[0] ??
  null;

export function canStartSample(
  targetId: string | null,
  projectCount: number | null,
  isEnabled: boolean,
): boolean {
  return isEnabled && targetId !== null && projectCount === 0;
}

export function useSampleTargetId(): string | null {
  const organizations = useOrganizations();
  const lastOrganizationId = useLastOrganization();
  if (!organizations.isSuccess) return null;
  return (
    pickRemixOrganization(organizations.data, lastOrganizationId)?._id ?? null
  );
}

export function toSampleProject(
  project: Pick<IProject, "_id" | "name"> | undefined,
): SampleProject | null {
  return project === undefined ? null : { id: project._id, name: project.name };
}

export function useSampleProject(isEnabled: boolean): SampleProject | null {
  const targetId = useSampleTargetId();
  const projects = useProjects(targetId);
  const hasStarted = useRef(false);
  const remix = useRemixProjectMutation();

  const canStart =
    SAMPLE_TEMPLATE !== null &&
    canStartSample(
      targetId,
      projects.isSuccess ? projects.data.length : null,
      isEnabled,
    );

  const start = useEffectEvent(() => {
    if (SAMPLE_TEMPLATE === null || targetId === null) return;
    if (hasStarted.current) return;
    hasStarted.current = true;
    remix.mutate(
      { projectId: SAMPLE_TEMPLATE.projectId, organizationId: targetId },
      { onSuccess: () => track("onboarding_sample_project_created") },
    );
  });

  useEffect(() => {
    if (canStart) start();
  }, [canStart]);

  return toSampleProject(remix.data);
}
