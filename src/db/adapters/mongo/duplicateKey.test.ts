import { describe, expect, it } from "vitest";
import { SlugConflictError } from "@/db/ports/slug-conflict";
import { isDuplicateKeyError, rethrowAsSlugConflict } from "./duplicateKey";

describe("rethrowAsSlugConflict", () => {
  it("turns a duplicate key error into a slug conflict", async () => {
    await expect(
      rethrowAsSlugConflict(async () => {
        throw Object.assign(new Error("E11000"), {
          code: 11000,
          keyPattern: { organization: 1, slug: 1 },
        });
      }),
    ).rejects.toBeInstanceOf(SlugConflictError);
  });

  it("recognizes a slug index by name when the pattern is missing", async () => {
    await expect(
      rethrowAsSlugConflict(async () => {
        throw Object.assign(
          new Error("E11000 index: organization_slug_unique"),
          {
            code: 11000,
          },
        );
      }),
    ).rejects.toBeInstanceOf(SlugConflictError);
  });
});

describe("rethrowAsSlugConflict organization index", () => {
  it("recognizes the organization slug index by name", async () => {
    await expect(
      rethrowAsSlugConflict(async () => {
        throw Object.assign(new Error("E11000 index: slug_unique_when_set"), {
          code: 11000,
        });
      }),
    ).rejects.toBeInstanceOf(SlugConflictError);
  });
});

describe("rethrowAsSlugConflict other errors", () => {
  it("rethrows a duplicate key of another index untouched", async () => {
    const original = Object.assign(new Error("E11000 guest import"), {
      code: 11000,
      keyPattern: { createdBy: 1, guestImportId: 1 },
    });
    await expect(
      rethrowAsSlugConflict(async () => {
        throw original;
      }),
    ).rejects.toBe(original);
  });

  it("lets other errors and results through", async () => {
    await expect(rethrowAsSlugConflict(async () => 7)).resolves.toBe(7);
    await expect(
      rethrowAsSlugConflict(async () => {
        throw new Error("network");
      }),
    ).rejects.toThrow("network");
    expect(isDuplicateKeyError(new Error("x"))).toBe(false);
  });
});
