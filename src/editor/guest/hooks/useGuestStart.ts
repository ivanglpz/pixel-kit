import { useRouter } from "next/router";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { buildGuestHref, buildGuestProjectHref } from "@/config/routes";
import { reportError } from "@/utils/report-error";
import {
  resolveGuestRoute,
  type GuestRoute,
  type GuestSource,
} from "@/editor/guest/utils/guest-source";
import type { GuestEntry } from "@/domain/guest-entry";
import type { GuestProjectsState } from "./useGuestProjects";

const TEMPLATE_SOURCE: GuestSource = { kind: "template" };

type CreateProject = (
  source: GuestSource,
  entry: GuestEntry,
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

function useGuestRoute(): GuestRoute | null {
  const router = useRouter();

  return router.isReady
    ? resolveGuestRoute(
        router.query.project,
        router.query.remix,
        router.query.from,
      )
    : null;
}

function useStartNavigation(onFailed: () => void) {
  const router = useRouter();
  const t = useTranslations("editor.guest");

  const goToProject = (projectId: string, entry: GuestEntry) => {
    void router.replace(buildGuestProjectHref(projectId, entry), undefined, {
      shallow: true,
    });
  };

  const fail = (error: unknown) => {
    reportError("The guest project couldn't be created", error);
    toast.error(t("loadError"));
    onFailed();
    void router.replace(buildGuestHref(), undefined, { shallow: true });
  };

  return { goToProject, fail };
}

export function useGuestStart(
  projects: GuestProjectsState,
  createProject: CreateProject,
) {
  const [hasFailed, setHasFailed] = useState(false);
  const navigation = useStartNavigation(() => setHasFailed(true));
  const route = useGuestRoute();

  const source = resolveStartSource(route, projects, hasFailed);
  const remixProjectId =
    source !== null && source.kind === "remix" ? source.projectId : null;
  const startsFromTemplate = source !== null && source.kind === "template";
  const entry: GuestEntry =
    route !== null && route.kind === "create" ? route.entry : "direct";

  const start = useEffectEvent((signal: AbortSignal) => {
    if (source === null) return;
    createProject(source, entry, signal)
      .then((projectId) => {
        if (projectId !== null) navigation.goToProject(projectId, entry);
      })
      .catch((error: unknown) => {
        if (!signal.aborted) navigation.fail(error);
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
