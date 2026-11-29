import { isAxiosError } from "axios";
import {
  ASSET_PAGE_MAX,
  ASSET_UPLOAD_ERROR_REASONS,
  type AssetDeletionResult,
  type AssetFacets,
  type AssetFileType,
  type AssetListPage,
  type AssetProjectUsage,
  type AssetScope,
  type AssetSort,
  type AssetSummary,
  type AssetUploader,
  type AssetUploadErrorReason,
  type AssetUsage,
  type AssetUsageFilter,
  type KnownAssetFileType,
} from "@/utils/assets";
import { api } from "./axios";

export const ASSETS_QUERY_KEY = "assets";
export const ASSET_QUERY_KEY = "asset";
export const ASSET_FACETS_QUERY_KEY = "asset_facets";
export const ASSET_USAGE_QUERY_KEY = "asset_usage";
export const ASSETS_STALE_TIME_MS = 30 * 1000;

const UPLOAD_TIMEOUT_MS = 60_000;
const READ_TIMEOUT_MS = 30_000;
const PERCENT = 100;
const FILE_TYPES: readonly AssetFileType[] = [
  "png",
  "jpeg",
  "webp",
  "gif",
  "other",
];

export interface AssetListParams {
  readonly scope: AssetScope;
  readonly types: readonly KnownAssetFileType[];
  readonly uploadedBy: string | null;
  readonly usage: AssetUsageFilter;
  readonly sort: AssetSort;
  readonly offset: number;
  readonly limit: number;
}

export interface UploadAssetParams {
  readonly projectId: string;
  readonly file: File;
  readonly onProgress: ((percent: number) => void) | null;
}

export interface ProjectThumbnail {
  readonly url: string;
  readonly width: number;
  readonly height: number;
  readonly name: string;
}

export class AssetUploadError extends Error {
  readonly reason: AssetUploadErrorReason;

  constructor(reason: AssetUploadErrorReason) {
    super(`The asset upload failed (${reason})`);
    this.name = "AssetUploadError";
    this.reason = reason;
  }
}

type Fields = Readonly<Record<string, unknown>>;

function shapeError(what: string): Error {
  return new Error(`The ${what} response has an unexpected shape`);
}

function asFields(value: unknown, what: string): Fields {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw shapeError(what);
  }
  return { ...value };
}

function asString(value: unknown, what: string): string {
  if (typeof value !== "string") throw shapeError(what);
  return value;
}

function asNullableString(value: unknown, what: string): string | null {
  return value === null ? null : asString(value, what);
}

function asNumber(value: unknown, what: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw shapeError(what);
  }
  return value;
}

function asList(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) throw shapeError(what);
  return value;
}

function asFileType(value: unknown, what: string): AssetFileType {
  const match = FILE_TYPES.find((fileType) => fileType === value);
  if (match === undefined) throw shapeError(what);
  return match;
}

function toUploader(value: unknown, what: string): AssetUploader {
  const fields = asFields(value, what);
  return {
    _id: asString(fields._id, what),
    fullName: asString(fields.fullName, what),
    photoUrl: asNullableString(fields.photoUrl, what),
  };
}

export function toAssetSummary(value: unknown): AssetSummary {
  const what = "asset";
  const fields = asFields(value, what);
  const project = asFields(fields.project, what);
  return {
    _id: asString(fields._id, what),
    name: asString(fields.name, what),
    url: asString(fields.url, what),
    thumbnailUrl: asString(fields.thumbnailUrl, what),
    width: asNumber(fields.width, what),
    height: asNumber(fields.height, what),
    sizeBytes: asNumber(fields.sizeBytes, what),
    mimeType: asString(fields.mimeType, what),
    fileType: asFileType(fields.fileType, what),
    project: {
      _id: asString(project._id, what),
      name: asString(project.name, what),
    },
    uploadedBy:
      fields.uploadedBy === null ? null : toUploader(fields.uploadedBy, what),
    createdAt: asString(fields.createdAt, what),
    updatedAt: asString(fields.updatedAt, what),
  };
}

