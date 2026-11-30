import { ProjectConflictError } from "@/editor/services/project-document";
import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { carryViewState } from "@/editor/bridge/pure-core";
import { useCore } from "@/editor/bridge/CoreContext";
import { editorSessions } from "@/editor/bridge/registry";
import { useCoreSelector } from "@/editor/bridge/useCoreSelector";
import type { EditorCore } from "@/editor/core/session";
import {
  decideRemoteRevision,
  isExternalChangeDialogOpen,
  type RemoteRevisionDecision,
  type RemoteRevisionState,
} from "@/editor/utils/remote-revision";
import {
  loadProjectDetail,
  PROJECT_QUERY_KEY,
  useProject,
  type ProjectDetail,
} from "./useProject";
import {
  PROJECT_REVISION_QUERY_KEY,
  useProjectRevision,
} from "./useProjectRevision";
import { useRouteProjectId } from "./useRouteProjectId";
import { SAVE_TOAST_ID, type SaveChanges } from "./useSaveChanges";
import { useTranslations } from "next-intl";

export const EXTERNAL_UPDATE_TOAST_ID = "external-update";

export type ExternalChangeChoice = "keep-mine" | "load-new";

type LoadMode = "auto" | "choice";

interface LoadLatestVariables {
  readonly projectId: string;
  readonly core: EditorCore;
  readonly mode: LoadMode;
}

interface KeepMineVariables {
  readonly projectId: string;
  readonly core: EditorCore;
}

type LoadLatestResult = "loaded" | "skipped";

export interface ExternalChangeDialogState {
  readonly isOpen: boolean;
  readonly projectName: string | null;
  readonly pendingChoice: ExternalChangeChoice | null;
  readonly failedChoice: ExternalChangeChoice | null;
  readonly onKeepMine: () => void;
  readonly onLoadNew: () => void;
}

export interface ExternalChanges {
  readonly isPaused: boolean;
  readonly dialog: ExternalChangeDialogState;
}

function pendingChoiceOf(
  isKeeping: boolean,
  isLoadingByChoice: boolean,
): ExternalChangeChoice | null {
  if (isKeeping) return "keep-mine";
  return isLoadingByChoice ? "load-new" : null;
}

function failedChoiceOf(
  keepFailed: boolean,
  loadFailed: boolean,
): ExternalChangeChoice | null {
  if (keepFailed) return "keep-mine";
  return loadFailed ? "load-new" : null;
}

function storeDetail(
  queryClient: QueryClient,
  projectId: string,
  detail: ProjectDetail,
) {
  queryClient.setQueryData<ProjectDetail>(
    [PROJECT_QUERY_KEY, projectId],
    detail,
  );
  queryClient.setQueryData<number>(
    [PROJECT_REVISION_QUERY_KEY, projectId],
    (previous) =>
      previous === undefined
        ? detail.summary.rev
        : Math.max(previous, detail.summary.rev),
  );
}

interface ExternalStatusInput extends RemoteRevisionState {
  readonly hasConflict: boolean;
  readonly isKeeping: boolean;
  readonly hasKeepFailed: boolean;
  readonly isLoadingByChoice: boolean;
  readonly hasLoadFailedByChoice: boolean;
}

interface ExternalStatus {
  readonly decision: RemoteRevisionDecision;
  readonly pendingChoice: ExternalChangeChoice | null;
  readonly failedChoice: ExternalChangeChoice | null;
  readonly isOpen: boolean;
}

function useExternalStatus(
  projectId: string | null,
  input: ExternalStatusInput,
): ExternalStatus {
  const [openProjectId, setOpenProjectId] = useState<string | null>(null);
  const decision = decideRemoteRevision(input);
  const pendingChoice = pendingChoiceOf(
    input.isKeeping,
    input.isLoadingByChoice,
  );
  const failedChoice = failedChoiceOf(
    input.hasKeepFailed,
    input.hasLoadFailedByChoice,
  );
  const isOpen = isExternalChangeDialogOpen({
    wasOpen: openProjectId !== null && openProjectId === projectId,
    decision,
    hasConflict: input.hasConflict,
    hasUnsavedChanges: input.hasUnsavedChanges,
    isChoicePending: pendingChoice !== null,
    hasChoiceFailed: failedChoice !== null,
  });
  const nextOpenProjectId = isOpen ? projectId : null;
  if (nextOpenProjectId !== openProjectId) setOpenProjectId(nextOpenProjectId);
  return { decision, pendingChoice, failedChoice, isOpen };
}

