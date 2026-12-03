import { canManageProjects, normalizeRole } from "./organization-permissions";
export const STORAGE_PROVIDER_IDS = ["cloudinary"] as const;
export type StorageProviderId = (typeof STORAGE_PROVIDER_IDS)[number];

export const ASSET_MAX_BYTES = 1024 * 1024;
export const ASSET_MAX_FILES_PER_BATCH = 20;
export const ASSET_PAGE_SIZE = 60;
export const ASSET_PAGE_MAX = 100;
export const ASSET_IDS_MAX = 60;

export const ASSET_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;
export type AssetMimeType = (typeof ASSET_MIME_TYPES)[number];

export const ASSET_FILE_TYPES = ["png", "jpeg", "webp", "gif"] as const;
export type KnownAssetFileType = (typeof ASSET_FILE_TYPES)[number];
export type AssetFileType = KnownAssetFileType | "other";
export const ASSET_FACET_FILE_TYPES: readonly AssetFileType[] = [
  ...ASSET_FILE_TYPES,
  "other",
];

export interface ProjectThumbnail {
  readonly url: string;
  readonly width: number;
  readonly height: number;
  readonly name: string;
}

export const ASSET_SORTS = ["newest", "oldest", "name", "largest"] as const;
export type AssetSort = (typeof ASSET_SORTS)[number];

export const ASSET_USAGE_FILTERS = ["all", "used", "unused"] as const;
export type AssetUsageFilter = (typeof ASSET_USAGE_FILTERS)[number];

export type AssetPurpose = "upload" | "thumbnail";

export interface ImageTransform {
  readonly width: number;
  readonly height: number;
  readonly fit: "cover" | "contain";
  readonly focus: "center" | "face";
}

export const ASSET_THUMBNAIL_TRANSFORM: ImageTransform = {
  width: 320,
  height: 320,
  fit: "contain",
  focus: "center",
};

export const AVATAR_TRANSFORM: ImageTransform = {
  width: 512,
  height: 512,
  fit: "cover",
  focus: "face",
};