function toAssetListPage(value: unknown): AssetListPage {
  const what = "asset list";
  const fields = asFields(value, what);
  return {
    items: asList(fields.items, what).map(toAssetSummary),
    total: asNumber(fields.total, what),
    totalBytes: asNumber(fields.totalBytes, what),
    nextOffset:
      fields.nextOffset === null ? null : asNumber(fields.nextOffset, what),
  };
}

function toAssetFacets(value: unknown): AssetFacets {
  const what = "asset facets";
  const fields = asFields(value, what);
  const usage = asFields(fields.usage, what);
  return {
    projects: asList(fields.projects, what).map((entry) => {
      const project = asFields(entry, what);
      return {
        _id: asString(project._id, what),
        name: asString(project.name, what),
        count: asNumber(project.count, what),
      };
    }),
    uploaders: asList(fields.uploaders, what).map((entry) => ({
      ...toUploader(entry, what),
      count: asNumber(asFields(entry, what).count, what),
    })),
    types: asList(fields.types, what).map((entry) => {
      const type = asFields(entry, what);
      return {
        fileType: asFileType(type.fileType, what),
        count: asNumber(type.count, what),
      };
    }),
    usage: {
      used: asNumber(usage.used, what),
      unused: asNumber(usage.unused, what),
    },
  };
}

function toProjectUsage(value: unknown): AssetProjectUsage {
  const what = "asset usage";
  const fields = asFields(value, what);
  return {
    _id: asString(fields._id, what),
    name: asString(fields.name, what),
    layerCount: asNumber(fields.layerCount, what),
  };
}

function toAssetUsage(value: unknown): AssetUsage {
  const what = "asset usage";
  const fields = asFields(value, what);
  return {
    assetId: asString(fields.assetId, what),
    layerCount: asNumber(fields.layerCount, what),
    projects: asList(fields.projects, what).map(toProjectUsage),
  };
}

function toDeletionResult(value: unknown): AssetDeletionResult {
  const what = "asset deletion";
  const fields = asFields(value, what);
  const assetId = asString(fields.assetId, what);
  if (fields.kind === "deleted") return { assetId, kind: "deleted" };
  if (fields.kind === "forbidden") return { assetId, kind: "forbidden" };
  if (fields.kind === "not-found") return { assetId, kind: "not-found" };
  throw shapeError(what);
}

function toThumbnail(value: unknown): ProjectThumbnail {
  const what = "thumbnail";
  const data = asFields(asFields(value, what).data, what);
  return {
    url: asString(data.url, what),
    width: asNumber(data.width, what),
    height: asNumber(data.height, what),
    name: asString(data.name, what),
  };
}

function readUploadReason(data: unknown): AssetUploadErrorReason | null {
  if (typeof data !== "object" || data === null) return null;
  const fields: Fields = { ...data };
  const match = ASSET_UPLOAD_ERROR_REASONS.find(
    (reason) => reason === fields.reason,
  );
  return match === undefined ? null : match;
}

export function toAssetUploadError(error: unknown): AssetUploadError {
  if (error instanceof AssetUploadError) return error;
  if (!isAxiosError(error)) return new AssetUploadError("server-error");
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return new AssetUploadError("timeout");
  }
  if (error.response === undefined) return new AssetUploadError("network");
  const reason = readUploadReason(error.response.data);
  return new AssetUploadError(reason === null ? "server-error" : reason);
}

function toScopeParams(scope: AssetScope): Readonly<Record<string, string>> {
  if (scope.kind === "project") return { projectId: scope.projectId };
  return scope.projectId === null
    ? { organizationId: scope.organizationId }
    : { organizationId: scope.organizationId, projectId: scope.projectId };
}

function toListSearchParams(params: AssetListParams): URLSearchParams {
  return new URLSearchParams([
    ...Object.entries(toScopeParams(params.scope)),
    ...params.types.map((type): [string, string] => ["type", type]),
    ...(params.uploadedBy === null
      ? []
      : [["uploadedBy", params.uploadedBy] as [string, string]]),
    ["usage", params.usage],
    ["sort", params.sort],
    ["offset", String(params.offset)],
    ["limit", String(params.limit)],
  ]);
}

