import { Types, type FilterQuery } from "mongoose";
import type {
  AssetCountRecord,
  AssetFacetsRecord,
  AssetIdFilter,
  AssetPageQuery,
  AssetPageRecord,
  AssetRecord,
  AssetScopeQuery,
  AssetSearchQuery,
  NewAssetRecord,
  ThumbnailAssetRecord,
  RemixSourcesQuery,
} from "@/db/ports/records";
import type { AssetsRepository } from "@/db/ports/repositories";
import { Asset, type AssetDocument } from "./schemas/assets";
import type { AssetSort, StorageObjectRef } from "@/domain/assets";
import { escapeRegExp } from "@/utils/regex";
import { firstCreated, sessionOptions, type MongoSession } from "./session";

interface CountGroup {
  readonly _id: Types.ObjectId | string;
  readonly count: number;
}

const SORT_ORDERS: Readonly<
  Record<AssetSort, Readonly<Record<string, 1 | -1>>>
> = {
  newest: { _id: -1 },
  oldest: { _id: 1 },
  name: { name: 1, _id: 1 },
  largest: { sizeBytes: -1, _id: -1 },
};

function toObjectId(id: string): Types.ObjectId {
  return new Types.ObjectId(id);
}

function toAssetRecord(asset: AssetDocument): AssetRecord {
  return {
    id: asset._id.toString(),
    organizationId: asset.organizationId.toString(),
    projectId: asset.projectId.toString(),
    uploadedById: asset.uploadedBy.toString(),
    purpose: asset.purpose,
    provider: asset.provider,
    storageKey: asset.storageKey,
    url: asset.url,
    name: asset.name,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    width: asset.width,
    height: asset.height,
    createdAt: new Date(asset.createdAt),
    updatedAt: new Date(asset.updatedAt),
  };
}

function toStoredAsset(input: NewAssetRecord) {
  return {
    organizationId: toObjectId(input.organizationId),
    projectId: toObjectId(input.projectId),
    uploadedBy: toObjectId(input.uploadedById),
    purpose: input.purpose,
    provider: input.provider,
    storageKey: input.storageKey,
    url: input.url,
    name: input.name,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    width: input.width,
    height: input.height,
  };
}

function sumTotalBytes(
  totals: readonly Readonly<{ totalBytes: number }>[],
): number {
  return totals.reduce((sum, group) => sum + group.totalBytes, 0);
}

function toCountRecord(group: CountGroup): AssetCountRecord {
  return { key: String(group._id), count: group.count };
}

function scopeMatch(scope: AssetScopeQuery): FilterQuery<AssetDocument> {
  return {
    organizationId: toObjectId(scope.organizationId),
    purpose: "upload",
    ...(scope.projectId === null
      ? {}
      : { projectId: toObjectId(scope.projectId) }),
  };
}

function idMatch(filter: AssetIdFilter): FilterQuery<AssetDocument> {
  if (filter.kind === "in") return { _id: { $in: filter.ids.map(toObjectId) } };
  if (filter.kind === "not-in") {
    return { _id: { $nin: filter.ids.map(toObjectId) } };
  }
  return {};
}

function pageMatch(query: AssetPageQuery): FilterQuery<AssetDocument> {
  return {
    ...scopeMatch(query),
    ...(query.mimeTypes.length === 0
      ? {}
      : { mimeType: { $in: [...query.mimeTypes] } }),
    ...(query.uploadedById === null
      ? {}
      : { uploadedBy: toObjectId(query.uploadedById) }),
    ...idMatch(query.ids),
  };
}

function countBy(
  session: MongoSession,
  field: string,
  match: FilterQuery<AssetDocument>,
) {
  return Asset.aggregate<CountGroup>([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]).session(session);
}

async function findMany(
  session: MongoSession,
  filter: FilterQuery<AssetDocument>,
): Promise<readonly AssetRecord[]> {
  const assets = await Asset.find(filter)
    .session(session)
    .lean<AssetDocument[]>();
  return assets.map(toAssetRecord);
}

function insertAsset(session: MongoSession) {
  return async (id: string, input: NewAssetRecord): Promise<AssetRecord> => {
    const created = await Asset.create(
      [{ _id: toObjectId(id), ...toStoredAsset(input) }],
      sessionOptions(session),
    );
    return toAssetRecord(firstCreated(created).toObject());
  };
}

function insertManyAssets(session: MongoSession) {
  return async (inputs: readonly NewAssetRecord[]): Promise<void> => {
    if (inputs.length === 0) return;
    await Asset.insertMany(inputs.map(toStoredAsset), sessionOptions(session));
  };
}

function upsertThumbnail(session: MongoSession) {
  return async (input: ThumbnailAssetRecord): Promise<void> => {
    const { projectId, purpose, ...fields } = toStoredAsset({
      ...input,
      purpose: "thumbnail",
    });
    await Asset.findOneAndUpdate(
      { projectId, purpose },
      { $set: fields },
      { upsert: true, new: true, ...sessionOptions(session) },
    );
  };
}

