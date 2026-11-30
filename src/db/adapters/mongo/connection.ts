import mongoose from "mongoose";
import type { MongoConfig } from "./config";

declare global {
  var mongoConnection: Promise<typeof mongoose> | undefined;
}

const MAX_POOL_SIZE = 10;
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

function connect(config: MongoConfig): Promise<typeof mongoose> {
  return mongoose
    .connect(config.uri, {
      maxPoolSize: MAX_POOL_SIZE,
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      autoIndex: config.autoIndex,
    })
    .catch((error: unknown) => {
      globalThis.mongoConnection = undefined;
      throw error;
    });
}

export async function connectMongo(config: MongoConfig): Promise<void> {
  globalThis.mongoConnection ??= connect(config);
  await globalThis.mongoConnection;
}
