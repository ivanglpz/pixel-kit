import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "pixel-kit:sidebar-layout";
const EXPANDED = { left: "expanded", right: "expanded" };
const COMPACT_LEFT = { left: "compact", right: "expanded" };

function stubWindow(saved: Map<string, string>, failWrites: boolean) {
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (failWrites) throw new Error("quota");
        saved.set(key, value);
      },
      removeItem: (key: string) => {
        saved.delete(key);
      },
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
}

async function loadStore() {
  vi.resetModules();
  const loaded = await import("./sidebar-layout-store");
  return loaded.sidebarLayoutStore;
}

describe("sidebarLayoutStore", () => {
  const saved = new Map<string, string>();

  beforeEach(() => {
    saved.clear();
    stubWindow(saved, false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts expanded and persists each toggle", async () => {
    const store = await loadStore();
    expect(store.getSnapshot()).toEqual(EXPANDED);
    store.toggle("left");
    expect(store.getSnapshot()).toEqual(COMPACT_LEFT);
    expect(JSON.parse(saved.get(KEY) ?? "null")).toEqual(COMPACT_LEFT);
  });

  it("restores the saved layout after a reload", async () => {
    saved.set(KEY, JSON.stringify({ left: "compact", right: "compact" }));
    const store = await loadStore();
    expect(store.getSnapshot()).toEqual({ left: "compact", right: "compact" });
    store.toggleBoth();
    expect(store.getSnapshot()).toEqual(EXPANDED);
  });

  it("notifies subscribers and sets a side explicitly", async () => {
    const store = await loadStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.setMode("right", "compact");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().right).toBe("compact");
    unsubscribe();
  });
});

describe("sidebarLayoutStore without storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps working in memory when storage rejects writes", async () => {
    stubWindow(new Map(), true);
    const store = await loadStore();
    store.toggle("right");
    expect(store.getSnapshot().right).toBe("compact");
    store.toggle("right");
    expect(store.getSnapshot().right).toBe("expanded");
  });
});
