import { beforeEach, describe, expect, it, vi } from "vitest";
import { register } from "./instrumentation";

const mocks = vi.hoisted(() => ({ registerNode: vi.fn() }));

vi.mock("./instrumentation.node", () => ({
  registerNode: mocks.registerNode,
}));

beforeEach(() => {
  mocks.registerNode.mockReset();
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("NEXT_PHASE", "phase-production-server");
});

describe("register", () => {
  it("loads the node startup on the node runtime", async () => {
    await register();
    expect(mocks.registerNode).toHaveBeenCalledTimes(1);
  });

  it("skips it on the edge runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await register();
    expect(mocks.registerNode).not.toHaveBeenCalled();
  });

  it("skips it during the production build", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await register();
    expect(mocks.registerNode).not.toHaveBeenCalled();
  });
});
