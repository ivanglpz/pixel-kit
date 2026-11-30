import { v2 as cloudinary, type TransformationOptions } from "cloudinary";
import { isSafeStorageKey } from "../keys";
import type { CloudinaryConfig } from "./cloudinary.config";
import type {
  ImageTransform,
  RemovedKeys,
  StorageFailure,
  StorageProvider,
  StorageResult,
  StoredBytes,
  StoredObject,
  UploadRequest,
} from "../types";

const STORAGE_TIMEOUT_MS = 30_000;
const DELETE_BATCH_SIZE = 100;
const LIST_PAGE_SIZE = 500;
const TIMEOUT_HTTP_CODE = 499;
const FIRST_SERVER_ERROR_CODE = 500;
const FALLBACK_MIME_TYPE = "application/octet-stream";

function configureCloudinary(config: CloudinaryConfig): void {
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
}

function rejectUnsafeKey(key: string): StorageFailure {
  return {
    kind: "failed",
    reason: "rejected",
    detail: `Storage key "${key}" is not allowed`,
  };
}

function readField(value: unknown, field: string): unknown {
  if (typeof value !== "object" || value === null) return null;
  const record: Readonly<Record<string, unknown>> = { ...value };
  return field in record ? record[field] : null;
}

function readErrorField(error: unknown, field: string): unknown {
  const topLevel = readField(error, field);
  return topLevel !== null
    ? topLevel
    : readField(readField(error, "error"), field);
}

function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  const message = readErrorField(error, "message");
  return typeof message === "string" ? message : "Unknown Cloudinary error";
}

function toFailure(error: unknown): StorageFailure {
  const detail = describeError(error);
  const httpCode = readErrorField(error, "http_code");
  const name = readErrorField(error, "name");
  if (
    httpCode === TIMEOUT_HTTP_CODE ||
    name === "TimeoutError" ||
    /timeout|timed out/i.test(detail)
  ) {
    return { kind: "failed", reason: "timeout", detail };
  }
  if (typeof httpCode === "number" && httpCode < FIRST_SERVER_ERROR_CODE) {
    return { kind: "failed", reason: "rejected", detail };
  }
  return { kind: "failed", reason: "unavailable", detail };
}

function toTransformation(
  transform: ImageTransform | null,
): TransformationOptions {
  const delivery = { fetch_format: "auto", quality: "auto" };
  if (transform === null) return [delivery];
  const crop = transform.fit === "cover" ? "fill" : "fit";
  return [
    {
      width: transform.width,
      height: transform.height,
      crop,
      ...(crop === "fill" ? { gravity: transform.focus } : {}),
    },
    delivery,
  ];
}

function toBatches(keys: readonly string[]): readonly (readonly string[])[] {
  return Array.from(
    { length: Math.ceil(keys.length / DELETE_BATCH_SIZE) },
    (_, index) =>
      keys.slice(index * DELETE_BATCH_SIZE, (index + 1) * DELETE_BATCH_SIZE),
  );
}

function readDeletedKeys(response: unknown): readonly string[] {
  const deleted = readField(response, "deleted");
  if (typeof deleted !== "object" || deleted === null) return [];
  return Object.entries(deleted).flatMap(([key, status]) =>
    status === "deleted" || status === "not_found" ? [key] : [],
  );
}

function toMimeType(format: string): string {
  return format === "jpg" ? "image/jpeg" : `image/${format}`;
}

async function upload(
  request: UploadRequest,
): Promise<StorageResult<StoredObject>> {
  if (!isSafeStorageKey(request.key)) return rejectUnsafeKey(request.key);
  try {
    const result = await cloudinary.uploader.upload(request.filePath, {
      public_id: request.key,
      resource_type: "image",
      overwrite: request.overwrite,
      invalidate: request.overwrite,
      timeout: STORAGE_TIMEOUT_MS,
    });
    return {
      kind: "ok",
      value: {
        key: result.public_id,
        url: result.secure_url,
        width: result.width,
        height: result.height,
        sizeBytes: result.bytes,
        mimeType: toMimeType(result.format),
      },
    };
  } catch (error) {
    return toFailure(error);
  }
}

async function remove(
  keys: readonly string[],
): Promise<StorageResult<RemovedKeys>> {
  try {
    const responses = await Promise.all(
      toBatches(keys).map((batch) =>
        cloudinary.api.delete_resources([...batch], {
          resource_type: "image",
          invalidate: true,
        }),
      ),
    );
    return {
      kind: "ok",
      value: { removedKeys: responses.flatMap(readDeletedKeys) },
    };
  } catch (error) {
    return toFailure(error);
  }
}

function publicUrl(key: string, transform: ImageTransform | null): string {
  return cloudinary.url(key, {
    secure: true,
    transformation: toTransformation(transform),
  });
}

function toHttpFailure(status: number, key: string): StorageFailure {
  return {
    kind: "failed",
    reason: status < FIRST_SERVER_ERROR_CODE ? "rejected" : "unavailable",
    detail: `Reading "${key}" answered HTTP ${status}`,
  };
}

async function read(key: string): Promise<StorageResult<StoredBytes>> {
  if (!isSafeStorageKey(key)) return rejectUnsafeKey(key);
  try {
    const response = await fetch(cloudinary.url(key, { secure: true }), {
      signal: AbortSignal.timeout(STORAGE_TIMEOUT_MS),
    });
    if (!response.ok) return toHttpFailure(response.status, key);
    const contentType = response.headers.get("content-type");
    return {
      kind: "ok",
      value: {
        bytes: new Uint8Array(await response.arrayBuffer()),
        mimeType: contentType === null ? FALLBACK_MIME_TYPE : contentType,
      },
    };
  } catch (error) {
    return toFailure(error);
  }
}

export function createCloudinaryProvider(
  config: CloudinaryConfig,
): StorageProvider {
  configureCloudinary(config);
  return {
    id: "cloudinary",
    capabilities: { transforms: true, publicUrls: true },
    upload,
    read,
    remove,
    publicUrl,
  };
}

async function listKeysPage(
  prefix: string,
  cursor: string | null,
): Promise<readonly string[]> {
  const response: unknown = await cloudinary.api.resources({
    type: "upload",
    resource_type: "image",
    prefix,
    max_results: LIST_PAGE_SIZE,
    ...(cursor === null ? {} : { next_cursor: cursor }),
  });
  const resources = readField(response, "resources");
  const keys = Array.isArray(resources)
    ? resources.flatMap((resource: unknown) => {
        const key = readField(resource, "public_id");
        return typeof key === "string" ? [key] : [];
      })
    : [];
  const next = readField(response, "next_cursor");
  return typeof next === "string"
    ? [...keys, ...(await listKeysPage(prefix, next))]
    : keys;
}

export async function listCloudinaryKeys(
  config: CloudinaryConfig,
  prefix: string,
): Promise<StorageResult<readonly string[]>> {
  configureCloudinary(config);
  try {
    return { kind: "ok", value: await listKeysPage(prefix, null) };
  } catch (error) {
    return toFailure(error);
  }
}
