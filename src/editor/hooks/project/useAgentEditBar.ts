import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { track } from "@/analytics/client";
import {
  agentEditPhase,
  agentEditClockDelays,
  AGENT_EDIT_MARK_MS,
  type AgentEditSummary,
} from "@/domain/agent-edit";
import { useCore } from "@/editor/bridge/CoreContext";
import {
  getCurrentPage,
  isPagePending,
  topmostMarkIds,
} from "@/editor/bridge/pure-core";
import { useCoreSelector } from "@/editor/bridge/useCoreSelector";
import type { AgentEditResult } from "@/editor/services/project-document";
import { AgentEditUndoError, undoAgentEdit } from "./agent-edit-undo";
import { useAgentEdit } from "./useAgentEdit";
import { useCanEditProject } from "./useCanEditProject";
import {
  PROJECT_QUERY_KEY,
  useProject,
  type ProjectDetail,
} from "./useProject";
import { useRouteProjectId } from "./useRouteProjectId";

export interface AgentEditBarState {
  readonly rev: number;
  readonly tool: string;
  readonly phase: "live" | "done";
  readonly changedCount: number;
  readonly canUndo: boolean;
  readonly isUndoing: boolean;
  readonly onUndo: () => void;
  readonly onDismiss: () => void;
}

function useMarkAgentChanges(
  edit: AgentEditResult | undefined,
  project: ProjectDetail | undefined,
) {
  const core = useCore();
  const currentPageId = useCoreSelector("doc", (s) => s.doc.currentPageId);
  const isPageReady = useCoreSelector("doc", (s) => {
    const page = getCurrentPage(s.doc);
    return page !== null && !isPagePending(page);
  });
  const summary = edit?.summary;
  const localRev = project?.summary.rev;

  useEffect(() => {
    if (summary === undefined || summary === null || !isPageReady) return;
    if (summary.rev !== localRev) return;
    const remaining =
      AGENT_EDIT_MARK_MS - (Date.now() - Date.parse(summary.createdAt));
    const page = getCurrentPage(core.getSnapshot().doc);
    if (remaining <= 0 || page === null) return;
    core.markAgentChanges(topmostMarkIds(page, summary.changedIds));
    const timer = setTimeout(() => core.markAgentChanges([]), remaining);
    return () => {
      clearTimeout(timer);
      core.markAgentChanges([]);
    };
  }, [core, summary, localRev, isPageReady, currentPageId]);
}

function useClock(edit: AgentEditResult | undefined): number | null {
  const [now, setNow] = useState<number | null>(null);
  const summary = edit?.summary;

  useEffect(() => {
    if (summary === undefined || summary === null) return;
    const timers = agentEditClockDelays(summary, Date.now()).map((delay) =>
      setTimeout(() => setNow(Date.now()), delay),
    );
    return () => timers.forEach(clearTimeout);
  }, [summary]);

  return now;
}

function useUndoAgentEdit(projectId: string | null) {
  const t = useTranslations("editor.agentEdit");
  const core = useCore();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (summary: AgentEditSummary) => {
      if (projectId === null) throw new AgentEditUndoError("unavailable");
      await undoAgentEdit({
        core,
        projectId,
        summary,
        readLocalRev: () =>
          queryClient.getQueryData<ProjectDetail>([
            PROJECT_QUERY_KEY,
            projectId,
          ])?.summary.rev ?? null,
      });
    },
    onSuccess: (_result, summary) => {
      track("agent_edit_undo_done", {
        tool: summary.tool,
        changed_count: summary.changedIds.length,
      });
      toast.success(t("undone"));
    },
    onError: (error, summary) => {
      const reason =
        error instanceof AgentEditUndoError ? error.reason : "network";
      track("agent_edit_undo_failed", { tool: summary.tool, reason });
      toast.error(t(`failed.${reason}`));
    },
  });
}

interface VisibleEdit {
  readonly summary: AgentEditSummary;
  readonly phase: "live" | "done";
}

export function pickVisibleEdit(
  edit: AgentEditResult | undefined,
  project: ProjectDetail | undefined,
  now: number | null,
  isHidden: (rev: number) => boolean,
): VisibleEdit | null {
  const summary = edit?.summary;
  if (summary === undefined || summary === null || now === null) return null;
  if (project === undefined || summary.rev !== project.summary.rev) return null;
  const phase = agentEditPhase(summary, now);
  if (phase === "expired" || isHidden(summary.rev)) return null;
  return { summary, phase };
}

interface BarActions {
  readonly canUndo: boolean;
  readonly undo: ReturnType<typeof useUndoAgentEdit>;
  readonly dismiss: (rev: number) => void;
}

export function toBarState(
  { summary, phase }: VisibleEdit,
  { canUndo, undo, dismiss }: BarActions,
): AgentEditBarState {
  return {
    rev: summary.rev,
    tool: summary.tool,
    phase,
    changedCount: summary.changedIds.length,
    canUndo: summary.canUndo && canUndo,
    isUndoing: undo.isPending,
    onUndo: () => {
      if (undo.isPending) return;
      track("agent_edit_undo_clicked", { tool: summary.tool });
      undo.mutate(summary, { onSuccess: () => dismiss(summary.rev) });
    },
    onDismiss: () => {
      track("agent_edit_dismissed", { tool: summary.tool });
      dismiss(summary.rev);
    },
  };
}

export function useTrackAgentEditSeen(bar: AgentEditBarState) {
  const trackSeen = useEffectEvent(() => {
    track("agent_edit_seen", {
      tool: bar.tool,
      changed_count: bar.changedCount,
      can_undo: bar.canUndo,
    });
  });

  useEffect(() => {
    trackSeen();
  }, []);
}

export function useAgentEditBar(): AgentEditBarState | null {
  const projectId = useRouteProjectId();
  const project = useProject(projectId);
  const canEdit = useCanEditProject(projectId);
  const edit = useAgentEdit(projectId);
  const hasUnsavedChanges = useCoreSelector(
    "doc",
    (s) => s.doc.version !== s.doc.savedVersion,
  );
  const [dismissedRev, setDismissedRev] = useState<number | null>(null);
  const now = useClock(edit.data);
  const undo = useUndoAgentEdit(projectId);
  const visible = canEdit
    ? pickVisibleEdit(edit.data, project.data, now, (r) => r === dismissedRev)
    : null;

  useMarkAgentChanges(edit.data, project.data);

  if (visible === null) return null;
  return toBarState(visible, {
    canUndo: !hasUnsavedChanges,
    undo,
    dismiss: setDismissedRev,
  });
}
