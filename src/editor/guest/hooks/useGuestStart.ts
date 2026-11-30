import { useRouter } from "next/router";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import {
  buildGuestHref,
  buildGuestProjectHref,
} from "@/utils/organizationRoutes";
import { reportError } from "@/utils/report-error";
import {
  resolveGuestRoute,
  type GuestRoute,
  type GuestSource,
} from "@/editor/guest/utils/guest-source";
import type { GuestProjectsState } from "./useGuestProjects";

const TEMPLATE_SOURCE: GuestSource = { kind: "template" };

type CreateProject = (
  source: GuestSource,
  signal: AbortSignal,
) => Promise<string | null>;

function resolveStartSource(
  route: GuestRoute | null,
  projects: GuestProjectsState,
  hasFailed: boolean,
): GuestSource | null {
  if (route === null || hasFailed) return null;
  if (route.kind === "create") return route.source;
  const isFirstEmptyList =
    route.kind === "list" &&
    projects.kind === "ready" &&
    projects.isFirstLoad &&
    projects.projects.length === 0;
  return isFirstEmptyList ? TEMPLATE_SOURCE : null;
}

export function useGuestStart(
  projects: GuestProjectsState,
  createProject: CreateProject,
) {
  const router = useRouter();
  const t = useTranslations("editor.guest");
  const [hasFailed, setHasFailed] = useState(false);

  const route: GuestRoute | null = router.isReady
    ? resolveGuestRoute(router.query.project, router.query.remix)
    : null;

  const source = resolveStartSource(route, projects, hasFailed);
  const remixProjectId =
    source !== null && source.kind === "remix" ? source.projectId : null;
  const startsFromTemplate = source !== null && source.kind === "template";

  const start = useEffectEvent((signal: AbortSignal) => {
    if (source === null) return;
    createProject(source, signal)
      .then((projectId) => {
        if (projectId === null) return;
        void router.replace(buildGuestProjectHref(projectId), undefined, {
          shallow: true,
        });
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        reportError("The guest project couldn't be created", error);
        toast.error(t("loadError"));
        setHasFailed(true);
        void router.replace(buildGuestHref(), undefined, { shallow: true });
      });
  });

  useEffect(() => {
    if (remixProjectId === null && !startsFromTemplate) return;
    const controller = new AbortController();
    start(controller.signal);
    return () => controller.abort();
  }, [remixProjectId, startsFromTemplate]);

  return { route, isStarting: source !== null };
}
