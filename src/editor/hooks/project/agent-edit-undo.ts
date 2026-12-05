import type { AgentEditUndoFailure } from "@/analytics/events";
import type { AgentEditSummary } from "@/domain/agent-edit";
import { editorSessions } from "@/editor/bridge/registry";
import { getPage, undoPatchFor } from "@/editor/bridge/pure-core";
import type { Patch } from "@/editor/core/history";
import type { EditorCore } from "@/editor/core/session";
import {
  fetchAgentEdit,
  type AgentEditResult,
} from "@/editor/services/project-document";

export class AgentEditUndoError extends Error {
  constructor(readonly reason: AgentEditUndoFailure) {
    super(`The agent edit couldn't be undone: ${reason}`);
  }
}

export interface AgentEditUndoInput {
  readonly core: EditorCore;
  readonly projectId: string;
  readonly summary: AgentEditSummary;
  readonly readLocalRev: () => number | null;
}

function assertSaved(core: EditorCore) {
  if (core.hasUnsavedChanges()) throw new AgentEditUndoError("unsaved");
}

function assertFresh(input: AgentEditUndoInput, remote: AgentEditResult) {
  const { core, projectId, summary, readLocalRev } = input;
  const isFresh =
    editorSessions.get(projectId) === core &&
    readLocalRev() === summary.rev &&
    remote.summary?.rev === summary.rev;
  if (!isFresh) throw new AgentEditUndoError("stale");
}

function patchFor(core: EditorCore, remote: AgentEditResult): Patch {
  const { undo } = remote;
  const page =
    undo === null ? null : getPage(core.getSnapshot().doc, undo.pageId);
  const patch =
    undo === null || page === null ? null : undoPatchFor(page, undo);
  if (patch === null) throw new AgentEditUndoError("unavailable");
  return patch;
}

export async function undoAgentEdit(input: AgentEditUndoInput): Promise<void> {
  const { core, projectId } = input;
  assertSaved(core);
  const remote = await fetchAgentEdit(projectId, true, undefined);
  assertFresh(input, remote);
  assertSaved(core);
  if (core.applyPatch(patchFor(core, remote)).kind === "rejected") {
    throw new AgentEditUndoError("rejected");
  }
  core.markAgentChanges([]);
}
