import { Types } from "mongoose";
import type {
  AgentEditRecord,
  AgentEditSummaryRecord,
} from "@/db/ports/records";
import type { AgentEditsRepository } from "@/db/ports/repositories";
import { isDuplicateKeyError } from "./duplicateKey";
import { AgentEdit, type AgentEditDocument } from "./schemas/agentEdits";
import { sessionOptions, type MongoSession } from "./session";

const SUMMARY_FIELDS =
  "rev fromRev tool pageId changedIds createdAt canUndo" as const;

function replaceOlder(
  session: MongoSession,
  input: AgentEditRecord,
  upsert: boolean,
) {
  return AgentEdit.updateOne(
    {
      projectId: new Types.ObjectId(input.projectId),
      rev: { $lt: input.rev },
    },
    {
      $set: {
        rev: input.rev,
        fromRev: input.fromRev,
        tool: input.tool,
        pageId: input.pageId,
        changedIds: input.changedIds,
        undoJson: input.undoJson,
        canUndo: input.undoJson !== null,
        createdAt: input.createdAt,
      },
    },
    { upsert, ...sessionOptions(session) },
  );
}

function saveLatest(session: MongoSession) {
  return async (input: AgentEditRecord): Promise<void> => {
    try {
      await replaceOlder(session, input, true);
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      await replaceOlder(session, input, false);
    }
  };
}

function toSummary(
  projectId: string,
  document: AgentEditDocument,
): AgentEditSummaryRecord {
  return {
    projectId,
    rev: document.rev,
    fromRev: document.fromRev,
    tool: document.tool,
    pageId: document.pageId,
    changedIds: document.changedIds,
    createdAt: document.createdAt,
    canUndo: document.canUndo,
  };
}

function findSummary(session: MongoSession) {
  return async (projectId: string): Promise<AgentEditSummaryRecord | null> => {
    const row = await AgentEdit.findOne({
      projectId: new Types.ObjectId(projectId),
    })
      .session(session)
      .select(SUMMARY_FIELDS)
      .lean<AgentEditDocument>();
    return row === null ? null : toSummary(projectId, row);
  };
}

function findUndoJson(session: MongoSession) {
  return async (projectId: string, rev: number): Promise<string | null> => {
    const row = await AgentEdit.findOne({
      projectId: new Types.ObjectId(projectId),
      rev,
    })
      .session(session)
      .select("undoJson")
      .lean<Pick<AgentEditDocument, "undoJson">>();
    return row === null ? null : row.undoJson;
  };
}

export function createMongoAgentEdits(
  session: MongoSession,
): AgentEditsRepository {
  return {
    saveLatest: saveLatest(session),
    findSummary: findSummary(session),
    findUndoJson: findUndoJson(session),
  };
}
