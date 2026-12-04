import type { AgentActivityPage } from "@/domain/agent-audit";
import { toolTitleOf } from "@/mcp/tool-title";
import { isActivityCursor, listAgentActivity } from "./agentAudit";

export type AgentActivityBody =
  | { readonly data: AgentActivityPage }
  | { readonly error: string };

export interface AgentActivityReply {
  readonly status: number;
  readonly body: AgentActivityBody;
}

function failure(status: number, error: string): AgentActivityReply {
  return { status, body: { error } };
}

function readCursor(value: unknown): string | null | undefined {
  if (value === undefined) return null;
  return isActivityCursor(value) ? value : undefined;
}

export async function agentActivityReply(
  method: string | undefined,
  cursorParam: unknown,
  userId: string,
): Promise<AgentActivityReply> {
  if (method !== "GET") return failure(405, "Method not allowed");
  const cursor = readCursor(cursorParam);
  if (cursor === undefined) return failure(400, "Invalid cursor");
  try {
    const data = await listAgentActivity(userId, cursor, toolTitleOf);
    return { status: 200, body: { data } };
  } catch (error) {
    console.error("Error while listing agent activity:", error);
    return failure(500, "Internal Server Error");
  }
}
