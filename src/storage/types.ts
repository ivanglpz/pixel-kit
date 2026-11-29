import type { ImageTransform, StorageProviderId } from "@/utils/assets";

export type { ImageTransform, StorageProviderId };

export interface UploadRequest {
  readonly filePath: string;
  readonly key: string;
  readonly mimeType: string | null;
  readonly overwrite: boolean;
}

export interface StoredObject {
  readonly key: string;
  readonly url: string;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  readonly mimeType: string;
}

export type StorageFailureReason = "rejected" | "unavailable" | "timeout";

export interface StorageFailure {
  readonly kind: "failed";
  readonly reason: StorageFailureReason;
  readonly detail: string;
}

export type StorageResult<Value> =
  | { readonly kind: "ok"; readonly value: Value }
  | StorageFailure;

export interface RemovedKeys {
  readonly removedKeys: readonly string[];
}

export interface StorageProvider {
  readonly id: StorageProviderId;
  upload(request: UploadRequest): Promise<StorageResult<StoredObject>>;
  remove(keys: readonly string[]): Promise<StorageResult<RemovedKeys>>;
  publicUrl(key: string, transform: ImageTransform | null): string;
}
