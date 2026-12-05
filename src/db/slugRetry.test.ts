import { describe, expect, it, vi } from "vitest";
import { SlugConflictError } from "./ports/slug-conflict";
import { transactOrSlugTaken, transactWithSlugRetry } from "./slugRetry";

function database(transaction: (run: unknown) => Promise<unknown>) {
  return { transaction } as never;
}

describe("transactWithSlugRetry", () => {
  it("runs the work again after a slug conflict", async () => {
    const transaction = vi
      .fn()
      .mockRejectedValueOnce(new SlugConflictError())
      .mockResolvedValue("created");
    const result = await transactWithSlugRetry(database(transaction), vi.fn());
    expect(result).toBe("created");
    expect(transaction).toHaveBeenCalledTimes(2);
  });

  it("gives up after three conflicts and does not retry other errors", async () => {
    const conflict = vi.fn().mockRejectedValue(new SlugConflictError());
    await expect(
      transactWithSlugRetry(database(conflict), vi.fn()),
    ).rejects.toBeInstanceOf(SlugConflictError);
    expect(conflict).toHaveBeenCalledTimes(3);
    const broken = vi.fn().mockRejectedValue(new Error("down"));
    await expect(
      transactWithSlugRetry(database(broken), vi.fn()),
    ).rejects.toThrow("down");
    expect(broken).toHaveBeenCalledTimes(1);
  });
});

describe("transactOrSlugTaken", () => {
  it("answers slug-taken on a conflict and rethrows other errors", async () => {
    const conflict = vi.fn().mockRejectedValue(new SlugConflictError());
    expect(await transactOrSlugTaken(database(conflict), vi.fn())).toEqual({
      kind: "slug-taken",
    });
    const broken = vi.fn().mockRejectedValue(new Error("down"));
    await expect(
      transactOrSlugTaken(database(broken), vi.fn()),
    ).rejects.toThrow("down");
  });
});
