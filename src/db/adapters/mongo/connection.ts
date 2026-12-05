import mongoose from "mongoose";
import type { MongoConfig } from "./config";

declare global {
  var mongoConnection: Promise<typeof mongoose> | undefined;
}

const MAX_POOL_SIZE = 3;
const MIN_POOL_SIZE = 0;
const MAX_IDLE_TIME_MS = 10_000;
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

function connect(config: MongoConfig): Promise<typeof mongoose> {
  return mongoose
    .connect(config.uri, {
      maxPoolSize: MAX_POOL_SIZE,
      minPoolSize: MIN_POOL_SIZE,
      maxIdleTimeMS: MAX_IDLE_TIME_MS,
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