function listPage(session: MongoSession) {
  return async (query: AssetPageQuery): Promise<AssetPageRecord> => {
    const match = pageMatch(query);
    const [total, totals, assets] = await Promise.all([
      Asset.countDocuments(match).session(session),
      Asset.aggregate<{ totalBytes: number }>([
        { $match: match },
        { $group: { _id: null, totalBytes: { $sum: "$sizeBytes" } } },
      ]).session(session),
      Asset.find(match)
        .session(session)
        .sort(SORT_ORDERS[query.sort])
        .skip(query.offset)
        .limit(query.limit)
        .lean<AssetDocument[]>(),
    ]);
    return {
      items: assets.map(toAssetRecord),
      total,
      totalBytes: sumTotalBytes(totals),
    };
  };
}

function listInScope(session: MongoSession) {
  return (scope: AssetScopeQuery): Promise<readonly AssetRecord[]> =>
    findMany(session, scopeMatch(scope));
}

function facets(session: MongoSession) {
  return async (scope: AssetScopeQuery): Promise<AssetFacetsRecord> => {
    const match = scopeMatch(scope);
    const [byProject, byUploader, byMimeType, total] = await Promise.all([
      countBy(session, "projectId", match),
      countBy(session, "uploadedBy", match),
      countBy(session, "mimeType", match),
      Asset.countDocuments(match).session(session),
    ]);
    return {
      byProject: byProject.map(toCountRecord),
      byUploader: byUploader.map(toCountRecord),
      byMimeType: byMimeType.map(toCountRecord),
      total,
    };
  };
}

function findUploads(session: MongoSession) {
  return (ids: readonly string[]): Promise<readonly AssetRecord[]> =>
    findMany(session, { _id: { $in: ids.map(toObjectId) }, purpose: "upload" });
}

function listByProject(session: MongoSession) {
  return (projectId: string): Promise<readonly AssetRecord[]> =>
    findMany(session, { projectId: toObjectId(projectId) });
}

function findRemixSources(session: MongoSession) {
  return (query: RemixSourcesQuery): Promise<readonly AssetRecord[]> =>
    findMany(session, {
      $or: [
        { projectId: toObjectId(query.projectId), purpose: "thumbnail" },
        {
          organizationId: toObjectId(query.organizationId),
          purpose: "upload",
          url: { $in: [...query.urls] },
        },
      ],
    });
}

function searchAssets(session: MongoSession) {
  return async (query: AssetSearchQuery): Promise<readonly AssetRecord[]> => {
    const assets = await Asset.find({
      ...scopeMatch({
        organizationId: query.organizationId,
        projectId: null,
      }),
      ...(query.nameContains === null
        ? {}
        : {
            name: { $regex: escapeRegExp(query.nameContains), $options: "i" },
          }),
    })
      .session(session)
      .sort(SORT_ORDERS.newest)
      .limit(query.limit)
      .lean<AssetDocument[]>();
    return assets.map(toAssetRecord);
  };
}

function findStorageObjectsInUse(session: MongoSession) {
  return async (
    refs: readonly StorageObjectRef[],
  ): Promise<readonly StorageObjectRef[]> => {
    if (refs.length === 0) return [];
    const rows = await Asset.find({
      $or: refs.map((ref) => ({
        provider: ref.provider,
        storageKey: ref.storageKey,
      })),
    })
      .session(session)
      .select("provider storageKey")
      .lean<Pick<AssetDocument, "provider" | "storageKey">[]>();
    return rows.map((row) => ({
      provider: row.provider,
      storageKey: row.storageKey,
    }));
  };
}

function removeMany(session: MongoSession) {
  return async (ids: readonly string[]): Promise<void> => {
    await Asset.deleteMany(
      { _id: { $in: ids.map(toObjectId) } },
      sessionOptions(session),
    );
  };
}

function removeByProject(session: MongoSession) {
  return async (projectId: string): Promise<void> => {
    await Asset.deleteMany(
      { projectId: toObjectId(projectId) },
      sessionOptions(session),
    );
  };
}

export function createMongoAssets(session: MongoSession): AssetsRepository {
  return {
    insert: insertAsset(session),
    insertMany: insertManyAssets(session),
    upsertThumbnail: upsertThumbnail(session),
    listPage: listPage(session),
    listInScope: listInScope(session),
    facets: facets(session),
    findUploads: findUploads(session),
    listByProject: listByProject(session),
    findRemixSources: findRemixSources(session),
    search: searchAssets(session),
    findStorageObjectsInUse: findStorageObjectsInUse(session),
    deleteMany: removeMany(session),
    deleteByProject: removeByProject(session),
  };
}
