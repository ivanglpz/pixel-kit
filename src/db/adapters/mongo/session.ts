import type { ClientSession } from "mongoose";

export type MongoSession = ClientSession | null;

export function sessionOptions(
  session: MongoSession,
): { readonly session: ClientSession } | Record<string, never> {
  return session === null ? {} : { session };
}

export function firstCreated<T>(created: readonly T[]): T {
  const [first] = created;
  if (first === undefined) {
    throw new Error("Mongo create returned no document");
  }
  return first;
}
