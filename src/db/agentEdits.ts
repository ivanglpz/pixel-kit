import type { AgentEditSummary } from "@/domain/agent-edit";
import { parseAgentEditUndo, type AgentEditUndo } from "@/editor/agent";
import type { AgentEditCapture } from "@/editor/agent";
import { getDatabase } from "./ports/database";

export interface AgentEditInput {
  readonly projectId: string;
  readonly tool: string;
  readonly rev: number;
  readonly fromRev: number;
  readonly capture: AgentEditCapture;
}

export async function recordAgentEdit(input: AgentEditInput): Promise<void> {
  try {
    const db = await getDatabase();
    await db.agentEdits.saveLatest({
      projectId: input.projectId,
      rev: input.rev,
      fromRev: input.fromRev,
      tool: input.tool,
      pageId: input.capture.pageId,
      changedIds: input.capture.changedIds,
      undoJson:
        input.capture.undo === null ? null : JSON.stringify(input.capture.undo),
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("Agent edit record failed:", error);
  }
}

export async function readAgentEditSummary(
  projectId: string,
): Promise<AgentEditSummary | null> {
  const db = await getDatabase();
  const record = await db.agentEdits.findSummary(projectId);
  if (record === null) return null;
  return {
    rev: record.rev,
    fromRev: record.fromRev,
    tool: record.tool,
    pageId: record.pageId,
    changedIds: record.changedIds,
    createdAt: record.createdAt.toISOString(),
    canUndo: record.canUndo,
  };
}

export async function readAgentEditUndo(
  projectId: string,
  rev: number,
): Promise<AgentEditUndo | null> {
  const db = await getDatabase();
  const json = await db.agentEdits.findUndoJson(projectId, rev);
  if (json === null) return null;
  try {
    return parseAgentEditUndo(JSON.parse(json));
  } catch {
    return null;
  }
}
