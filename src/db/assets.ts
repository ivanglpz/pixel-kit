import {
  isValidObjectId,
  Types,
  type ClientSession,
  type FilterQuery,
} from "mongoose";
import type { ImageRef } from "@/editor/agent";
import { documentToRows, loadProjectJson } from "@/editor/document";
import {
  getActiveStorageProvider,
  getStorageProvider,
} from "@/storage/registry";
import type { StorageFailureReason, StorageProvider } from "@/storage/types";
import {
  ASSET_FACET_FILE_TYPES,
  ASSET_THUMBNAIL_TRANSFORM,
  buildAssetKey,
  buildThumbnailKey,
  selectKeysToRemove,
  toAssetFileType,
  readAssetMimeType,
  toAssetMimeType,
  withCacheBust,
  type AssetFacets,
  type AssetListPage,
  type ProjectThumbnail,
  type AssetSort,
  type AssetSummary,
  type AssetUploader,
  type AssetUsage,
  type AssetUsageFilter,
  type KnownAssetFileType,
  type StorageObjectRef,
} from "@/utils/assets";
import {
  countAssetReferences,
  selectUsedAssetIds,
  summarizeAssetUsage,
  type AssetReferenceCount,
  type LayerRow,
} from "@/utils/assetUsage";
import { escapeRegExp } from "@/utils/regex";
import type { AssetProject } from "./assetAccess";
import { resolveStoredData } from "./projectDocument";
import { Asset, type AssetDocument } from "./schemas/assets";
import { Node } from "./schemas/nodes";
import { Project, type ProjectStorage } from "./schemas/projects";
import { UserSchema } from "./schemas/users";
import { toOwnPhotoUrl } from "./userAccount";

const THUMBNAIL_NAME = "preview";
const MISSING_PROJECT_NAME = "Deleted project";
const IMAGE_LAYER_KIND = "IMAGE";

export interface IncomingAssetFile {
  readonly filePath: string;
  readonly name: string;
}

export type AssetUploadOutcome =
  | { readonly kind: "uploaded"; readonly asset: AssetSummary }
  | { readonly kind: "unsupported-type" }
  | { readonly kind: "failed"; readonly reason: StorageFailureReason };

export type ThumbnailOutcome =
  | { readonly kind: "saved"; readonly thumbnail: ProjectThumbnail }
  | { readonly kind: "unsupported-type" }
  | { readonly kind: "failed"; readonly reason: StorageFailureReason };

export interface AssetListFilter {
  readonly organizationId: string;
  readonly projectId: string | null;
  readonly types: readonly KnownAssetFileType[];
  readonly uploadedBy: string | null;
  readonly usage: AssetUsageFilter;
  readonly sort: AssetSort;
  readonly offset: number;
  readonly limit: number;
}

export interface AssetFacetScope {
  readonly organizationId: string;
  readonly projectId: string | null;
}

export interface AgentAsset {
  readonly assetId: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
}

export interface AssetOwner {
  readonly assetId: string;
  readonly organizationId: string;
}

interface StoredUser {
  readonly _id: Types.ObjectId;
  readonly fullName: string;
  readonly photoUrl?: string | null;
}

interface NamedProject {
  readonly _id: Types.ObjectId;
  readonly name: string;
}

interface UsageProject extends NamedProject {
  readonly storage?: ProjectStorage;
}

interface StoredImageNode {
  readonly projectId: Types.ObjectId;
  readonly kind: string;
  readonly props?: { readonly image?: { readonly src?: unknown } };
}

interface OrganizationLayers {
  readonly rows: readonly LayerRow[];
  readonly projectNames: Readonly<Record<string, string>>;
}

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

function uniqueIds(ids: readonly string[]): readonly string[] {
  return [...new Set(ids)];
}

function toUploader(user: StoredUser): AssetUploader {
  return {
    _id: user._id.toString(),
    fullName: user.fullName,
    photoUrl: toOwnPhotoUrl(user.photoUrl),
  };
}

async function findProjectNames(
  projectIds: readonly string[],
): Promise<Readonly<Record<string, string>>> {
  const projects = await Project.find({
    _id: { $in: uniqueIds(projectIds).map(toObjectId) },
  })
    .select("name")
    .lean<NamedProject[]>();
  return Object.fromEntries(
    projects.map((project) => [project._id.toString(), project.name]),
  );
}

