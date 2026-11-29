import { describe, expect, it, vi } from "vitest";
import { createServerTiming, NO_SERVER_TIMING } from "./server-timing";

describe("createServerTiming", () => {
  it("returns each step's result and appends one Server-Timing entry per step", async () => {
    const appendHeader = vi.fn();
    const timing = createServerTiming({ appendHeader });

    const rows = await timing.measure("rows", async () => 3);
    const built = await timing.measure("build", () => "doc");

    expect(rows).toBe(3);
    expect(built).toBe("doc");
    expect(appendHeader.mock.calls).toEqual([
      ["Server-Timing", expect.stringMatching(/^rows;dur=\d+\.\d$/)],
      ["Server-Timing", expect.stringMatching(/^build;dur=\d+\.\d$/)],
    ]);
  });

  it("appends the entry of a step that throws and rethrows its error", async () => {
    const appendHeader = vi.fn();
    const timing = createServerTiming({ appendHeader });

    await expect(
      timing.measure("rows", async () => {
        throw new Error("db down");
      }),
    ).rejects.toThrow("db down");
    expect(appendHeader).toHaveBeenCalledWith(
      "Server-Timing",
      expect.stringMatching(/^rows;dur=/),
    );
  });

  it("only runs the step when timing is off", async () => {
    expect(await NO_SERVER_TIMING.measure("rows", () => 1)).toBe(1);
  });
});
