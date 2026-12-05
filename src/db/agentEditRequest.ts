import type { AgentEditSummary } from "@/domain/agent-edit";
import type { AgentEditUndo } from "@/editor/agent";
import { readAgentEditSummary, readAgentEditUndo } from "./agentEdits";
import { authorizeProject } from "./projectAccess";

export interface AgentEditPayload {
  readonly summary: AgentEditSummary | null;
  readonly undo: AgentEditUndo | null;
}

export type AgentEditBody =
  | { readonly data: AgentEditPayload }
  | { readonly error: string };

export interface AgentEditReply {
  readonly status: number;
  readonly body: AgentEditBody;
}

export interface AgentEditQuery {
  readonly userId: string;
  readonly projectId: unknown;
  readonly wantsUndo: boolean;
}

function failure(status: number, error: string): AgentEditReply {
  return { status, body: { error } };
}

export async function agentEditReply(
  query: AgentEditQuery,
): Promise<AgentEditReply> {
  if (typeof query.projectId !== "string") {
    return failure(400, "Invalid or missing project id");
  }
  try {
    const access = await authorizeProject(
      query.userId,
      query.projectId,
      query.wantsUndo ? "edit" : "view",
    );
    if (access.kind === "not-found") return failure(404, "Project not found");
    if (access.kind === "forbidden") {
      return failure(403, "Not authorized to edit this project");
    }
    const summary = await readAgentEditSummary(access.projectId);
    const undo =
      query.wantsUndo && summary !== null && summary.canUndo
        ? await readAgentEditUndo(access.projectId, summary.rev)
        : null;
    return { status: 200, body: { data: { summary, undo } } };
  } catch (error) {
    console.error("Error while reading the agent edit:", error);
    return failure(500, "Internal Server Error");
  }
}
