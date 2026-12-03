import type { ImageRef } from "@/editor/agent";
import {
  getActiveStorageProvider,
  getStorageProvider,
} from "@/storage/registry";
import type {
  StorageFailureReason,
  StorageProvider,
  StoredObject,
} from "@/storage/types";
import {
  ASSET_FACET_FILE_TYPES,
  ASSET_THUMBNAIL_TRANSFORM,
  buildAssetKey,
  buildThumbnailKey,
  selectKeysToRemove,
  uniqueStorageObjects,
  toAssetFileType,
  readAssetMimeType,
  toAssetMimeType,
  withCacheBust,
  type AssetFacets,
  type AssetListPage,
  type AssetMimeType,
  type ProjectThumbnail,
  type AssetSort,
  type AssetSummary,
  type AssetUploader,
  type AssetUsage,
  type AssetUsageFilter,
  type KnownAssetFileType,
  type StorageObjectRef,
} from "@/domain/assets";
import {
  countAssetReferences,
  selectUsedAssetIds,
  summarizeAssetUsage,
  type AssetReferenceCount,
  type LayerRow,
} from "@/domain/asset-usage";
import { isEntityId, newEntityId } from "@/domain/ids";
import type { AssetProject } from "./assetAccess";
import { getDatabase } from "./ports/database";
import type {
  AssetCountRecord,
  AssetIdFilter,
  AssetRecord,
  NewAssetRecord,
} from "./ports/records";
import type { Repositories } from "./ports/repositories";
import { toOwnPhotoUrl } from "./userAccount";

const THUMBNAIL_NAME = "preview";
const MISSING_PROJECT_NAME = "Deleted project";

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

interface OrganizationLayers {
  readonly rows: readonly LayerRow[];
  readonly projectNames: Readonly<Record<string, string>>;
}

function uniqueIds(ids: readonly string[]): readonly string[] {
  return [...new Set(ids)];
}

async function findProjectNames(
  projectIds: readonly string[],
): Promise<Readonly<Record<string, string>>> {
  const db = await getDatabase();
  const names = await db.projects.findNames(uniqueIds(projectIds));
  return Object.fromEntries(names);
}

async function findUploaders(
  userIds: readonly string[],
): Promise<Readonly<Record<string, AssetUploader>>> {
  const db = await getDatabase();
  const users = await db.users.findPublicNames(uniqueIds(userIds));
  return Object.fromEntries(
    [...users].map(([userId, user]) => [
      userId,
      {
        _id: userId,
        fullName: user.fullName,
        photoUrl: toOwnPhotoUrl(user.photoUrl),
      },
    ]),
  );
}

function readOwn<Value>(
  record: Readonly<Record<string, Value>>,
  key: string,
): Value | null {
  if (!Object.hasOwn(record, key)) return null;
  const value = record[key];
  return value === undefined ? null : value;
}

function readName(
  names: Readonly<Record<string, string>>,
  projectId: string,
): string {
  const name = readOwn(names, projectId);
  return name === null ? MISSING_PROJECT_NAME : name;
}

export function toAssetSummary(
  asset: AssetRecord,
  projectName: string,
  uploader: AssetUploader | null,
): AssetSummary {
  return {
    _id: asset.id,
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
    project: { _id: asset.projectId, name: projectName },
    uploadedBy: uploader,
    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
  };
}

async function toAssetSummaries(
  assets: readonly AssetRecord[],
): Promise<readonly AssetSummary[]> {
  const [projectNames, uploaders] = await Promise.all([
    findProjectNames(assets.map((asset) => asset.projectId)),
    findUploaders(assets.map((asset) => asset.uploadedById)),
  ]);
  return assets.map((asset) =>
    toAssetSummary(
      asset,
      readName(projectNames, asset.projectId),
      readOwn(uploaders, asset.uploadedById),
    ),
  );
}

