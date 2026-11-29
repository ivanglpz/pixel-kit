import type { StorageProviderId } from "@/utils/assets";
import { describeUnknownProvider, readStorageProviderId } from "./config";
import { createCloudinaryProvider } from "./providers/cloudinary";
import type { StorageProvider } from "./types";

export const STORAGE_PROVIDERS: Readonly<
  Record<StorageProviderId, () => StorageProvider>
> = {
  cloudinary: createCloudinaryProvider,
};

export function getStorageProvider(id: StorageProviderId): StorageProvider {
  return STORAGE_PROVIDERS[id]();
}

export function getActiveStorageProvider(): StorageProvider {
  const setting = readStorageProviderId(process.env.STORAGE_PROVIDER);
  if (setting.kind === "unknown") {
    throw new Error(describeUnknownProvider(setting.value));
  }
  return getStorageProvider(setting.id);
}
