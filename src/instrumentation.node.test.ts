import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerNode } from "./instrumentation.node";

const mocks = vi.hoisted(() => ({
  describeServices: vi.fn(),
  resolveMigrationMode: vi.fn(),
  migrate: vi.fn(),
}));

vi.mock("@/config/services", () => ({
  readServiceEnv: () => ({}),
  resolveServices: () => ({}),
  describeServices: mocks.describeServices,
  resolveMigrationMode: mocks.resolveMigrationMode,
}));
vi.mock("@/db/migrate", () => ({ migrateDatabase: mocks.migrate }));

beforeEach(() => {
  mocks.resolveMigrationMode.mockReturnValue("startup");
  mocks.describeServices.mockReturnValue({ kind: "ok", lines: [] });
  mocks.migrate.mockReset();
  mocks.migrate.mockResolvedValue({ kind: "done", applied: [] });
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});

describe("registerNode", () => {
  it("runs the migrations when the server starts", async () => {
    await registerNode();
    expect(mocks.migrate).toHaveBeenCalledTimes(1);
  });

  it("skips them when MIGRATE_ON_START turns them off", async () => {
    mocks.resolveMigrationMode.mockReturnValue("off");
    await registerNode();
    expect(mocks.migrate).not.toHaveBeenCalled();
  });

  it("starts anyway when the migrations fail", async () => {
    mocks.migrate.mockRejectedValue(new Error("down"));
    await expect(registerNode()).resolves.toBeUndefined();
  });

  it("does not migrate when the services are invalid", async () => {
    mocks.describeServices.mockReturnValue({
      kind: "invalid",
      messages: ["bad"],
    });
    await expect(registerNode()).rejects.toThrow("bad");
    expect(mocks.migrate).not.toHaveBeenCalled();
  });
});
