import { isSlugConflict } from "./ports/slug-conflict";
import type { Database, Repositories } from "./ports/repositories";

const MAX_SLUG_ATTEMPTS = 3;

async function attempt<T>(
  db: Pick<Database, "transaction">,
  work: (tx: Repositories) => Promise<T>,
  attemptsLeft: number,
): Promise<T> {
  try {
    return await db.transaction(work);
  } catch (error) {
    if (isSlugConflict(error) && attemptsLeft > 1) {
      return attempt(db, work, attemptsLeft - 1);
    }
    throw error;
  }
}

export function transactWithSlugRetry<T>(
  db: Pick<Database, "transaction">,
  work: (tx: Repositories) => Promise<T>,
): Promise<T> {
  return attempt(db, work, MAX_SLUG_ATTEMPTS);
}

export type SlugTaken = { readonly kind: "slug-taken" };

const SLUG_TAKEN: SlugTaken = { kind: "slug-taken" };

export async function transactOrSlugTaken<T>(
  db: Pick<Database, "transaction">,
  work: (tx: Repositories) => Promise<T>,
): Promise<T | SlugTaken> {
  try {
    return await db.transaction(work);
  } catch (error) {
    if (isSlugConflict(error)) return SLUG_TAKEN;
    throw error;
  }
}