async function toAssetSummaryOf(asset: AssetRecord): Promise<AssetSummary> {
  const [projectNames, uploaders] = await Promise.all([
    findProjectNames([asset.projectId]),
    findUploaders([asset.uploadedById]),
  ]);
  return toAssetSummary(
    asset,
    readName(projectNames, asset.projectId),
    readOwn(uploaders, asset.uploadedById),
  );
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

async function insertUploadedAsset(
  provider: StorageProvider,
  assetId: string,
  input: {
    readonly project: AssetProject;
    readonly userId: string;
    readonly file: IncomingAssetFile;
  },
  stored: StoredObject,
  mimeType: AssetMimeType,
): Promise<AssetRecord> {
  const db = await getDatabase();
  return db.assets
    .insert(assetId, {
      organizationId: input.project.organizationId,
      projectId: input.project.projectId,
      uploadedById: input.userId,
      purpose: "upload",
      provider: provider.id,
      storageKey: stored.key,
      url: withCacheBust(stored.url, Date.now()),
      name: input.file.name,
      mimeType,
      sizeBytes: stored.sizeBytes,
      width: stored.width,
      height: stored.height,
    })
    .catch(async (error: unknown) => {
      await removeOrLog(provider, stored.key);
      throw error;
    });
}

export async function uploadProjectAsset(input: {
  readonly project: AssetProject;
  readonly userId: string;
  readonly file: IncomingAssetFile;
}): Promise<AssetUploadOutcome> {
  const provider = getActiveStorageProvider();
  const assetId = newEntityId();
  const key = buildAssetKey(input.project.projectId, assetId);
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

  const created = await insertUploadedAsset(
    provider,
    assetId,
    input,
    stored.value,
    storedMimeType,
  );
  return { kind: "uploaded", asset: await toAssetSummaryOf(created) };
}

async function upsertThumbnailRow(
  provider: StorageProvider,
  input: { readonly project: AssetProject; readonly userId: string },
  stored: StoredObject,
  mimeType: AssetMimeType,
  url: string,
): Promise<void> {
  const db = await getDatabase();
  await db.assets.upsertThumbnail({
    organizationId: input.project.organizationId,
    projectId: input.project.projectId,
    uploadedById: input.userId,
    provider: provider.id,
    storageKey: stored.key,
    url,
    name: THUMBNAIL_NAME,
    mimeType,
    sizeBytes: stored.sizeBytes,
    width: stored.width,
    height: stored.height,
  });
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
  await upsertThumbnailRow(provider, input, stored.value, storedMimeType, url);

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

async function findOrganizationLayers(
  organizationId: string,
): Promise<OrganizationLayers> {
  const db = await getDatabase();
  const projectNames =
    await db.projects.listNamesByOrganization(organizationId);
  const rows = await db.documents.listImageLayers([...projectNames.keys()]);
  return { rows, projectNames: Object.fromEntries(projectNames) };
}

async function findScopeReferences(
  scope: AssetFacetScope,
): Promise<readonly AssetReferenceCount[]> {
  const db = await getDatabase();
  const [assets, layers] = await Promise.all([
    db.assets.listInScope(scope),
    findOrganizationLayers(scope.organizationId),
  ]);
  return countAssetReferences(
    assets.map((asset) => ({ assetId: asset.id, url: asset.url })),
    layers.rows,
  );
}

function toIdFilter(
  usage: AssetUsageFilter,
  usedIds: ReadonlySet<string> | null,
): AssetIdFilter {
  const ids = usedIds === null ? [] : [...usedIds];
  if (usage === "used") return { kind: "in", ids };
  if (usage === "unused") return { kind: "not-in", ids };
  return { kind: "all" };
}

export async function listAssets(
  filter: AssetListFilter,
): Promise<AssetListPage> {
  const usedIds =
    filter.usage === "all"
      ? null
      : selectUsedAssetIds(await findScopeReferences(filter));
  const db = await getDatabase();
  const page = await db.assets.listPage({
    organizationId: filter.organizationId,
    projectId: filter.projectId,
    mimeTypes: filter.types.map(toAssetMimeType),
    uploadedById: filter.uploadedBy,
    ids: toIdFilter(filter.usage, usedIds),
    sort: filter.sort,
    offset: filter.offset,
    limit: filter.limit,
  });
  const nextOffset = filter.offset + page.items.length;
  return {
    items: await toAssetSummaries(page.items),
    total: page.total,
    totalBytes: page.totalBytes,
    nextOffset:
      page.items.length > 0 && nextOffset < page.total ? nextOffset : null,
  };
}

function mergeTypeCounts(
  groups: readonly AssetCountRecord[],
): AssetFacets["types"] {
  return ASSET_FACET_FILE_TYPES.map((fileType) => ({
    fileType,
    count: groups
      .filter((group) => toAssetFileType(group.key) === fileType)
      .reduce((total, group) => total + group.count, 0),
  })).filter((entry) => entry.count > 0);
}

export async function listAssetFacets(
  scope: AssetFacetScope,
): Promise<AssetFacets> {
  const db = await getDatabase();
  const [counts, references] = await Promise.all([
    db.assets.facets(scope),
    findScopeReferences(scope),
  ]);
  const [projectNames, uploaders] = await Promise.all([
    findProjectNames(counts.byProject.map((group) => group.key)),
    findUploaders(counts.byUploader.map((group) => group.key)),
  ]);
  const used = selectUsedAssetIds(references).size;
  return {
    projects: counts.byProject.map((group) => ({
      _id: group.key,
      name: readName(projectNames, group.key),
      count: group.count,
    })),
    uploaders: counts.byUploader.flatMap((group) => {
      const uploader = readOwn(uploaders, group.key);
      return uploader === null ? [] : [{ ...uploader, count: group.count }];
    }),
    types: mergeTypeCounts(counts.byMimeType),
    usage: { used, unused: counts.total - used },
  };
}

export async function findAssetOwners(
  assetIds: readonly string[],
): Promise<readonly AssetOwner[]> {
  const db = await getDatabase();
  const assets = await db.assets.findUploads(assetIds);
  return assets.map((asset) => ({
    assetId: asset.id,
    organizationId: asset.organizationId,
  }));
}

export async function findAssetById(assetId: string): Promise<{
  readonly organizationId: string;
  readonly asset: AssetSummary;
} | null> {
  const db = await getDatabase();
  const [asset] = await db.assets.findUploads([assetId]);
  if (asset === undefined) return null;
  return {
    organizationId: asset.organizationId,
    asset: await toAssetSummaryOf(asset),
  };
}

export async function findAssetUsage(
  assetIds: readonly string[],
): Promise<readonly AssetUsage[]> {
  const db = await getDatabase();
  const assets = await db.assets.findUploads(assetIds);
  const organizationIds = uniqueIds(
    assets.map((asset) => asset.organizationId),
  );
  const perOrganization = await Promise.all(
    organizationIds.map(async (organizationId) => {
      const layers = await findOrganizationLayers(organizationId);
      const references = countAssetReferences(
        assets
          .filter((asset) => asset.organizationId === organizationId)
          .map((asset) => ({ assetId: asset.id, url: asset.url })),
        layers.rows,
      );
      return { references, projectNames: layers.projectNames };
    }),
  );
  const foundIds = new Set(assets.map((asset) => asset.id));
  return summarizeAssetUsage(
    assetIds.filter((assetId) => foundIds.has(assetId)),
    perOrganization.flatMap((entry) => entry.references),
    Object.fromEntries(
      perOrganization.flatMap((entry) => Object.entries(entry.projectNames)),
    ),
  );
}

function toStorageObject(asset: AssetRecord): StorageObjectRef {
  return { provider: asset.provider, storageKey: asset.storageKey };
}

async function removeUnsharedKeys(
  removed: readonly StorageObjectRef[],
): Promise<void> {
  if (removed.length === 0) return;
  const db = await getDatabase();
  const stillUsed = await db.assets.findStorageObjectsInUse(removed);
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
  const db = await getDatabase();
  const assets = await db.assets.findUploads(assetIds);
  if (assets.length === 0) return [];
  const deletedIds = assets.map((asset) => asset.id);
  await db.assets.deleteMany(deletedIds);
  await removeUnsharedKeys(assets.map(toStorageObject));
  return deletedIds;
}

export async function deleteProjectAssets(projectId: string): Promise<void> {
  const db = await getDatabase();
  const assets = await db.assets.listByProject(projectId);
  if (assets.length === 0) return;
  await db.assets.deleteByProject(projectId);
  await removeUnsharedKeys(assets.map(toStorageObject));
}

function toCopy(
  asset: AssetRecord,
  target: {
    readonly organizationId: string;
    readonly projectId: string;
    readonly uploadedById: string;
  },
): NewAssetRecord {
  return {
    organizationId: target.organizationId,
    projectId: target.projectId,
    uploadedById: target.uploadedById,
    purpose: asset.purpose,
    provider: asset.provider,
    storageKey: asset.storageKey,
    url: asset.url,
    name: asset.name,
    mimeType: asset.mimeType,
    sizeBytes: asset.sizeBytes,
    width: asset.width,
    height: asset.height,
  };
}

export async function copyProjectAssets(
  tx: Repositories,
  input: {
    readonly sourceProjectId: string;
    readonly targetProjectId: string;
    readonly organizationId: string;
  },
): Promise<void> {
  const assets = await tx.assets.listByProject(input.sourceProjectId);
  if (assets.length === 0) return;
  await tx.assets.insertMany(
    assets.map((asset) =>
      toCopy(asset, {
        organizationId: input.organizationId,
        projectId: input.targetProjectId,
        uploadedById: asset.uploadedById,
      }),
    ),
  );
}

export async function copyRemixAssets(
  tx: Repositories,
  input: {
    readonly sourceProjectId: string;
    readonly sourceOrganizationId: string;
    readonly imageUrls: readonly string[];
    readonly targetProjectId: string;
    readonly organizationId: string;
    readonly userId: string;
  },
): Promise<void> {
  const assets = await tx.assets.findRemixSources({
    projectId: input.sourceProjectId,
    organizationId: input.sourceOrganizationId,
    urls: input.imageUrls,
  });
  const unique = uniqueStorageObjects(assets);
  if (unique.length === 0) return;
  await tx.assets.insertMany(
    unique.map((asset) =>
      toCopy(asset, {
        organizationId: input.organizationId,
        projectId: input.targetProjectId,
        uploadedById: input.userId,
      }),
    ),
  );
}

export async function searchOrganizationAssets(
  organizationId: string,
  query: string | null,
  limit: number,
): Promise<readonly AgentAsset[]> {
  const db = await getDatabase();
  const assets = await db.assets.search({
    organizationId,
    nameContains: query,
    limit,
  });
  return assets.map((asset) => ({
    assetId: asset.id,
    name: asset.name,
    width: asset.width,
    height: asset.height,
  }));
}

export async function findOrganizationAssetImages(
  organizationId: string,
  assetIds: readonly string[],
): Promise<Readonly<Record<string, ImageRef>>> {
  const validIds = assetIds.filter((id) => isEntityId(id));
  if (validIds.length === 0) return {};
  const db = await getDatabase();
  const assets = await db.assets.findUploads(validIds);
  return Object.fromEntries(
    assets
      .filter((asset) => asset.organizationId === organizationId)
      .map((asset) => [
        asset.id,
        {
          src: asset.url,
          width: asset.width,
          height: asset.height,
          name: asset.name,
        },
      ]),
  );
}
