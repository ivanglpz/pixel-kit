import { describe, expect, it, vi } from "vitest";
import { migrateDatabase } from "./migrate";

const state = vi.hoisted(() => ({
  applied: new Map<string, Date>(),
  up: vi.fn<(context: unknown) => Promise<void>>(async () => undefined),
}));

const DB = { marker: "db" };

vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => DB),
  getMigrationStore: vi.fn(async () => ({
    listApplied: async () =>
      [...state.applied].map(([name, appliedAt]) => ({ name, appliedAt })),
    recordApplied: async (name: string, appliedAt: Date) => {
      state.applied.set(name, appliedAt);
    },
    acquireLock: async () => true,
    releaseLock: async () => undefined,
  })),
}));
vi.mock("./migrations/registry", () => ({
  MIGRATIONS: [
    { name: "202601010000-a", up: (context: unknown) => state.up(context) },
  ],
}));

describe("migrateDatabase", () => {
  it("runs the registered migrations against the database, once", async () => {
    expect(await migrateDatabase()).toEqual({
      kind: "done",
      applied: ["202601010000-a"],
    });
    expect(await migrateDatabase()).toEqual({ kind: "done", applied: [] });
    expect(state.up).toHaveBeenCalledTimes(1);
    expect(state.up).toHaveBeenCalledWith({ db: DB });
  });
});
