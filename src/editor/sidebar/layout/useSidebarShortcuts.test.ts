import { beforeEach, describe, expect, it, vi } from "vitest";

const { useEffect, toggle, toggleBoth, bind } = vi.hoisted(() => ({
  useEffect: vi.fn(),
  toggle: vi.fn(),
  toggleBoth: vi.fn(),
  bind: vi.fn(),
}));

vi.mock("react", () => ({ useEffect }));

vi.mock("./sidebar-layout-store", () => ({
  sidebarLayoutStore: { toggle, toggleBoth },
}));

vi.mock("./sidebar-shortcuts", () => ({
  bindSidebarShortcuts: bind,
}));

describe("useSidebarShortcuts", () => {
  beforeEach(() => {
    useEffect.mockReset();
    toggle.mockReset();
    toggleBoth.mockReset();
    bind.mockReset();
    vi.stubGlobal("window", {});
  });

  it("binds on window and sends each shortcut to the store", async () => {
    const stop = vi.fn();
    bind.mockReturnValue(stop);
    const mounted = await import("./useSidebarShortcuts");
    mounted.useSidebarShortcuts();
    const effect = useEffect.mock.calls[0]?.[0];
    const cleanup = effect();
    const run = bind.mock.calls[0]?.[1];
    run({ kind: "toggle", side: "right" });
    run({ kind: "toggle-both" });
    expect(toggle).toHaveBeenCalledWith("right");
    expect(toggleBoth).toHaveBeenCalledTimes(1);
    expect(cleanup).toBe(stop);
  });
});
