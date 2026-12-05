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
import { refreshAgentEdit } from "./useAgentEdit";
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

export function pendingChoiceOf(
  isKeeping: boolean,
  isLoadingByChoice: boolean,
): ExternalChangeChoice | null {
  if (isKeeping) return "keep-mine";
  return isLoadingByChoice ? "load-new" : null;
}

export function failedChoiceOf(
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

async function fetchLatest(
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
  void refreshAgentEdit(queryClient, projectId);
  return "loaded";
}

function useLoadLatest(saveChanges: SaveChanges) {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: LoadLatestVariables) =>
      fetchLatest(queryClient, variables),
    onSuccess: (result, { mode }) => {
      if (result === "skipped") return;
      saveChanges.reset();
      if (mode === "auto") {
        toast(t("externalUpdated"), { id: EXTERNAL_UPDATE_TOAST_ID });
      }
    },
    onError: (_error, { mode }) => {
      if (mode !== "auto") return;
      toast.error(t("externalLoadFailed"), { id: EXTERNAL_UPDATE_TOAST_ID });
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

type LoadLatestMutation = ReturnType<typeof useLoadLatest>;
type KeepMineMutation = ReturnType<typeof useKeepMine>;

function isChoiceLoad(mutation: LoadLatestMutation, isFlag: boolean): boolean {
  return (
    isFlag &&
    mutation.variables !== undefined &&
    mutation.variables.mode === "choice"
  );
}

function toStatusInput(
  saveChanges: SaveChanges,
  loadLatest: LoadLatestMutation,
  keepMine: KeepMineMutation,
  revisions: {
    readonly remoteRev: number | null;
    readonly localRev: number | null;
    readonly hasUnsavedChanges: boolean;
  },
): ExternalStatusInput {
  return {
    ...revisions,
    isSaving: saveChanges.isPending,
    hasConflict: saveChanges.error instanceof ProjectConflictError,
    isKeeping: keepMine.isPending,
    hasKeepFailed: keepMine.isError,
    isLoadingByChoice: isChoiceLoad(loadLatest, loadLatest.isPending),
    hasLoadFailedByChoice: isChoiceLoad(loadLatest, loadLatest.isError),
  };
}

function useReloadOnRemoteChange(
  projectId: string | null,
  core: EditorCore,
  decision: RemoteRevisionDecision,
  isOpen: boolean,
  loadLatest: LoadLatestMutation,
  revision: {
    readonly data: number | undefined;
    readonly dataUpdatedAt: number;
  },
) {
  const reloadOnce = useEffectEvent((id: string) => {
    if (isOpen || loadLatest.isPending) return;
    loadLatest.mutate({ projectId: id, core, mode: "auto" });
  });

  useEffect(() => {
    if (projectId === null || decision !== "reload") return;
    reloadOnce(projectId);
  }, [projectId, decision, revision.data, revision.dataUpdatedAt]);
}

function useExternalState(
  saveChanges: SaveChanges,
  loadLatest: LoadLatestMutation,
  keepMine: KeepMineMutation,
) {
  const projectId = useRouteProjectId();
  const project = useProject(projectId);
  const revision = useProjectRevision(projectId);
  const hasUnsavedChanges = useCoreSelector(
    "doc",
    (snapshot) => snapshot.doc.version !== snapshot.doc.savedVersion,
  );
  const status = useExternalStatus(
    projectId,
    toStatusInput(saveChanges, loadLatest, keepMine, {
      remoteRev: revision.data ?? null,
      localRev: project.data === undefined ? null : project.data.summary.rev,
      hasUnsavedChanges,
    }),
  );
  const projectName =
    project.data === undefined ? null : project.data.summary.name;

  return { projectId, projectName, revision, ...status };
}

export function useExternalChanges(saveChanges: SaveChanges): ExternalChanges {
  const core = useCore();
  const loadLatest = useLoadLatest(saveChanges);
  const keepMine = useKeepMine(saveChanges);
  const state = useExternalState(saveChanges, loadLatest, keepMine);
  const { projectId, pendingChoice, isOpen } = state;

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

  useReloadOnRemoteChange(
    projectId,
    core,
    state.decision,
    isOpen,
    loadLatest,
    state.revision,
  );

  useEffect(() => {
    if (isOpen) toast.dismiss(SAVE_TOAST_ID);
  }, [isOpen]);

  return {
    isPaused: isOpen || loadLatest.isPending || keepMine.isPending,
    dialog: {
      isOpen,
      projectName: state.projectName,
      pendingChoice,
      failedChoice: state.failedChoice,
      onKeepMine: handleKeepMine,
      onLoadNew: handleLoadNew,
    },
  };
}
