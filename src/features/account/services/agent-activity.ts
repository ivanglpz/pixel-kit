import {
  isAgentCallOutcome,
  isAgentToolAccess,
  type AgentActivityEntry,
  type AgentActivityPage,
} from "@/domain/agent-audit";
import { isRecord } from "@/editor/document";
import { api } from "@/services/axios";

const READ_TIMEOUT_MS = 30_000;

function unexpectedShape(): Error {
  return new Error("The agent activity response has an unexpected shape");
}

function readNullableString(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value === "string") return value;
  throw unexpectedShape();
}

function toEntry(value: unknown): AgentActivityEntry {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.tool !== "string" ||
    typeof value.toolTitle !== "string" ||
    !isAgentToolAccess(value.access) ||
    !isAgentCallOutcome(value.outcome) ||
    typeof value.durationMs !== "number" ||
    typeof value.createdAt !== "string"
  ) {
    throw unexpectedShape();
  }
  return {
    id: value.id,
    tool: value.tool,
    toolTitle: value.toolTitle,
    access: value.access,
    outcome: value.outcome,
    errorCode: readNullableString(value.errorCode),
    organizationName: readNullableString(value.organizationName),
    projectName: readNullableString(value.projectName),
    durationMs: value.durationMs,
    createdAt: value.createdAt,
  };
}

function toPage(value: unknown): AgentActivityPage {
  if (!isRecord(value) || !Array.isArray(value.entries)) {
    throw unexpectedShape();
  }
  return {
    entries: value.entries.map(toEntry),
    nextCursor: readNullableString(value.nextCursor),
  };
}

export const fetchAgentActivity = async (
  cursor: string | null,
  signal: AbortSignal,
): Promise<AgentActivityPage> => {
  const response = await api.get<unknown>("/users/agent-activity", {
    params: cursor === null ? {} : { cursor },
    signal,
    timeout: READ_TIMEOUT_MS,
  });
  const body: unknown = response.data;
  return toPage(isRecord(body) ? body.data : null);
};
