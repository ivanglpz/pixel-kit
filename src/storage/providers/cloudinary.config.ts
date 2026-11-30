import type { ServiceEnv } from "@/config/services";

export interface CloudinaryConfig {
  readonly cloudName: string;
  readonly apiKey: string;
  readonly apiSecret: string;
}

function readEnvValue(env: ServiceEnv, name: string): string | null {
  const value = env[name]?.trim();
  return value ? value : null;
}

export function readCloudinaryConfig(env: ServiceEnv): CloudinaryConfig | null {
  const cloudName = readEnvValue(env, "CLOUDINARY_CLOUD_NAME");
  const apiKey = readEnvValue(env, "CLOUDINARY_API_KEY");
  const apiSecret = readEnvValue(env, "CLOUDINARY_API_SECRET");
  return cloudName && apiKey && apiSecret
    ? { cloudName, apiKey, apiSecret }
    : null;
}

export function requireCloudinaryConfig(env: ServiceEnv): CloudinaryConfig {
  const config = readCloudinaryConfig(env);
  if (config === null) {
    throw new Error(
      "storage: cloudinary needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET",
    );
  }
  return config;
}