async function findUploaders(
  userIds: readonly string[],
): Promise<Readonly<Record<string, AssetUploader>>> {
  const users = await UserSchema.find({
    _id: { $in: uniqueIds(userIds).map(toObjectId) },
  })
    .select("fullName photoUrl")
    .lean<StoredUser[]>();
  return Object.fromEntries(
    users.map((user) => [user._id.toString(), toUploader(user)]),
  );
}

function readName(
  names: Readonly<Record<string, string>>,
  projectId: string,
): string {
  return Object.hasOwn(names, projectId)
    ? names[projectId]
    : MISSING_PROJECT_NAME;
}

export function toAssetSummary(
  asset: AssetDocument,
  projectName: string,
  uploader: AssetUploader | null,
): AssetSummary {
  return {
    _id: asset._id.toString(),
    name: asset.name,
    url: asset.url,
    thumbnailUrl: getStorageProvider(asset.provider).publicUrl(
      asset.storageKey,
      ASSET_THUMBNAIL_TRANSFORM,
    ),
    width: asset.width,
    height: asset.height,
    sizeBytes: asset.sizeBytes,
    mimeType: asset.mimeType,
    fileType: toAssetFileType(asset.mimeType),
    project: { _id: asset.projectId.toString(), name: projectName },
    uploadedBy: uploader,
    createdAt: new Date(asset.createdAt).toISOString(),
    updatedAt: new Date(asset.updatedAt).toISOString(),
  };
}

async function toAssetSummaries(
  assets: readonly AssetDocument[],
): Promise<readonly AssetSummary[]> {
  const [projectNames, uploaders] = await Promise.all([
    findProjectNames(assets.map((asset) => asset.projectId.toString())),
    findUploaders(assets.map((asset) => asset.uploadedBy.toString())),
  ]);
  return assets.map((asset) => {
    const uploaderId = asset.uploadedBy.toString();
    return toAssetSummary(
      asset,
      readName(projectNames, asset.projectId.toString()),
      Object.hasOwn(uploaders, uploaderId) ? uploaders[uploaderId] : null,
    );
  });
}

async function removeOrLog(
  provider: StorageProvider,
  key: string,
): Promise<void> {
  const cleanup = await provider.remove([key]);
  if (cleanup.kind === "failed") {
    console.error(
      `Orphaned storage key ${provider.id}:${key}:`,
      cleanup.detail,
    );
  }
}

export async function uploadProjectAsset(input: {
  readonly project: AssetProject;
  readonly userId: string;
  readonly file: IncomingAssetFile;
}): Promise<AssetUploadOutcome> {
  const provider = getActiveStorageProvider();
  const assetId = new Types.ObjectId();
  const key = buildAssetKey(input.project.projectId, assetId.toString());
  const stored = await provider.upload({
    filePath: input.file.filePath,
    key,
    overwrite: false,
  });
  if (stored.kind === "failed") {
    console.error("Asset upload failed:", stored.detail);
    return { kind: "failed", reason: stored.reason };
  }

  const storedMimeType = readAssetMimeType(stored.value.mimeType);
  if (storedMimeType === null) {
    await removeOrLog(provider, stored.value.key);
    return { kind: "unsupported-type" };
  }

  const created = await Asset.create({
    _id: assetId,
    organizationId: toObjectId(input.project.organizationId),
    projectId: toObjectId(input.project.projectId),
    uploadedBy: toObjectId(input.userId),
    purpose: "upload",
    provider: provider.id,
    storageKey: stored.value.key,
    url: withCacheBust(stored.value.url, Date.now()),
    name: input.file.name,
    mimeType: storedMimeType,
    sizeBytes: stored.value.sizeBytes,
    width: stored.value.width,
    height: stored.value.height,
  }).catch(async (error: unknown) => {
    await removeOrLog(provider, stored.value.key);
    throw error;
  });

  const [asset] = await toAssetSummaries([created.toObject()]);
  return { kind: "uploaded", asset };
}

