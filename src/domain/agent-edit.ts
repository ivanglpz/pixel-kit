export const AGENT_EDIT_RETENTION_DAYS = 14;
export const AGENT_EDIT_RETENTION_SECONDS =
  AGENT_EDIT_RETENTION_DAYS * 24 * 60 * 60;

export const AGENT_EDIT_LIVE_MS = 8000;
export const AGENT_EDIT_MARK_MS = 8000;
export const AGENT_EDIT_BAR_MS = 15 * 60 * 1000;
export const AGENT_EDIT_POLL_FAST_MS = 1500;
export const AGENT_EDIT_FAST_WINDOW_MS = 2 * 60 * 1000;

export interface AgentEditSummary {
  readonly rev: number;
  readonly fromRev: number;
  readonly tool: string;
  readonly pageId: string | null;
  readonly changedIds: readonly string[];
  readonly createdAt: string;
  readonly canUndo: boolean;
}

export interface AgentEditUndoResponse {
  readonly rev: number;
  readonly undo: unknown;
}

export type AgentEditPhase = "live" | "done" | "expired";

export function agentEditPhase(
  summary: AgentEditSummary,
  now: number,
): AgentEditPhase {
  const age = now - Date.parse(summary.createdAt);
  if (age < AGENT_EDIT_LIVE_MS) return "live";
  return age < AGENT_EDIT_BAR_MS ? "done" : "expired";
}

const CLOCK_PADDING_MS = 50;

export function agentEditClockDelays(
  summary: AgentEditSummary,
  now: number,
): readonly number[] {
  const age = now - Date.parse(summary.createdAt);
  return [0, AGENT_EDIT_LIVE_MS, AGENT_EDIT_BAR_MS].map((limit) =>
    limit === 0 ? 0 : Math.max(0, limit - age) + CLOCK_PADDING_MS,
  );
}

export function isAgentEditActive(
  summary: AgentEditSummary | null | undefined,
  now: number,
): boolean {
  return (
    summary !== null &&
    summary !== undefined &&
    now - Date.parse(summary.createdAt) < AGENT_EDIT_FAST_WINDOW_MS
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) && value.every((item) => typeof item === "string")
  );
}

function hasSummaryShape(
  raw: Readonly<Record<string, unknown>>,
): raw is Readonly<Record<string, unknown>> & AgentEditSummary {
  const { rev, fromRev, tool, pageId, changedIds, createdAt, canUndo } = raw;
  return (
    typeof rev === "number" &&
    typeof fromRev === "number" &&
    typeof tool === "string" &&
    typeof createdAt === "string" &&
    !Number.isNaN(Date.parse(createdAt)) &&
    typeof canUndo === "boolean" &&
    isStringArray(changedIds) &&
    (pageId === null || typeof pageId === "string")
  );
}

export function parseAgentEditSummary(raw: unknown): AgentEditSummary | null {
  if (!isRecord(raw) || !hasSummaryShape(raw)) return null;
  const { rev, fromRev, tool, pageId, changedIds, createdAt, canUndo } = raw;
  return { rev, fromRev, tool, pageId, changedIds, createdAt, canUndo };
}
