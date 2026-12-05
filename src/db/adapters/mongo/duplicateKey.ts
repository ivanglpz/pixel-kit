import { SlugConflictError, isSlugConflict } from "@/db/ports/slug-conflict";
import type { MongoSession } from "./session";

import { ORGANIZATION_SLUG_INDEX_NAME } from "./schemas/organizations";
import { PROJECT_SLUG_INDEX_NAME } from "./schemas/projects";
import { SHARE_SLUG_INDEX_NAME } from "./schemas/shareSlugs";

const DUPLICATE_KEY_ERROR_CODE = 11000;

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === DUPLICATE_KEY_ERROR_CODE
  );
}

function touchesSlugIndex(error: object): boolean {
  const pattern = "keyPattern" in error ? error.keyPattern : null;
  if (typeof pattern === "object" && pattern !== null) {
    return "slug" in pattern;
  }
  const message = "message" in error ? String(error.message) : "";
  return (
    message.includes(PROJECT_SLUG_INDEX_NAME) ||
    message.includes(ORGANIZATION_SLUG_INDEX_NAME) ||
    message.includes(SHARE_SLUG_INDEX_NAME)
  );
}

export function isSlugDuplicateKeyError(error: unknown): boolean {
  return (
    isDuplicateKeyError(error) &&
    typeof error === "object" &&
    error !== null &&
    touchesSlugIndex(error)
  );
}

export async function rethrowAsSlugConflict<T>(
  work: () => Promise<T>,
): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (isSlugDuplicateKeyError(error)) throw new SlugConflictError();
    throw error;
  }
}

const MAX_ENSURE_ATTEMPTS = 3;

export async function retryOutsideTransaction<T>(
  session: MongoSession,
  work: () => Promise<T>,
  attemptsLeft: number = MAX_ENSURE_ATTEMPTS,
): Promise<T> {
  try {
    return await rethrowAsSlugConflict(work);
  } catch (error) {
    if (session === null && isSlugConflict(error) && attemptsLeft > 1) {
      return retryOutsideTransaction(session, work, attemptsLeft - 1);
    }
    throw error;
  }
}
