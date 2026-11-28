import mongoose from "mongoose";

declare global {
  var mongoConnection: Promise<typeof mongoose> | undefined;
}

const MAX_POOL_SIZE = 10;
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

function connect(uri: string): Promise<typeof mongoose> {
  return mongoose
    .connect(uri, {
      maxPoolSize: MAX_POOL_SIZE,
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      autoIndex: process.env.NODE_ENV !== "production",
    })
    .catch((error: unknown) => {
      globalThis.mongoConnection = undefined;
      throw error;
    });
}

export const DB_CONNECT = async (): Promise<void> => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");

  globalThis.mongoConnection ??= connect(uri);
  await globalThis.mongoConnection;
};
