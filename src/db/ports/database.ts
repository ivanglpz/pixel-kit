import { readMongoConfig } from "@/db/adapters/mongo/config";
import { connectMongo } from "@/db/adapters/mongo/connection";
import { MONGO_DATABASE } from "@/db/adapters/mongo/database";
import { readServiceEnv, resolveDatabase } from "@/config/services";
import type { Database } from "./repositories";

export async function getDatabase(): Promise<Database> {
  const env = readServiceEnv();
  const resolution = resolveDatabase(env);
  if (resolution.kind === "invalid") throw new Error(resolution.message);
  await connectMongo(readMongoConfig(env));
  return MONGO_DATABASE;
}
