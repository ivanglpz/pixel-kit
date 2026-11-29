import { STORAGE_PROVIDER_IDS, type StorageProviderId } from "@/utils/assets";

export const DEFAULT_STORAGE_PROVIDER: StorageProviderId = "cloudinary";

export type StorageProviderSetting =
  | { readonly kind: "known"; readonly id: StorageProviderId }
  | { readonly kind: "unknown"; readonly value: string };

export function readStorageProviderId(
  value: string | undefined,
): StorageProviderSetting {
  if (value === undefined || value.trim() === "") {
    return { kind: "known", id: DEFAULT_STORAGE_PROVIDER };
  }
  const id = STORAGE_PROVIDER_IDS.find((candidate) => candidate === value);
  return id === undefined ? { kind: "unknown", value } : { kind: "known", id };
}

export function describeUnknownProvider(value: string): string {
  return `Unknown STORAGE_PROVIDER "${value}". Use one of: ${STORAGE_PROVIDER_IDS.join(", ")}.`;
}
