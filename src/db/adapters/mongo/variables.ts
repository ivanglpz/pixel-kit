import { Types } from "mongoose";
import type {
  VariableCollectionFields,
  VariableCollectionRecord,
} from "@/db/ports/records";
import type { VariablesRepository } from "@/db/ports/repositories";
import {
  VariableCollectionModel,
  type VariableCollectionDocument,
} from "./schemas/variableCollections";
import { sessionOptions, type MongoSession } from "./session";

type StoredCollection = Omit<
  VariableCollectionDocument,
  "createdAt" | "updatedAt"
>;

function toCollectionRecord(row: StoredCollection): VariableCollectionRecord {
  return {
    collectionId: row.collectionId,
    organizationId: row.organizationId.toString(),
    name: row.name,
    modes: row.modes,
    defaultModeId: row.defaultModeId,
    variables: row.variables,
    rev: row.rev,
  };
}

function toStoredFields(fields: VariableCollectionFields) {
  return {
    name: fields.name,
    modes: fields.modes.map((mode) => ({ id: mode.id, name: mode.name })),
    defaultModeId: fields.defaultModeId,
    variables: [...fields.variables],
    rev: fields.rev,
  };
}

function organizationFilter(organizationId: string) {
  return { organizationId: new Types.ObjectId(organizationId) };
}

function listByOrganization(session: MongoSession) {
  return async (
    organizationId: string,
  ): Promise<readonly VariableCollectionRecord[]> => {
    const rows = await VariableCollectionModel.find(
      organizationFilter(organizationId),
    )
      .session(session)
      .sort({ _id: 1 })
      .lean<StoredCollection[]>();
    return rows.map(toCollectionRecord);
  };
}

function findFirst(session: MongoSession) {
  return async (
    organizationId: string,
    collectionId: string | null,
  ): Promise<VariableCollectionRecord | null> => {
    const row = await VariableCollectionModel.findOne({
      ...organizationFilter(organizationId),
      ...(collectionId === null ? {} : { collectionId }),
    })
      .session(session)
      .sort({ _id: 1 })
      .lean<StoredCollection>();
    return row === null ? null : toCollectionRecord(row);
  };
}

function insertIfNameFree(session: MongoSession) {
  return async (collection: VariableCollectionRecord): Promise<void> => {
    await VariableCollectionModel.updateOne(
      {
        ...organizationFilter(collection.organizationId),
        name: collection.name,
      },
      {
        $setOnInsert: {
          collectionId: collection.collectionId,
          ...toStoredFields(collection),
        },
      },
      { upsert: true, ...sessionOptions(session) },
    );
  };
}

function replaceAtRev(session: MongoSession) {
  return async (
    organizationId: string,
    collectionId: string,
    rev: number,
    fields: VariableCollectionFields,
  ): Promise<boolean> => {
    const written = await VariableCollectionModel.updateOne(
      { ...organizationFilter(organizationId), collectionId, rev },
      { $set: toStoredFields(fields) },
      sessionOptions(session),
    );
    return written.matchedCount === 1;
  };
}

function removeForOrganization(session: MongoSession) {
  return async (organizationId: string): Promise<void> => {
    await VariableCollectionModel.deleteMany(
      organizationFilter(organizationId),
      sessionOptions(session),
    );
  };
}

export function createMongoVariables(
  session: MongoSession,
): VariablesRepository {
  return {
    listByOrganization: listByOrganization(session),
    findFirst: findFirst(session),
    insertIfNameFree: insertIfNameFree(session),
    replaceAtRev: replaceAtRev(session),
    deleteForOrganization: removeForOrganization(session),
  };
}
