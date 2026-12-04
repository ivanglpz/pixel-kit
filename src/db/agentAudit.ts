import {
  AGENT_ACTIVITY_PAGE_SIZE,
  pageOf,
  type AgentActivityEntry,
  type AgentActivityPage,
  type AgentCallOutcome,
  type AgentToolAccess,
} from "@/domain/agent-audit";
import { isEntityId } from "@/domain/ids";
import { getDatabase } from "./ports/database";
import type { AgentAuditRecord } from "./ports/records";

export interface AgentCallScope {
  readonly organizationId: string | null;
  readonly projectId: string | null;
}

export interface AgentCallEntry {
  readonly userId: string;
  readonly tokenId: string;
  readonly scope: AgentCallScope;
  readonly tool: string;
  readonly access: AgentToolAccess;
  readonly outcome: AgentCallOutcome;
  readonly errorCode: string | null;
  readonly durationMs: number;
}

export const NO_CALL_SCOPE: AgentCallScope = {
  organizationId: null,
  projectId: null,
};

function validId(value: unknown): string | null {
  return isEntityId(value) ? value : null;
}

export async function resolveCallScope(
  organizationId: unknown,
  projectId: unknown,
): Promise<AgentCallScope> {
  const project = validId(projectId);
  const organization = validId(organizationId);
  if (organization !== null || project === null) {
    return { organizationId: organization, projectId: project };
  }
  const db = await getDatabase();
  const found = await db.projects.findById(project);
  return {
    organizationId: found === null ? null : found.organizationId,
    projectId: project,
  };
}

export async function recordAgentCall(entry: AgentCallEntry): Promise<void> {
  try {
    const db = await getDatabase();
    await db.agentAudit.insert({
      userId: entry.userId,
      tokenId: entry.tokenId,
      organizationId: entry.scope.organizationId,
      projectId: entry.scope.projectId,
      tool: entry.tool,
      access: entry.access,
      outcome: entry.outcome,
      errorCode: entry.errorCode,
      durationMs: Math.max(0, Math.round(entry.durationMs)),
      createdAt: new Date(),
    });
  } catch (error) {
    console.error("Agent audit write failed:", error);
  }
}

function idsOf(
  records: readonly AgentAuditRecord[],
  pick: (record: AgentAuditRecord) => string | null,
): readonly string[] {
  const ids = records.flatMap((record) => {
    const id = pick(record);
    return id === null ? [] : [id];
  });
  return ids.filter((id, index) => ids.indexOf(id) === index);
}

function nameOf(
  names: ReadonlyMap<string, string>,
  id: string | null,
): string | null {
  if (id === null) return null;
  return names.get(id) ?? null;
}

export async function listAgentActivity(
  userId: string,
  cursor: string | null,
  titleOf: (tool: string) => string,
): Promise<AgentActivityPage> {
  const db = await getDatabase();
  const rows = await db.agentAudit.listByUser({
    userId,
    limit: AGENT_ACTIVITY_PAGE_SIZE + 1,
    beforeId: cursor,
  });
  const { items, nextCursor } = pageOf(rows, AGENT_ACTIVITY_PAGE_SIZE);
  const [projectNames, organizationNames] = await Promise.all([
    db.projects.findNames(idsOf(items, (record) => record.projectId)),
    db.organizations.findNames(idsOf(items, (record) => record.organizationId)),
  ]);
  const entries: readonly AgentActivityEntry[] = items.map((record) => ({
    id: record.id,
    tool: record.tool,
    toolTitle: titleOf(record.tool),
    access: record.access,
    outcome: record.outcome,
    errorCode: record.errorCode,
    organizationName: nameOf(organizationNames, record.organizationId),
    projectName: nameOf(projectNames, record.projectId),
    durationMs: record.durationMs,
    createdAt: record.createdAt.toISOString(),
  }));
  return { entries, nextCursor };
}

export function isActivityCursor(value: unknown): value is string {
  return isEntityId(value);
}
