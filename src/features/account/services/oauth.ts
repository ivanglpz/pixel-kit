import { isAxiosError } from "axios";
import { isRecord } from "@/editor/document";
import type { ConnectionSummary, McpScope } from "@/domain/mcp-oauth";
import { MCP_SCOPES } from "@/domain/mcp-oauth";
import { api } from "@/services/axios";

const READ_TIMEOUT_MS = 30_000;
const WRITE_TIMEOUT_MS = 15 * 1000;
const NOT_FOUND_STATUS = 404;

export type ConsentDecision = "allow" | "deny";

export interface ConsentSubmission {
  readonly decision: ConsentDecision;
  readonly params: Readonly<Record<string, string>>;
  readonly organizationId: string;
  readonly scopes: readonly McpScope[];
}

function unexpectedShape(): Error {
  return new Error("The OAuth response has an unexpected shape");
}

function readData(body: unknown): unknown {
  return isRecord(body) ? body.data : null;
}

function isScope(value: unknown): value is McpScope {
  return MCP_SCOPES.some((scope) => scope === value);
}

function toConnectionSummary(value: unknown): ConnectionSummary {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.clientName !== "string" ||
    typeof value.organizationId !== "string" ||
    typeof value.createdAt !== "string" ||
    !Array.isArray(value.scopes)
  ) {
    throw unexpectedShape();
  }
  const organizationName =
    typeof value.organizationName === "string" ? value.organizationName : null;
  const lastUsedAt =
    typeof value.lastUsedAt === "string" ? value.lastUsedAt : null;
  return {
    id: value.id,
    clientName: value.clientName,
    organizationId: value.organizationId,
    organizationName,
    scopes: value.scopes.filter(isScope),
    createdAt: value.createdAt,
    lastUsedAt,
  };
}

export const submitConsent = async (
  submission: ConsentSubmission,
): Promise<string> => {
  const response = await api.post<unknown>("/oauth/authorize", submission, {
    timeout: WRITE_TIMEOUT_MS,
  });
  const data = readData(response.data);
  if (!isRecord(data) || typeof data.redirectTo !== "string") {
    throw unexpectedShape();
  }
  return data.redirectTo;
};

export const fetchConnections = async (
  signal: AbortSignal,
): Promise<readonly ConnectionSummary[]> => {
  const response = await api.get<unknown>("/users/connections/list", {
    signal,
    timeout: READ_TIMEOUT_MS,
  });
  const data = readData(response.data);
  if (!Array.isArray(data)) throw unexpectedShape();
  return data.map(toConnectionSummary);
};

function isNotFound(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === NOT_FOUND_STATUS;
}

export const revokeConnection = async (
  connectionId: string,
): Promise<string> => {
  try {
    await api.post<unknown>(
      "/users/connections/revoke",
      { connectionId },
      { timeout: WRITE_TIMEOUT_MS },
    );
    return connectionId;
  } catch (error) {
    if (isNotFound(error)) return connectionId;
    throw error;
  }
};