export async function saveProjectThumbnail(input: {
  readonly project: AssetProject;
  readonly userId: string;
  readonly file: IncomingAssetFile;
}): Promise<ThumbnailOutcome> {
  const provider = getActiveStorageProvider();
  const stored = await provider.upload({
    filePath: input.file.filePath,
    key: buildThumbnailKey(input.project.projectId),
    overwrite: true,
  });
  if (stored.kind === "failed") {
    console.error("Thumbnail upload failed:", stored.detail);
    return { kind: "failed", reason: stored.reason };
  }

  const storedMimeType = readAssetMimeType(stored.value.mimeType);
  if (storedMimeType === null) {
    await removeOrLog(provider, stored.value.key);
    return { kind: "unsupported-type" };
  }

  const url = withCacheBust(stored.value.url, Date.now());
  await Asset.findOneAndUpdate(
    {
      projectId: toObjectId(input.project.projectId),
      purpose: "thumbnail",
    },
    {
      $set: {
        organizationId: toObjectId(input.project.organizationId),
        uploadedBy: toObjectId(input.userId),
        provider: provider.id,
        storageKey: stored.value.key,
        url,
        name: THUMBNAIL_NAME,
        mimeType: storedMimeType,
        sizeBytes: stored.value.sizeBytes,
        width: stored.value.width,
        height: stored.value.height,
      },
    },
    { upsert: true, new: true },
  );

  return {
    kind: "saved",
    thumbnail: {
      url,
      width: stored.value.width,
      height: stored.value.height,
      name: THUMBNAIL_NAME,
    },
  };
}

function readImageSrc(node: StoredImageNode): string | null {
  const src = node.props?.image?.src;
  return typeof src === "string" ? src : null;
}

async function findNodesLayerRows(
  projectIds: readonly Types.ObjectId[],
): Promise<readonly LayerRow[]> {
  if (projectIds.length === 0) return [];
  const nodes = await Node.find({
    projectId: { $in: projectIds },
    kind: IMAGE_LAYER_KIND,
  })
    .select({ projectId: 1, kind: 1, "props.image.src": 1 })
    .lean<StoredImageNode[]>();
  return nodes.map((node) => ({
    projectId: node.projectId.toString(),
    kind: node.kind,
    src: readImageSrc(node),
  }));
}

async function findLegacyLayerRows(
  projectIds: readonly Types.ObjectId[],
): Promise<readonly LayerRow[]> {
  if (projectIds.length === 0) return [];
  const projects = await Project.find({ _id: { $in: projectIds } })
    .select("data")
    .lean<{ _id: Types.ObjectId; data?: string }[]>();
  return projects.flatMap((project) => {
    const loaded = loadProjectJson(resolveStoredData(project));
    if (loaded.kind === "invalid") {
      console.error(
        `Project ${project._id.toString()} couldn't be read for asset usage: ${loaded.reason}`,
      );
      return [];
    }
    return documentToRows(loaded.doc).nodes.map((node) => ({
      projectId: project._id.toString(),
      kind: node.kind,
      src: node.props.image.src,
    }));
  });
}

async function findOrganizationLayers(
  organizationId: string,
): Promise<OrganizationLayers> {
  const projects = await Project.find({
    organization: toObjectId(organizationId),
  })
    .select("name storage")
    .lean<UsageProject[]>();
  const nodesProjectIds = projects
    .filter((project) => project.storage === "nodes")
    .map((project) => project._id);
  const legacyProjectIds = projects
    .filter((project) => project.storage !== "nodes")
    .map((project) => project._id);
  const [nodesRows, legacyRows] = await Promise.all([
    findNodesLayerRows(nodesProjectIds),
    findLegacyLayerRows(legacyProjectIds),
  ]);
  return {
    rows: [...nodesRows, ...legacyRows],
    projectNames: Object.fromEntries(
      projects.map((project) => [project._id.toString(), project.name]),
    ),
  };
}

function buildScopeMatch(scope: AssetFacetScope): FilterQuery<AssetDocument> {
  return {
    organizationId: toObjectId(scope.organizationId),
    purpose: "upload",
    ...(scope.projectId === null
      ? {}
      : { projectId: toObjectId(scope.projectId) }),
  };
}

async function findScopeReferences(
  scope: AssetFacetScope,
): Promise<readonly AssetReferenceCount[]> {
  const [assets, layers] = await Promise.all([
    Asset.find(buildScopeMatch(scope))
      .select("url")
      .lean<Pick<AssetDocument, "_id" | "url">[]>(),
    findOrganizationLayers(scope.organizationId),
  ]);
  return countAssetReferences(
    assets.map((asset) => ({ assetId: asset._id.toString(), url: asset.url })),
    layers.rows,
  );
}

function buildListMatch(
  filter: AssetListFilter,
  usedIds: ReadonlySet<string> | null,
): FilterQuery<AssetDocument> {
  const usedObjectIds =
    usedIds === null ? [] : [...usedIds].map((id) => toObjectId(id));
  return {
    ...buildScopeMatch(filter),
    ...(filter.types.length === 0
      ? {}
      : { mimeType: { $in: filter.types.map(toAssetMimeType) } }),
    ...(filter.uploadedBy === null
      ? {}
      : { uploadedBy: toObjectId(filter.uploadedBy) }),
    ...(filter.usage === "used" ? { _id: { $in: usedObjectIds } } : {}),
    ...(filter.usage === "unused" ? { _id: { $nin: usedObjectIds } } : {}),
  };
}

