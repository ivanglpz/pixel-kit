import { beforeEach, describe, expect, it, vi } from "vitest";
import { MONGO_MIGRATION_STORE } from "./migrationStore";

const model = vi.hoisted(() => ({
  find: vi.fn(),
  updateOne: vi.fn(),
  deleteOne: vi.fn(),
}));

vi.mock("./schemas/migrations", () => ({
  MIGRATION_LOCK_ID: "__lock__",
  Migration: model,
}));

const NOW = new Date("2026-12-04T12:00:00Z");

beforeEach(() => {
  model.updateOne.mockReset();
  model.deleteOne.mockReset();
});

describe("mongo migration store", () => {
  it("lists the applied migrations by name", async () => {
    model.find.mockReturnValue({
      sort: () => ({
        lean: async () => [{ _id: "202601010000-a", appliedAt: NOW }],
      }),
    });
    expect(await MONGO_MIGRATION_STORE.listApplied()).toEqual([
      { name: "202601010000-a", appliedAt: NOW },
    ]);
  });

  it("records a migration once", async () => {
    await MONGO_MIGRATION_STORE.recordApplied("202601010000-a", NOW);
    expect(model.updateOne).toHaveBeenCalledWith(
      { _id: "202601010000-a" },
      { $setOnInsert: { appliedAt: NOW } },
      { upsert: true },
    );
  });
});

describe("mongo migration store lock", () => {
  it("takes the lock when it is free or expired", async () => {
    expect(await MONGO_MIGRATION_STORE.acquireLock("me", NOW, 1000)).toBe(true);
    const [filter, update] = model.updateOne.mock.calls[0] ?? [];
    expect(filter).toMatchObject({ _id: "__lock__" });
    expect(update).toEqual({
      $set: { owner: "me", expiresAt: new Date(NOW.getTime() + 1000) },
    });
  });

  it("reports the lock as held when another owner has it", async () => {
    model.updateOne.mockRejectedValue({ code: 11000 });
    expect(await MONGO_MIGRATION_STORE.acquireLock("me", NOW, 1000)).toBe(
      false,
    );
  });

  it("does not hide other errors while taking the lock", async () => {
    model.updateOne.mockRejectedValue(new Error("down"));
    await expect(
      MONGO_MIGRATION_STORE.acquireLock("me", NOW, 1000),
    ).rejects.toThrow("down");
  });

  it("releases only its own lock", async () => {
    await MONGO_MIGRATION_STORE.releaseLock("me");
    expect(model.deleteOne).toHaveBeenCalledWith({
      _id: "__lock__",
      owner: "me",
    });
  });
});