export interface AssetSummary {
  readonly _id: string;
  readonly name: string;
  readonly url: string;
  readonly thumbnailUrl: string;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly mimeType: string;
  readonly fileType: AssetFileType;
  readonly project: { readonly _id: string; readonly name: string };
  readonly uploadedBy: AssetUploader | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AssetUploader {
  readonly _id: string;
  readonly fullName: string;
  readonly photoUrl: string | null;
}

export interface AssetListPage {
  readonly items: readonly AssetSummary[];
  readonly total: number;
  readonly totalBytes: number;
  readonly nextOffset: number | null;
}

export interface AssetFacets {
  readonly projects: readonly {
    readonly _id: string;
    readonly name: string;
    readonly count: number;
  }[];
  readonly uploaders: readonly (AssetUploader & { readonly count: number })[];
  readonly types: readonly {
    readonly fileType: AssetFileType;
    readonly count: number;
  }[];
  readonly usage: { readonly used: number; readonly unused: number };
}

export interface AssetProjectUsage {
  readonly _id: string;
  readonly name: string;
  readonly layerCount: number;
}

export interface AssetUsage {
  readonly assetId: string;
  readonly layerCount: number;
  readonly projects: readonly AssetProjectUsage[];
}

export type AssetDeletionResult =
  | { readonly assetId: string; readonly kind: "deleted" }
  | { readonly assetId: string; readonly kind: "not-found" }
  | { readonly assetId: string; readonly kind: "forbidden" };

export const ASSET_UPLOAD_ERROR_REASONS = [
  "missing-file",
  "missing-project",
  "unreadable-form",
  "unsupported-type",
  "empty",
  "too-large",
  "forbidden",
  "project-not-found",
  "provider-failed",
  "timeout",
  "server-error",
  "network",
] as const;
export type AssetUploadErrorReason =
  (typeof ASSET_UPLOAD_ERROR_REASONS)[number];

export type AssetAccess =
  | { readonly kind: "member"; readonly canWrite: boolean }
  | { readonly kind: "not-member" }
  | { readonly kind: "not-found" };

export type AssetUploadValidation =
  | { readonly kind: "valid"; readonly mimeType: AssetMimeType }
  | {
      readonly kind: "invalid";
      readonly reason: "unsupported-type" | "empty" | "too-large";
    };

export type AssetScope =
  | { readonly kind: "project"; readonly projectId: string }
  | {
      readonly kind: "organization";
      readonly organizationId: string;
      readonly projectId: string | null;
    };

export interface AssetListQuery {
  readonly scope: AssetScope;
  readonly types: readonly KnownAssetFileType[];
  readonly uploadedBy: string | null;
  readonly usage: AssetUsageFilter;
  readonly sort: AssetSort;
  readonly offset: number;
  readonly limit: number;
}

export type AssetQueryProblem =
  | "invalid-id"
  | "missing-scope"
  | "invalid-type"
  | "invalid-usage"
  | "invalid-sort"
  | "invalid-offset"
  | "limit-out-of-range";

export type ParsedAssetQuery<Value> =
  | { readonly kind: "valid"; readonly value: Value }
  | { readonly kind: "invalid"; readonly problem: AssetQueryProblem };

export type RawQueryValue = string | readonly string[] | undefined;
export type RawQuery = Readonly<Record<string, RawQueryValue>>;

export interface StorageObjectRef {
  readonly provider: StorageProviderId;
  readonly storageKey: string;
}

export interface ProviderKeys {
  readonly provider: StorageProviderId;
  readonly keys: readonly string[];
}

export interface LegacyPhotoDraft {
  readonly _id: string;
  readonly projectId: string;
  readonly uploadedBy: string;
  readonly purpose: AssetPurpose;
  readonly provider: StorageProviderId;
  readonly storageKey: string;
  readonly url: string;
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
  readonly createdAt: Date;
}

export type ParsedLegacyPhoto =
  | { readonly kind: "draft"; readonly draft: LegacyPhotoDraft }
  | { readonly kind: "unreadable"; readonly reason: string };

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;
const ASSET_KEY_ROOT = "app/pixelkit";
const MIME_BY_FILE_TYPE: Readonly<Record<KnownAssetFileType, AssetMimeType>> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

export function canWriteAssets(role: string): boolean {
  return canManageProjects(normalizeRole(role));
}

export function isObjectIdString(value: unknown): value is string {
  return typeof value === "string" && OBJECT_ID_PATTERN.test(value);
}

export function readAssetMimeType(value: string | null): AssetMimeType | null {
  const match = ASSET_MIME_TYPES.find((mimeType) => mimeType === value);
  return match === undefined ? null : match;
}

export function validateAssetUpload(file: {
  readonly mimeType: string | null;
  readonly sizeBytes: number;
}): AssetUploadValidation {
  const mimeType = readAssetMimeType(file.mimeType);
  if (mimeType === null) return { kind: "invalid", reason: "unsupported-type" };
  if (file.sizeBytes <= 0) return { kind: "invalid", reason: "empty" };
  if (file.sizeBytes > ASSET_MAX_BYTES) {
    return { kind: "invalid", reason: "too-large" };
  }
  return { kind: "valid", mimeType };
}

export function toAssetFileType(mimeType: string): AssetFileType {
  const match = ASSET_FILE_TYPES.find(
    (fileType) => MIME_BY_FILE_TYPE[fileType] === mimeType,
  );
  return match === undefined ? "other" : match;
}

export function toAssetMimeType(fileType: KnownAssetFileType): AssetMimeType {
  return MIME_BY_FILE_TYPE[fileType];
}

export function buildAssetKey(projectId: string, assetId: string): string {
  return `${ASSET_KEY_ROOT}/projects/${projectId}/assets/${assetId}`;
}

export function buildThumbnailKey(projectId: string): string {
  return `${ASSET_KEY_ROOT}/projects/${projectId}/preview/preview`;
}

export function buildAvatarKey(userId: string): string {
  return `${ASSET_KEY_ROOT}/users/${userId}/photo/avatar`;
}

export const PROJECT_ASSET_KEY_PREFIX = `${ASSET_KEY_ROOT}/projects/`;

export function withCacheBust(url: string, timestamp: number): string {
  return `${url}${url.includes("?") ? "&" : "?"}v=${timestamp}`;
}

function readSingle(value: RawQueryValue): string | null {
  if (value === undefined) return null;
  if (typeof value === "string") return value;
  const [first] = value;
  return first === undefined ? null : first;
}

function readList(value: RawQueryValue): readonly string[] {
  if (value === undefined) return [];
  const values = typeof value === "string" ? [value] : value;
  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

function readOptionalId(value: RawQueryValue): ParsedAssetQuery<string | null> {
  const raw = readSingle(value);
  if (raw === null || raw === "") return { kind: "valid", value: null };
  return isObjectIdString(raw)
    ? { kind: "valid", value: raw }
    : { kind: "invalid", problem: "invalid-id" };
}

function readChoice<Choice extends string>(
  value: RawQueryValue,
  choices: readonly Choice[],
  fallback: Choice,
  problem: AssetQueryProblem,
): ParsedAssetQuery<Choice> {
  const raw = readSingle(value);
  if (raw === null || raw === "") return { kind: "valid", value: fallback };
  const match = choices.find((choice) => choice === raw);
  return match === undefined
    ? { kind: "invalid", problem }
    : { kind: "valid", value: match };
}

function readInteger(
  value: RawQueryValue,
  fallback: number,
  min: number,
  max: number,
  problem: AssetQueryProblem,
): ParsedAssetQuery<number> {
  const raw = readSingle(value);
  if (raw === null || raw === "") return { kind: "valid", value: fallback };
  if (!/^\d+$/.test(raw)) return { kind: "invalid", problem };
  const parsed = Number(raw);
  return parsed >= min && parsed <= max
    ? { kind: "valid", value: parsed }
    : { kind: "invalid", problem };
}

function readFileTypes(
  value: RawQueryValue,
): ParsedAssetQuery<readonly KnownAssetFileType[]> {
  const raw = readList(value);
  const types = ASSET_FILE_TYPES.filter((fileType) => raw.includes(fileType));
  const hasUnknown = raw.some(
    (entry) => !ASSET_FILE_TYPES.some((fileType) => fileType === entry),
  );
  return hasUnknown
    ? { kind: "invalid", problem: "invalid-type" }
    : { kind: "valid", value: types };
}

export function parseAssetScopeQuery(
  query: RawQuery,
): ParsedAssetQuery<AssetScope> {
  const organizationId = readOptionalId(query.organizationId);
  if (organizationId.kind === "invalid") return organizationId;
  const projectId = readOptionalId(query.projectId);
  if (projectId.kind === "invalid") return projectId;
  if (organizationId.value !== null) {
    return {
      kind: "valid",
      value: {
        kind: "organization",
        organizationId: organizationId.value,
        projectId: projectId.value,
      },
    };
  }
  if (projectId.value !== null) {
    return {
      kind: "valid",
      value: { kind: "project", projectId: projectId.value },
    };
  }
  return { kind: "invalid", problem: "missing-scope" };
}

function parseAssetPaging(
  query: RawQuery,
): ParsedAssetQuery<{ readonly offset: number; readonly limit: number }> {
  const offset = readInteger(
    query.offset,
    0,
    0,
    Number.MAX_SAFE_INTEGER,
    "invalid-offset",
  );
  if (offset.kind === "invalid") return offset;
  const limit = readInteger(
    query.limit,
    ASSET_PAGE_SIZE,
    1,
    ASSET_PAGE_MAX,
    "limit-out-of-range",
  );
  if (limit.kind === "invalid") return limit;
  return { kind: "valid", value: { offset: offset.value, limit: limit.value } };
}

export function parseAssetListQuery(
  query: RawQuery,
): ParsedAssetQuery<AssetListQuery> {
  const scope = parseAssetScopeQuery(query);
  if (scope.kind === "invalid") return scope;
  const types = readFileTypes(query.type);
  if (types.kind === "invalid") return types;
  const uploadedBy = readOptionalId(query.uploadedBy);
  if (uploadedBy.kind === "invalid") return uploadedBy;
  const usage = readChoice(
    query.usage,
    ASSET_USAGE_FILTERS,
    "all",
    "invalid-usage",
  );
  if (usage.kind === "invalid") return usage;
  const sort = readChoice(query.sort, ASSET_SORTS, "newest", "invalid-sort");
  if (sort.kind === "invalid") return sort;
  const paging = parseAssetPaging(query);
  if (paging.kind === "invalid") return paging;
  return {
    kind: "valid",
    value: {
      scope: scope.value,
      types: types.value,
      uploadedBy: uploadedBy.value,
      usage: usage.value,
      sort: sort.value,
      offset: paging.value.offset,
      limit: paging.value.limit,
    },
  };
}

function isStringList(value: unknown): value is readonly string[] {
  return (
    Array.isArray(value) && value.every((entry) => typeof entry === "string")
  );
}

export function parseAssetIds(value: unknown): readonly string[] | null {
  if (typeof value !== "string" && !isStringList(value)) return null;
  const ids = [...new Set(readList(value))];
  const isValid =
    ids.length > 0 &&
    ids.length <= ASSET_IDS_MAX &&
    ids.every(isObjectIdString);
  return isValid ? ids : null;
}

export function decideAssetDeletion(
  access: AssetAccess,
): "delete" | "forbidden" | "not-found" {
  if (access.kind !== "member") return "not-found";
  return access.canWrite ? "delete" : "forbidden";
}

function isSameStorageObject(
  a: StorageObjectRef,
  b: StorageObjectRef,
): boolean {
  return a.provider === b.provider && a.storageKey === b.storageKey;
}

export function uniqueStorageObjects<T extends StorageObjectRef>(
  refs: readonly T[],
): readonly T[] {
  return refs.filter(
    (ref, index) =>
      refs.findIndex((other) => isSameStorageObject(other, ref)) === index,
  );
}

export function selectKeysToRemove(
  removed: readonly StorageObjectRef[],
  stillUsed: readonly StorageObjectRef[],
): readonly ProviderKeys[] {
  const isStillUsed = (ref: StorageObjectRef) =>
    stillUsed.some(
      (used) =>
        used.provider === ref.provider && used.storageKey === ref.storageKey,
    );
  const removable = removed.filter((ref) => !isStillUsed(ref));
  return STORAGE_PROVIDER_IDS.map((provider) => ({
    provider,
    keys: [
      ...new Set(
        removable
          .filter((ref) => ref.provider === provider)
          .map((ref) => ref.storageKey),
      ),
    ],
  })).filter((group) => group.keys.length > 0);
}

function readObjectId(value: unknown): string | null {
  if (isObjectIdString(value)) return value;
  if (typeof value !== "object" || value === null) return null;
  const text = String(value);
  return isObjectIdString(text) ? text : null;
}

function readText(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

function readCount(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

function objectIdDate(objectId: string): Date {
  return new Date(Number.parseInt(objectId.slice(0, 8), 16) * 1000);
}

type LegacyRead<Value> =
  | { readonly kind: "ok"; readonly value: Value }
  | { readonly kind: "unreadable"; readonly reason: string };

type LegacyFields = Readonly<Record<string, unknown>>;

function readLegacyIdentity(photo: LegacyFields): LegacyRead<{
  readonly id: string;
  readonly projectId: string;
  readonly uploadedBy: string;
}> {
  const id = readObjectId(photo._id);
  if (id === null) return { kind: "unreadable", reason: "invalid-id" };
  const projectId = readObjectId(photo.projectId);
  if (projectId === null) {
    return { kind: "unreadable", reason: "invalid-project-id" };
  }
  const uploadedBy = readObjectId(photo.createdBy);
  if (uploadedBy === null) {
    return { kind: "unreadable", reason: "invalid-created-by" };
  }
  return { kind: "ok", value: { id, projectId, uploadedBy } };
}

function readLegacyFile(photo: LegacyFields): LegacyRead<{
  readonly storageKey: string;
  readonly url: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
}> {
  const storageKey = readText(photo.cloudinaryPublicId);
  if (storageKey === null) {
    return { kind: "unreadable", reason: "missing-cloudinary-public-id" };
  }
  const url = readText(photo.url);
  if (url === null) return { kind: "unreadable", reason: "missing-url" };
  const sizeBytes = readCount(photo.size);
  const width = readCount(photo.width);
  const height = readCount(photo.height);
  if (sizeBytes === null || width === null || height === null) {
    return { kind: "unreadable", reason: "missing-dimensions" };
  }
  return { kind: "ok", value: { storageKey, url, sizeBytes, width, height } };
}

function readLegacyLabels(photo: LegacyFields): LegacyRead<{
  readonly name: string;
  readonly mimeType: string;
}> {
  const name = readText(photo.name);
  const mimeType = readText(photo.mimeType);
  if (name === null || mimeType === null) {
    return { kind: "unreadable", reason: "missing-name-or-type" };
  }
  return { kind: "ok", value: { name, mimeType } };
}

export function parseLegacyPhoto(raw: unknown): ParsedLegacyPhoto {
  if (typeof raw !== "object" || raw === null) {
    return { kind: "unreadable", reason: "not-a-document" };
  }
  const photo: LegacyFields = { ...raw };
  const identity = readLegacyIdentity(photo);
  if (identity.kind === "unreadable") return identity;
  const file = readLegacyFile(photo);
  if (file.kind === "unreadable") return file;
  const labels = readLegacyLabels(photo);
  if (labels.kind === "unreadable") return labels;
  const { id, projectId, uploadedBy } = identity.value;
  return {
    kind: "draft",
    draft: {
      _id: id,
      projectId,
      uploadedBy,
      purpose: photo.type === "PREVIEW" ? "thumbnail" : "upload",
      provider: "cloudinary",
      ...file.value,
      ...labels.value,
      createdAt:
        photo.createdAt instanceof Date ? photo.createdAt : objectIdDate(id),
    },
  };
}
