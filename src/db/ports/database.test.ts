import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDatabase, getMigrationStore } from "./database";

const mocks = vi.hoisted(() => ({
  resolveDatabase: vi.fn(),
  connect: vi.fn(async () => undefined),
}));

vi.mock("@/config/services", () => ({
  readServiceEnv: () => ({}),
  resolveDatabase: mocks.resolveDatabase,
}));
vi.mock("@/db/adapters/mongo/config", () => ({
  readMongoConfig: () => ({ uri: "mongodb://x", autoIndex: false }),
}));
vi.mock("@/db/adapters/mongo/connection", () => ({
  connectMongo: mocks.connect,
}));
vi.mock("@/db/adapters/mongo/database", () => ({
  MONGO_DATABASE: { marker: "database" },
}));
vi.mock("@/db/adapters/mongo/migrationStore", () => ({
  MONGO_MIGRATION_STORE: { marker: "store" },
}));

beforeEach(() => {
  mocks.connect.mockClear();
  mocks.resolveDatabase.mockReturnValue({ kind: "ok" });
});

describe("database port", () => {
  it("connects before it hands out the database or the migration store", async () => {
    expect(await getDatabase()).toEqual({ marker: "database" });
    expect(await getMigrationStore()).toEqual({ marker: "store" });
    expect(mocks.connect).toHaveBeenCalledTimes(2);
  });

  it("refuses to start with an invalid database configuration", async () => {
    mocks.resolveDatabase.mockReturnValue({
      kind: "invalid",
      message: "half set",
    });
    await expect(getDatabase()).rejects.toThrow("half set");
    await expect(getMigrationStore()).rejects.toThrow("half set");
  });
});
