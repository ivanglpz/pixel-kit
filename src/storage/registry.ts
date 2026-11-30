import { readServiceEnv, resolveStorage } from "@/config/services";
import type { StorageProviderId } from "@/domain/assets";
import { createCloudinaryProvider } from "./providers/cloudinary";
import { requireCloudinaryConfig } from "./providers/cloudinary.config";
import type { StorageProvider } from "./types";

export const STORAGE_PROVIDERS: Readonly<
  Record<StorageProviderId, () => StorageProvider>
> = {
  cloudinary: () =>
    createCloudinaryProvider(requireCloudinaryConfig(readServiceEnv())),
};

export function getStorageProvider(id: StorageProviderId): StorageProvider {
  return STORAGE_PROVIDERS[id]();
}

export function getActiveStorageProvider(): StorageProvider {
  const resolution = resolveStorage(readServiceEnv());
  if (resolution.kind === "invalid") throw new Error(resolution.message);
  return getStorageProvider(resolution.adapters[0]);
}
