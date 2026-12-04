import { Types } from "mongoose";
import type {
  AgentAuditQuery,
  AgentAuditRecord,
  NewAgentAuditRecord,
} from "@/db/ports/records";
import type { AgentAuditRepository } from "@/db/ports/repositories";
import { AgentAudit, type AgentAuditDocument } from "./schemas/agentAudit";
import { sessionOptions, type MongoSession } from "./session";

function optionalId(id: string | null): Types.ObjectId | null {
  return id === null ? null : new Types.ObjectId(id);
}

function toRecord(document: AgentAuditDocument): AgentAuditRecord {
  return {
    id: document._id.toString(),
    userId: document.userId.toString(),
    tokenId: document.tokenId.toString(),
    organizationId:
      document.organizationId === null
        ? null
        : document.organizationId.toString(),
    projectId:
      document.projectId === null ? null : document.projectId.toString(),
    tool: document.tool,
    access: document.access,
    outcome: document.outcome,
    errorCode: document.errorCode,
    durationMs: document.durationMs,
    createdAt: document.createdAt,
  };
}

function insert(session: MongoSession) {
  return async (input: NewAgentAuditRecord): Promise<void> => {
    await AgentAudit.create(
      [
        {
          userId: new Types.ObjectId(input.userId),
          tokenId: new Types.ObjectId(input.tokenId),
          organizationId: optionalId(input.organizationId),
          projectId: optionalId(input.projectId),
          tool: input.tool,
          access: input.access,
          outcome: input.outcome,
          errorCode: input.errorCode,
          durationMs: input.durationMs,
          createdAt: input.createdAt,
        },
      ],
      sessionOptions(session),
    );
  };
}

function listByUser(session: MongoSession) {
  return async (
    query: AgentAuditQuery,
  ): Promise<readonly AgentAuditRecord[]> => {
    const userFilter = { userId: new Types.ObjectId(query.userId) };
    const filter =
      query.beforeId === null
        ? userFilter
        : { ...userFilter, _id: { $lt: new Types.ObjectId(query.beforeId) } };
    const rows = await AgentAudit.find(filter)
      .session(session)
      .sort({ _id: -1 })
      .limit(query.limit)
      .lean<AgentAuditDocument[]>();
    return rows.map(toRecord);
  };
}

export function createMongoAgentAudit(
  session: MongoSession,
): AgentAuditRepository {
  return { insert: insert(session), listByUser: listByUser(session) };
}
