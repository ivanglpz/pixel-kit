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

type LoadLatest = ReturnType<typeof useLoadLatest>;
type KeepMine = ReturnType<typeof useKeepMine>;

async function loadLatestDetail(
  queryClient: QueryClient,
  { projectId, core, mode }: LoadLatestVariables,
): Promise<LoadLatestResult> {
  const detail = await loadProjectDetail(projectId, null);
  if (editorSessions.get(projectId) !== core) return "skipped";
  if (mode === "auto" && core.hasUnsavedChanges()) return "skipped";
  storeDetail(queryClient, projectId, detail);
  const view = carryViewState(core.getSnapshot(), detail.doc);
  const nextCore = editorSessions.replace(projectId, view.doc);
  nextCore?.select(view.selectedIds);
  return "loaded";
}

function useLoadLatest(saveChanges: SaveChanges) {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: LoadLatestVariables) =>
      loadLatestDetail(queryClient, variables),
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
}

function useKeepMine(saveChanges: SaveChanges) {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ projectId, core }: KeepMineVariables) => {
      storeDetail(
        queryClient,
        projectId,
        await loadProjectDetail(projectId, null),
      );
      await saveChanges.mutateAsync({
        projectId,
        core,
        notifiesFailure: false,
      });
    },
    onSuccess: () => {
      toast.success(t("versionSaved"));
    },
  });
}

function deriveStatus(
  input: ExternalStatusInput,
  wasOpen: boolean,
): ExternalStatus {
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
    wasOpen,
    decision,
    hasConflict: input.hasConflict,
    hasUnsavedChanges: input.hasUnsavedChanges,
    isChoicePending: pendingChoice !== null,
    hasChoiceFailed: failedChoice !== null,
  });
  return { decision, pendingChoice, failedChoice, isOpen };
}

function useExternalStatus(
  projectId: string | null,
  saveChanges: SaveChanges,
  loadLatest: LoadLatest,
  keepMine: KeepMine,
): ExternalStatus {
  const project = useProject(projectId);
  const revision = useProjectRevision(projectId);
  const hasUnsavedChanges = useCoreSelector(
    "doc",
    (snapshot) => snapshot.doc.version !== snapshot.doc.savedVersion,
  );
  const [openProjectId, setOpenProjectId] = useState<string | null>(null);

  const status = deriveStatus(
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
    openProjectId !== null && openProjectId === projectId,
  );
  const nextOpenProjectId = status.isOpen ? projectId : null;
  if (nextOpenProjectId !== openProjectId) setOpenProjectId(nextOpenProjectId);
  return status;
}

function useAutoReload(
  projectId: string | null,
  core: EditorCore,
  status: ExternalStatus,
  loadLatest: LoadLatest,
) {
  const revision = useProjectRevision(projectId);

  const reloadOnce = useEffectEvent((id: string) => {
    if (status.isOpen || loadLatest.isPending) return;
    loadLatest.mutate({ projectId: id, core, mode: "auto" });
  });

  useEffect(() => {
    if (projectId === null || status.decision !== "reload") return;
    reloadOnce(projectId);
  }, [projectId, status.decision, revision.data, revision.dataUpdatedAt]);
}

export function useExternalChanges(saveChanges: SaveChanges): ExternalChanges {
  const core = useCore();
  const projectId = useRouteProjectId();
  const project = useProject(projectId);
  const loadLatest = useLoadLatest(saveChanges);
  const keepMine = useKeepMine(saveChanges);
  const status = useExternalStatus(
    projectId,
    saveChanges,
    loadLatest,
    keepMine,
  );

  const handleKeepMine = () => {
    if (projectId === null || status.pendingChoice !== null) return;
    loadLatest.reset();
    keepMine.mutate({ projectId, core });
  };

  const handleLoadNew = () => {
    if (projectId === null || status.pendingChoice !== null) return;
    keepMine.reset();
    loadLatest.mutate({ projectId, core, mode: "choice" });
  };

  useAutoReload(projectId, core, status, loadLatest);

  useEffect(() => {
    if (status.isOpen) toast.dismiss(SAVE_TOAST_ID);
  }, [status.isOpen]);

  return {
    isPaused: status.isOpen || loadLatest.isPending || keepMine.isPending,
    dialog: {
      isOpen: status.isOpen,
      projectName:
        project.data === undefined ? null : project.data.summary.name,
      pendingChoice: status.pendingChoice,
      failedChoice: status.failedChoice,
      onKeepMine: handleKeepMine,
      onLoadNew: handleLoadNew,
    },
  };
}
