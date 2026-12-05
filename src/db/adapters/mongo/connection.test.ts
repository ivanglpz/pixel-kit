import { beforeEach, describe, expect, it, vi } from "vitest";
import { connectMongo } from "./connection";

const mocks = vi.hoisted(() => ({ connect: vi.fn() }));

vi.mock("mongoose", () => ({ default: { connect: mocks.connect } }));

const CONFIG = { uri: "mongodb://x", autoIndex: false };

beforeEach(() => {
  mocks.connect.mockReset();
  Reflect.deleteProperty(globalThis, "mongoConnection");
});

describe("connectMongo", () => {
  it("keeps a small pool that releases idle connections", async () => {
    mocks.connect.mockResolvedValue({});
    await connectMongo(CONFIG);
    const options = mocks.connect.mock.calls[0]?.[1];
    expect(options.maxPoolSize).toBeLessThanOrEqual(3);
    expect(options.minPoolSize).toBe(0);
    expect(options.maxIdleTimeMS).toBeLessThanOrEqual(30_000);
  });

  it("reuses one connection across calls", async () => {
    mocks.connect.mockResolvedValue({});
    await connectMongo(CONFIG);
    await connectMongo(CONFIG);
    expect(mocks.connect).toHaveBeenCalledTimes(1);
  });

  it("retries after a failed connection", async () => {
    mocks.connect.mockRejectedValueOnce(new Error("down"));
    await expect(connectMongo(CONFIG)).rejects.toThrow("down");
    mocks.connect.mockResolvedValue({});
    await connectMongo(CONFIG);
    expect(mocks.connect).toHaveBeenCalledTimes(2);
  });
});
