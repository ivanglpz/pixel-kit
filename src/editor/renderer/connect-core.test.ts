import { afterEach, describe, expect, it, vi } from "vitest";
import { createEditorCore } from "@/editor/core/session";
import { createDocumentState } from "@/editor/core/document";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";
import { connectCore } from "./connect-core";
import type { Renderer } from "./protocol";

function pageWithCard() {
  return createDocumentState({
    schemaVersion: 1,
    currentPageId: "page",
    pages: [
      {
        id: "page",
        name: "page",
        color: "#242424",
        isVisible: true,
        viewport: { scale: { x: 1, y: 1 }, position: { x: 0, y: 0 } },
        variableModeId: null,
        role: "canvas",
        roots: [
          {
            id: "card",
            kind: "FRAME",
            parentId: null,
            props: { ...DEFAULT_NODE_PROPS, width: 8, height: 8 },
            children: [],
          },
        ],
      },
    ],
  });
}

function fakeRenderer(): Renderer {
  return {
    applyDiff: vi.fn(),
    setViewport: vi.fn(),
    setOverlay: vi.fn(),
    rasterize: vi.fn(),
  };
}

function runFramesImmediately() {
  vi.stubGlobal("requestAnimationFrame", (callback: () => void) => {
    callback();
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
}

afterEach(() => vi.unstubAllGlobals());

describe("connectCore", () => {
  it("redraws the overlay when the agent marks change", () => {
    runFramesImmediately();
    const core = createEditorCore(pageWithCard());
    const renderer = fakeRenderer();
    const disconnect = connectCore(core, renderer, false);
    const drawn = vi.mocked(renderer.setOverlay).mock.calls.length;

    core.markAgentChanges(["card"]);

    const calls = vi.mocked(renderer.setOverlay).mock.calls;
    expect(calls.length).toBeGreaterThan(drawn);
    expect(calls.at(-1)?.[0].boxes.map((box) => box.style)).toContain("agent");
    disconnect();
  });

  it("stops redrawing after disconnect", () => {
    runFramesImmediately();
    const core = createEditorCore(pageWithCard());
    const renderer = fakeRenderer();
    connectCore(core, renderer, false)();
    const drawn = vi.mocked(renderer.setOverlay).mock.calls.length;

    core.markAgentChanges(["card"]);

    expect(vi.mocked(renderer.setOverlay).mock.calls.length).toBe(drawn);
  });
});