export function useExternalChanges(saveChanges: SaveChanges): ExternalChanges {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();
  const core = useCore();
  const projectId = useRouteProjectId();
  const project = useProject(projectId);
  const revision = useProjectRevision(projectId);

  const hasUnsavedChanges = useCoreSelector(
    "doc",
    (snapshot) => snapshot.doc.version !== snapshot.doc.savedVersion,
  );

  const loadLatest = useMutation({
    mutationFn: async ({
      projectId: id,
      core: localCore,
      mode,
    }: LoadLatestVariables): Promise<LoadLatestResult> => {
      const detail = await loadProjectDetail(id, null);
      if (editorSessions.get(id) !== localCore) return "skipped";
      if (mode === "auto" && localCore.hasUnsavedChanges()) return "skipped";
      storeDetail(queryClient, id, detail);
      const view = carryViewState(localCore.getSnapshot(), detail.doc);
      const nextCore = editorSessions.replace(id, view.doc);
      nextCore?.select(view.selectedIds);
      return "loaded";
    },
    onSuccess: (result, { mode }) => {
      if (result === "skipped") return;
      saveChanges.reset();
      if (mode === "auto") {
        toast(t("externalUpdated"), {
          id: EXTERNAL_UPDATE_TOAST_ID,
        });
      }
    },
    onError: (_error, { mode }) => {
      if (mode !== "auto") return;
      toast.error(t("externalLoadFailed"), {
        id: EXTERNAL_UPDATE_TOAST_ID,
      });
    },
  });

  const keepMine = useMutation({
    mutationFn: async ({
      projectId: id,
      core: localCore,
    }: KeepMineVariables) => {
      storeDetail(queryClient, id, await loadProjectDetail(id, null));
      await saveChanges.mutateAsync({
        projectId: id,
        core: localCore,
        notifiesFailure: false,
      });
    },
    onSuccess: () => {
      toast.success(t("versionSaved"));
    },
  });

  const { decision, pendingChoice, failedChoice, isOpen } = useExternalStatus(
    projectId,
    {
      remoteRev: revision.data ?? null,
      localRev: project.data === undefined ? null : project.data.summary.rev,
      hasUnsavedChanges,
      isSaving: saveChanges.isPending,
      hasConflict: saveChanges.error instanceof ProjectConflictError,
      isKeeping: keepMine.isPending,
      hasKeepFailed: keepMine.isError,
      isLoadingByChoice:
        loadLatest.isPending && loadLatest.variables.mode === "choice",
      hasLoadFailedByChoice:
        loadLatest.isError && loadLatest.variables.mode === "choice",
    },
  );

  const handleKeepMine = () => {
    if (projectId === null || pendingChoice !== null) return;
    loadLatest.reset();
    keepMine.mutate({ projectId, core });
  };

  const handleLoadNew = () => {
    if (projectId === null || pendingChoice !== null) return;
    keepMine.reset();
    loadLatest.mutate({ projectId, core, mode: "choice" });
  };

  const reloadOnce = useEffectEvent((id: string) => {
    if (isOpen || loadLatest.isPending) return;
    loadLatest.mutate({ projectId: id, core, mode: "auto" });
  });

  useEffect(() => {
    if (projectId === null || decision !== "reload") return;
    reloadOnce(projectId);
  }, [projectId, decision, revision.data, revision.dataUpdatedAt]);

  useEffect(() => {
    if (isOpen) toast.dismiss(SAVE_TOAST_ID);
  }, [isOpen]);

  return {
    isPaused: isOpen || loadLatest.isPending || keepMine.isPending,
    dialog: {
      isOpen,
      projectName:
        project.data === undefined ? null : project.data.summary.name,
      pendingChoice,
      failedChoice,
      onKeepMine: handleKeepMine,
      onLoadNew: handleLoadNew,
    },
  };
}
