import type { StorageProviderId } from "@/utils/assets";
import { describeUnknownProvider, readStorageProviderId } from "./config";
import { createCloudinaryProvider } from "./providers/cloudinary";
import type { StorageProvider } from "./types";

export const STORAGE_PROVIDERS: Readonly<
  Record<StorageProviderId, () => StorageProvider>
> = {
  cloudinary: createCloudinaryProvider,
};

const instances = new Map<StorageProviderId, StorageProvider>();

export function getStorageProvider(id: StorageProviderId): StorageProvider {
  const existing = instances.get(id);
  if (existing !== undefined) return existing;
  const created = STORAGE_PROVIDERS[id]();
  instances.set(id, created);
  return created;
}

export function getActiveStorageProvider(): StorageProvider {
  const setting = readStorageProviderId(process.env.STORAGE_PROVIDER);
  if (setting.kind === "unknown") {
    throw new Error(describeUnknownProvider(setting.value));
  }
  return getStorageProvider(setting.id);
}
