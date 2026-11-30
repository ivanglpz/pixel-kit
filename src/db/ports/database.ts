import { connectMongo } from "@/db/adapters/mongo/connection";
import { MONGO_DATABASE } from "@/db/adapters/mongo/database";
import type { Database } from "./repositories";

export async function getDatabase(): Promise<Database> {
  await connectMongo();
  return MONGO_DATABASE;
}
