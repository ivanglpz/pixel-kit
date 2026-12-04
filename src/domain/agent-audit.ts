export const AGENT_TOOL_ACCESS = ["read", "write", "destructive"] as const;
export type AgentToolAccess = (typeof AGENT_TOOL_ACCESS)[number];

export const AGENT_CALL_OUTCOMES = ["ok", "error"] as const;
export type AgentCallOutcome = (typeof AGENT_CALL_OUTCOMES)[number];

export const AGENT_ACTIVITY_PAGE_SIZE = 25;
export const AGENT_AUDIT_RETENTION_DAYS = 90;
export const AGENT_AUDIT_RETENTION_SECONDS =
  AGENT_AUDIT_RETENTION_DAYS * 24 * 60 * 60;

export interface AgentActivityEntry {
  readonly id: string;
  readonly tool: string;
  readonly toolTitle: string;
  readonly access: AgentToolAccess;
  readonly outcome: AgentCallOutcome;
  readonly errorCode: string | null;
  readonly organizationName: string | null;
  readonly projectName: string | null;
  readonly durationMs: number;
  readonly createdAt: string;
}

export interface AgentActivityPage {
  readonly entries: readonly AgentActivityEntry[];
  readonly nextCursor: string | null;
}

export function isAgentToolAccess(value: unknown): value is AgentToolAccess {
  return AGENT_TOOL_ACCESS.some((access) => access === value);
}

export function isAgentCallOutcome(value: unknown): value is AgentCallOutcome {
  return AGENT_CALL_OUTCOMES.some((outcome) => outcome === value);
}

export function pageOf<T extends { readonly id: string }>(
  rows: readonly T[],
  limit: number,
): { readonly items: readonly T[]; readonly nextCursor: string | null } {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const hasMore = rows.length > limit && last !== undefined;
  return { items, nextCursor: hasMore ? last.id : null };
}
