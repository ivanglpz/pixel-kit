import { describe, expect, it } from "vitest";
import {
  callCostOf,
  MAX_SCREENSHOT_PAGES,
  SCREENSHOT_PAGES_CALL_COST,
} from "./call-cost";

const COSTS: Readonly<Record<string, number>> = { screenshot: 5, get_nodes: 1 };
const MAX_COST = 120;

function toolCall(name: string, id: number) {
  return {
    jsonrpc: "2.0",
    id,
    method: "tools/call",
    params: { name, arguments: {} },
  };
}

describe("callCostOf", () => {
  it("charges a screenshot call its own cost", () => {
    expect(callCostOf(toolCall("screenshot", 1), COSTS, MAX_COST)).toEqual({
      kind: "ok",
      cost: 5,
    });
  });

  it("charges the default cost for other tools, unknown tools and other methods", () => {
    expect(callCostOf(toolCall("get_nodes", 1), COSTS, MAX_COST)).toEqual({
      kind: "ok",
      cost: 1,
    });
    expect(callCostOf(toolCall("missing_tool", 2), COSTS, MAX_COST)).toEqual({
      kind: "ok",
      cost: 1,
    });
    expect(
      callCostOf(
        { jsonrpc: "2.0", id: 3, method: "tools/list" },
        COSTS,
        MAX_COST,
      ),
    ).toEqual({ kind: "ok", cost: 1 });
  });

  it("charges the default cost for a body that is not a JSON-RPC message", () => {
    expect(callCostOf(null, COSTS, MAX_COST)).toEqual({ kind: "ok", cost: 1 });
    expect(callCostOf("tools/call", COSTS, MAX_COST)).toEqual({
      kind: "ok",
      cost: 1,
    });
    expect(
      callCostOf(
        { method: "tools/call", params: { name: 5 } },
        COSTS,
        MAX_COST,
      ),
    ).toEqual({ kind: "ok", cost: 1 });
  });
});

describe("callCostOf batches", () => {
  it("adds up every message of a batch", () => {
    const batch = [
      toolCall("screenshot", 1),
      toolCall("screenshot", 2),
      toolCall("get_nodes", 3),
    ];

    expect(callCostOf(batch, COSTS, MAX_COST)).toEqual({
      kind: "ok",
      cost: 11,
    });
  });

  it("charges at least the default cost for an empty batch", () => {
    expect(callCostOf([], COSTS, MAX_COST)).toEqual({ kind: "ok", cost: 1 });
  });
});

describe("callCostOf limits", () => {
  it("marks a batch that costs more than the limit as too expensive", () => {
    const batch = Array.from({ length: 25 }, (_, index) =>
      toolCall("screenshot", index),
    );

    expect(callCostOf(batch, COSTS, MAX_COST)).toEqual({
      kind: "too-expensive",
      cost: 125,
    });
  });

  it("accepts a batch that costs exactly the limit", () => {
    const batch = Array.from({ length: 24 }, (_, index) =>
      toolCall("screenshot", index),
    );

    expect(callCostOf(batch, COSTS, MAX_COST)).toEqual({
      kind: "ok",
      cost: 120,
    });
  });

  it("charges screenshot_pages 30, five per page it can return", () => {
    const costs = { screenshot_pages: SCREENSHOT_PAGES_CALL_COST };

    expect(SCREENSHOT_PAGES_CALL_COST).toBe(5 * MAX_SCREENSHOT_PAGES);
    expect(
      callCostOf(toolCall("screenshot_pages", 1), costs, MAX_COST),
    ).toEqual({ kind: "ok", cost: 30 });
    expect(
      callCostOf(
        Array.from({ length: 5 }, (_, index) =>
          toolCall("screenshot_pages", index),
        ),
        costs,
        MAX_COST,
      ),
    ).toEqual({ kind: "too-expensive", cost: 150 });
  });
});
