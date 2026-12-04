import { describe, expect, it, vi } from "vitest";
import { bindSidebarShortcuts } from "./sidebar-shortcuts";

type Listener = Parameters<typeof bindSidebarShortcuts>[0]["addEventListener"];

function createHost() {
  const listeners = new Set<Parameters<Listener>[1]>();
  return {
    listeners,
    host: {
      addEventListener: (
        _type: "keydown",
        listener: Parameters<Listener>[1],
      ) => {
        listeners.add(listener);
      },
      removeEventListener: (
        _type: "keydown",
        listener: Parameters<Listener>[1],
      ) => {
        listeners.delete(listener);
      },
    },
  };
}

function firstListener(listeners: ReadonlySet<Parameters<Listener>[1]>) {
  return [...listeners][0];
}

function keyEvent(code: string, target: unknown = null) {
  return {
    target,
    code,
    metaKey: true,
    ctrlKey: false,
    altKey: true,
    shiftKey: false,
    isComposing: false,
    preventDefault: vi.fn(),
  };
}

describe("bindSidebarShortcuts", () => {
  it("runs the resolved shortcut and prevents the browser default", () => {
    const { host, listeners } = createHost();
    const run = vi.fn();
    bindSidebarShortcuts(host, run);
    const event = keyEvent("Digit1");
    firstListener(listeners)?.(event);
    expect(run).toHaveBeenCalledWith({ kind: "toggle", side: "left" });
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it("does nothing for unrelated keys or when typing in a field", () => {
    const { host, listeners } = createHost();
    const run = vi.fn();
    bindSidebarShortcuts(host, run);
    firstListener(listeners)?.(keyEvent("KeyK"));
    const input = {
      tagName: "INPUT",
      isContentEditable: false,
      closest: () => null,
    };
    firstListener(listeners)?.(keyEvent("Digit1", input));
    expect(run).not.toHaveBeenCalled();
  });

  it("removes the listener on cleanup", () => {
    const { host, listeners } = createHost();
    const stop = bindSidebarShortcuts(host, vi.fn());
    expect(listeners.size).toBe(1);
    stop();
    expect(listeners.size).toBe(0);
  });
});
