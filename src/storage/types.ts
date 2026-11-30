import type { ImageTransform, StorageProviderId } from "@/domain/assets";

export type { ImageTransform, StorageProviderId };

export interface UploadRequest {
  readonly filePath: string;
  readonly key: string;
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

export interface StoredBytes {
  readonly bytes: Uint8Array;
  readonly mimeType: string;
}

export interface StorageCapabilities {
  readonly transforms: boolean;
  readonly publicUrls: boolean;
}

export interface StorageProvider {
  readonly id: StorageProviderId;
  readonly capabilities: StorageCapabilities;
  upload(request: UploadRequest): Promise<StorageResult<StoredObject>>;
  read(key: string): Promise<StorageResult<StoredBytes>>;
  remove(keys: readonly string[]): Promise<StorageResult<RemovedKeys>>;
  publicUrl(key: string, transform: ImageTransform | null): string;
}
