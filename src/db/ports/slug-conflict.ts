export class SlugConflictError extends Error {
  override readonly name = "SlugConflictError";

  constructor() {
    super("A share address was taken by another write");
  }
}

export function isSlugConflict(error: unknown): error is SlugConflictError {
  return error instanceof SlugConflictError;
}
