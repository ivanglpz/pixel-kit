import type { ServiceEnv } from "@/server/services";

export interface MongoConfig {
  readonly uri: string;
  readonly autoIndex: boolean;
}

export function readMongoConfig(env: ServiceEnv): MongoConfig {
  const uri = env.MONGO_URI?.trim();
  if (!uri) throw new Error("MONGO_URI is not set");
  return { uri, autoIndex: env.NODE_ENV !== "production" };
}
