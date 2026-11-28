import { saveProjectChanges, ProjectConflictError } from "@/services/projects";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { markSaved, type DocumentState } from "../core/document";
import { chunk, diffDocuments, MAX_OPS_PER_REQUEST } from "../core/ops";
import type { EditorCore } from "../core/session";
import { PROJECT_QUERY_KEY, type ProjectDetail } from "./useProject";

const SAVE_CHANGES_SCOPE = "project-changes";
const SAVE_TOAST_ID = "autosave";

interface SaveChangesVariables {
  readonly projectId: string;
  readonly core: EditorCore;
}

interface SaveChangesResult {
  readonly doc: DocumentState;
  readonly rev: number;
}

export function useSaveChanges() {
  const queryClient = useQueryClient();

  const setRev = (projectId: string, rev: number) => {
    queryClient.setQueryData<ProjectDetail>(
      [PROJECT_QUERY_KEY, projectId],
      (previous) =>
        previous === undefined
          ? previous
          : { ...previous, summary: { ...previous.summary, rev } },
    );
  };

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
      const ops = diffDocuments(saved.doc, doc);
      const hasPageChange = doc.currentPageId !== saved.doc.currentPageId;
      if (ops.length === 0 && !hasPageChange) {
        return { doc, rev: saved.summary.rev };
      }

      const groups = ops.length === 0 ? [ops] : chunk(ops, MAX_OPS_PER_REQUEST);
      const rev = await groups.reduce<Promise<number>>(
        (previous, group) =>
          previous.then(async (baseRev) => {
            const result = await saveProjectChanges(projectId, {
              baseRev,
              currentPageId: doc.currentPageId,
              ops: group,
            });
            setRev(projectId, result.rev);
            return result.rev;
          }),
        Promise.resolve(saved.summary.rev),
      );
      return { doc, rev };
    },
    onSuccess: ({ doc, rev }, { projectId, core }) => {
      queryClient.setQueryData<ProjectDetail>(
        [PROJECT_QUERY_KEY, projectId],
        (previous) =>
          previous === undefined
            ? previous
            : {
                ...previous,
                summary: { ...previous.summary, rev },
                doc: markSaved(doc),
              },
      );
      if (core.getSnapshot().doc.version === doc.version) core.markSaved();
      toast.dismiss(SAVE_TOAST_ID);
    },
    onError: (error) => {
      const message =
        error instanceof ProjectConflictError
          ? "This project was changed somewhere else. Reload the page to keep working."
          : "Your changes couldn't be saved. Trying again soon.";
      toast.error(message, { id: SAVE_TOAST_ID });
    },
  });
}
