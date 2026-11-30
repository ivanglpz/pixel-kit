import type { ClientSession } from "mongoose";

export type MongoSession = ClientSession | null;

export function sessionOptions(
  session: MongoSession,
): { readonly session: ClientSession } | Record<string, never> {
  return session === null ? {} : { session };
}