export async function uploadAsset(
  params: UploadAssetParams,
): Promise<AssetSummary> {
  const formData = new FormData();
  formData.append("image", params.file);
  formData.append("projectId", params.projectId);
  try {
    const response = await api.post<unknown>("/assets/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: (event) => {
        if (params.onProgress === null || event.total === undefined) return;
        params.onProgress(Math.round((event.loaded / event.total) * PERCENT));
      },
    });
    return toAssetSummary(asFields(response.data, "upload").asset);
  } catch (error) {
    throw toAssetUploadError(error);
  }
}

export async function listAssets(
  params: AssetListParams,
  signal: AbortSignal | null,
): Promise<AssetListPage> {
  const response = await api.get<unknown>(
    `/assets/list?${toListSearchParams(params).toString()}`,
    { timeout: READ_TIMEOUT_MS, ...(signal === null ? {} : { signal }) },
  );
  return toAssetListPage(response.data);
}

export async function getAsset(
  assetId: string,
  signal: AbortSignal | null,
): Promise<AssetSummary> {
  const response = await api.get<unknown>(
    `/assets/byId?${new URLSearchParams({ id: assetId }).toString()}`,
    { timeout: READ_TIMEOUT_MS, ...(signal === null ? {} : { signal }) },
  );
  return toAssetSummary(asFields(response.data, "asset").asset);
}

export async function listAssetFacets(
  scope: AssetScope,
  signal: AbortSignal | null,
): Promise<AssetFacets> {
  const response = await api.get<unknown>(
    `/assets/facets?${new URLSearchParams(toScopeParams(scope)).toString()}`,
    { timeout: READ_TIMEOUT_MS, ...(signal === null ? {} : { signal }) },
  );
  return toAssetFacets(response.data);
}

export async function getAssetUsage(
  assetIds: readonly string[],
  signal: AbortSignal | null,
): Promise<readonly AssetUsage[]> {
  const response = await api.get<unknown>(
    `/assets/usage?${new URLSearchParams({ ids: assetIds.join(",") }).toString()}`,
    { timeout: READ_TIMEOUT_MS, ...(signal === null ? {} : { signal }) },
  );
  return asList(
    asFields(response.data, "asset usage").usage,
    "asset usage",
  ).map(toAssetUsage);
}

export async function deleteAssets(
  assetIds: readonly string[],
): Promise<readonly AssetDeletionResult[]> {
  const response = await api.post<unknown>("/assets/deleteMany", {
    assetIds: [...assetIds],
  });
  return asList(
    asFields(response.data, "asset deletion").results,
    "asset deletion",
  ).map(toDeletionResult);
}

export async function uploadProjectThumbnail(params: {
  readonly projectId: string;
  readonly file: File;
}): Promise<ProjectThumbnail> {
  const formData = new FormData();
  formData.append("image", params.file);
  formData.append("projectId", params.projectId);
  const response = await api.post<unknown>("/projects/preview", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return toThumbnail(response.data);
}

async function listProjectAssetsFrom(
  projectId: string,
  offset: number,
  signal: AbortSignal | null,
): Promise<readonly AssetSummary[]> {
  const page = await listAssets(
    {
      scope: { kind: "project", projectId },
      types: [],
      uploadedBy: null,
      usage: "all",
      sort: "newest",
      offset,
      limit: ASSET_PAGE_MAX,
    },
    signal,
  );
  return page.nextOffset === null
    ? page.items
    : [
        ...page.items,
        ...(await listProjectAssetsFrom(projectId, page.nextOffset, signal)),
      ];
}

export function listAllProjectAssets(
  projectId: string,
  signal: AbortSignal | null,
): Promise<readonly AssetSummary[]> {
  return listProjectAssetsFrom(projectId, 0, signal);
}
