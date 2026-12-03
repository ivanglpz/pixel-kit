import {
  saveProjectChanges,
  ProjectConflictError,
} from "@/editor/services/project-document";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  carryHydratedPages,
  chunk,
  diffDocuments,
  markSaved,
  MAX_OPS_PER_REQUEST,
  UnloadedBaselineError,
  type ProjectChanges,
} from "@/editor/bridge/pure-core";
import type { DocumentState } from "@/editor/core/document";
import type { EditorCore } from "@/editor/core/session";
import { PROJECT_QUERY_KEY, type ProjectDetail } from "./useProject";
import { PROJECT_REVISION_QUERY_KEY } from "./useProjectRevision";
import { useTranslations } from "next-intl";

const SAVE_CHANGES_SCOPE = "project-changes";
export const SAVE_TOAST_ID = "autosave";

async function computeChangeId(changes: Omit<ProjectChanges, "changeId">) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(changes)),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

interface SaveChangesVariables {
  readonly projectId: string;
  readonly core: EditorCore;
  readonly notifiesFailure: boolean;
}

interface SaveChangesResult {
  readonly doc: DocumentState;
  readonly rev: number;
}

export type SaveChanges = ReturnType<typeof useSaveChanges>;

function useSetRev() {
  const queryClient = useQueryClient();

  return (projectId: string, rev: number) => {
    queryClient.setQueryData<ProjectDetail>(
      [PROJECT_QUERY_KEY, projectId],
      (previous) =>
        previous === undefined
          ? previous
          : { ...previous, summary: { ...previous.summary, rev } },
    );
    queryClient.setQueryData<number>(
      [PROJECT_REVISION_QUERY_KEY, projectId],
      (previous) => (previous === undefined ? rev : Math.max(previous, rev)),
    );
  };
}

function useApplySaved() {
  const queryClient = useQueryClient();

  return (
    projectId: string,
    core: EditorCore,
    { doc, rev }: SaveChangesResult,
  ) => {
    queryClient.setQueryData<ProjectDetail>(
      [PROJECT_QUERY_KEY, projectId],
      (previous) =>
        previous === undefined
          ? previous
          : {
              ...previous,
              summary: { ...previous.summary, rev },
              doc: carryHydratedPages(markSaved(doc), previous.doc),
            },
    );
    if (core.getSnapshot().doc.version === doc.version) core.markSaved();
    toast.dismiss(SAVE_TOAST_ID);
  };
}

function sendGroups(
  projectId: string,
  startRev: number,
  currentPageId: string | null,
  groups: readonly ProjectChanges["ops"][],
  setRev: (projectId: string, rev: number) => void,
): Promise<number> {
  return groups.reduce<Promise<number>>(
    (previous, group) =>
      previous.then(async (baseRev) => {
        const pending = { baseRev, currentPageId, ops: group };
        const result = await saveProjectChanges(projectId, {
          ...pending,
          changeId: await computeChangeId(pending),
        });
        setRev(projectId, result.rev);
        return result.rev;
      }),
    Promise.resolve(startRev),
  );
}

async function persistChanges(
  projectId: string,
  savedDoc: DocumentState,
  savedRev: number,
  doc: DocumentState,
  setRev: (projectId: string, rev: number) => void,
): Promise<SaveChangesResult> {
  const ops = diffDocuments(savedDoc, doc);
  const hasPageChange = doc.currentPageId !== savedDoc.currentPageId;
  if (ops.length === 0 && !hasPageChange) return { doc, rev: savedRev };

  const groups = ops.length === 0 ? [ops] : chunk(ops, MAX_OPS_PER_REQUEST);
  const rev = await sendGroups(
    projectId,
    savedRev,
    doc.currentPageId,
    groups,
    setRev,
  );
  return { doc, rev };
}

function isSilentFailure(error: Error): boolean {
  return (
    error instanceof ProjectConflictError ||
    error instanceof UnloadedBaselineError
  );
}

export function useSaveChanges() {
  const t = useTranslations("editor.toasts");
  const queryClient = useQueryClient();
  const setRev = useSetRev();
  const applySaved = useApplySaved();

  return useMutation({
    scope: { id: SAVE_CHANGES_SCOPE },
    mutationFn: async ({
      projectId,
      core,
    }: SaveChangesVariables): Promise<SaveChangesResult> => {
      const saved = queryClient.getQueryData<ProjectDetail>([
        PROJECT_QUERY_KEY,
        projectId,
      ]);
      if (saved === undefined) throw new Error("The project isn't loaded");
      const doc = core.getSnapshot().doc;
      return persistChanges(
        projectId,
        saved.doc,
        saved.summary.rev,
        doc,
        setRev,
      );
    },
    onSuccess: (result, { projectId, core }) =>
      applySaved(projectId, core, result),
    onError: (error, { notifiesFailure }) => {
      if (!notifiesFailure || isSilentFailure(error)) return;
      toast.error(t("saveFailed"), { id: SAVE_TOAST_ID });
    },
  });
}