export async function listAssets(
  filter: AssetListFilter,
): Promise<AssetListPage> {
  const usedIds =
    filter.usage === "all"
      ? null
      : selectUsedAssetIds(await findScopeReferences(filter));
  const match = buildListMatch(filter, usedIds);
  const [total, totals, assets] = await Promise.all([
    Asset.countDocuments(match),
    Asset.aggregate<{ totalBytes: number }>([
      { $match: match },
      { $group: { _id: null, totalBytes: { $sum: "$sizeBytes" } } },
    ]),
    Asset.find(match)
      .sort(SORT_ORDERS[filter.sort])
      .skip(filter.offset)
      .limit(filter.limit)
      .lean<AssetDocument[]>(),
  ]);
  const nextOffset = filter.offset + assets.length;
  return {
    items: await toAssetSummaries(assets),
    total,
    totalBytes: totals.length === 0 ? 0 : totals[0].totalBytes,
    nextOffset: assets.length > 0 && nextOffset < total ? nextOffset : null,
  };
}

function countBy(field: string, match: FilterQuery<AssetDocument>) {
  return Asset.aggregate<CountGroup>([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
}

function mergeTypeCounts(groups: readonly CountGroup[]): AssetFacets["types"] {
  return ASSET_FACET_FILE_TYPES.map((fileType) => ({
    fileType,
    count: groups
      .filter((group) => toAssetFileType(String(group._id)) === fileType)
      .reduce((total, group) => total + group.count, 0),
  })).filter((entry) => entry.count > 0);
}

export async function listAssetFacets(
  scope: AssetFacetScope,
): Promise<AssetFacets> {
  const match = buildScopeMatch(scope);
  const [byProject, byUploader, byMimeType, total, references] =
    await Promise.all([
      countBy("projectId", match),
      countBy("uploadedBy", match),
      countBy("mimeType", match),
      Asset.countDocuments(match),
      findScopeReferences(scope),
    ]);
  const [projectNames, uploaders] = await Promise.all([
    findProjectNames(byProject.map((group) => String(group._id))),
    findUploaders(byUploader.map((group) => String(group._id))),
  ]);
  const used = selectUsedAssetIds(references).size;
  return {
    projects: byProject.map((group) => ({
      _id: String(group._id),
      name: readName(projectNames, String(group._id)),
      count: group.count,
    })),
    uploaders: byUploader.flatMap((group) => {
      const userId = String(group._id);
      return Object.hasOwn(uploaders, userId)
        ? [{ ...uploaders[userId], count: group.count }]
        : [];
    }),
    types: mergeTypeCounts(byMimeType),
    usage: { used, unused: total - used },
  };
}

export async function findAssetOwners(
  assetIds: readonly string[],
): Promise<readonly AssetOwner[]> {
  const assets = await Asset.find({
    _id: { $in: assetIds.map(toObjectId) },
    purpose: "upload",
  })
    .select("organizationId")
    .lean<Pick<AssetDocument, "_id" | "organizationId">[]>();
  return assets.map((asset) => ({
    assetId: asset._id.toString(),
    organizationId: asset.organizationId.toString(),
  }));
}

export async function findAssetById(assetId: string): Promise<{
  readonly organizationId: string;
  readonly asset: AssetSummary;
} | null> {
  const asset = await Asset.findOne({
    _id: toObjectId(assetId),
    purpose: "upload",
  }).lean<AssetDocument>();
  if (asset === null) return null;
  const [summary] = await toAssetSummaries([asset]);
  return { organizationId: asset.organizationId.toString(), asset: summary };
}

export async function findAssetUsage(
  assetIds: readonly string[],
): Promise<readonly AssetUsage[]> {
  const assets = await Asset.find({
    _id: { $in: assetIds.map(toObjectId) },
    purpose: "upload",
  })
    .select("url organizationId")
    .lean<Pick<AssetDocument, "_id" | "url" | "organizationId">[]>();
  const organizationIds = uniqueIds(
    assets.map((asset) => asset.organizationId.toString()),
  );
  const perOrganization = await Promise.all(
    organizationIds.map(async (organizationId) => {
      const layers = await findOrganizationLayers(organizationId);
      const references = countAssetReferences(
        assets
          .filter((asset) => asset.organizationId.toString() === organizationId)
          .map((asset) => ({ assetId: asset._id.toString(), url: asset.url })),
        layers.rows,
      );
      return { references, projectNames: layers.projectNames };
    }),
  );
  const foundIds = new Set(assets.map((asset) => asset._id.toString()));
  return summarizeAssetUsage(
    assetIds.filter((assetId) => foundIds.has(assetId)),
    perOrganization.flatMap((entry) => entry.references),
    Object.fromEntries(
      perOrganization.flatMap((entry) => Object.entries(entry.projectNames)),
    ),
  );
}

async function removeUnsharedKeys(
  removed: readonly StorageObjectRef[],
): Promise<void> {
  if (removed.length === 0) return;
  const stillUsed = await Asset.find({
    $or: removed.map((ref) => ({
      provider: ref.provider,
      storageKey: ref.storageKey,
    })),
  })
    .select("provider storageKey")
    .lean<StorageObjectRef[]>();
  await Promise.all(
    selectKeysToRemove(removed, stillUsed).map(async (group) => {
      const result = await getStorageProvider(group.provider).remove(
        group.keys,
      );
      if (result.kind === "failed") {
        console.error(
          `Orphaned storage keys in ${group.provider} (${group.keys.join(", ")}):`,
          result.detail,
        );
      }
    }),
  );
}

export async function deleteAssets(
  assetIds: readonly string[],
): Promise<readonly string[]> {
  const assets = await Asset.find({
    _id: { $in: assetIds.map(toObjectId) },
    purpose: "upload",
  })
    .select("provider storageKey")
    .lean<(StorageObjectRef & { _id: Types.ObjectId })[]>();
  if (assets.length === 0) return [];
  await Asset.deleteMany({ _id: { $in: assets.map((asset) => asset._id) } });
  await removeUnsharedKeys(assets);
  return assets.map((asset) => asset._id.toString());
}

export async function deleteProjectAssets(projectId: string): Promise<void> {
  const assets = await Asset.find({ projectId: toObjectId(projectId) })
    .select("provider storageKey")
    .lean<StorageObjectRef[]>();
  if (assets.length === 0) return;
  await Asset.deleteMany({ projectId: toObjectId(projectId) });
  await removeUnsharedKeys(assets);
}

export async function copyProjectAssets(input: {
  readonly sourceProjectId: string;
  readonly targetProjectId: string;
  readonly organizationId: string;
  readonly session: ClientSession;
}): Promise<void> {
  const assets = await Asset.find({
    projectId: toObjectId(input.sourceProjectId),
  })
    .session(input.session)
    .lean<AssetDocument[]>();
  if (assets.length === 0) return;
  await Asset.insertMany(
    assets.map((asset) => ({
      organizationId: toObjectId(input.organizationId),
      projectId: toObjectId(input.targetProjectId),
      uploadedBy: asset.uploadedBy,
      purpose: asset.purpose,
      provider: asset.provider,
      storageKey: asset.storageKey,
      url: asset.url,
      name: asset.name,
      mimeType: asset.mimeType,
      sizeBytes: asset.sizeBytes,
      width: asset.width,
      height: asset.height,
    })),
    { session: input.session },
  );
}

export async function searchOrganizationAssets(
  organizationId: string,
  query: string | null,
  limit: number,
): Promise<readonly AgentAsset[]> {
  const assets = await Asset.find({
    ...buildScopeMatch({ organizationId, projectId: null }),
    ...(query === null
      ? {}
      : { name: { $regex: escapeRegExp(query), $options: "i" } }),
  })
    .select("name width height")
    .sort(SORT_ORDERS.newest)
    .limit(limit)
    .lean<Pick<AssetDocument, "_id" | "name" | "width" | "height">[]>();
  return assets.map((asset) => ({
    assetId: asset._id.toString(),
    name: asset.name,
    width: asset.width,
    height: asset.height,
  }));
}

export async function findOrganizationAssetImages(
  organizationId: string,
  assetIds: readonly string[],
): Promise<Readonly<Record<string, ImageRef>>> {
  const validIds = assetIds.filter((id) => isValidObjectId(id));
  if (validIds.length === 0) return {};
  const assets = await Asset.find({
    ...buildScopeMatch({ organizationId, projectId: null }),
    _id: { $in: validIds.map(toObjectId) },
  })
    .select("name url width height")
    .lean<Pick<AssetDocument, "_id" | "name" | "url" | "width" | "height">[]>();
  return Object.fromEntries(
    assets.map((asset) => [
      asset._id.toString(),
      {
        src: asset.url,
        width: asset.width,
        height: asset.height,
        name: asset.name,
      },
    ]),
  );
}
