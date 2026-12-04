import { describe, expect, it } from "vitest";
import { SCREENSHOT_CALL_COST } from "@/utils/rateLimit";
import { mcpCallCost } from "./http";

function toolCall(name: string) {
  return {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: {} },
  };
}

describe("mcpCallCost", () => {
  it("charges a screenshot the screenshot cost", () => {
    expect(mcpCallCost(toolCall("screenshot"))).toEqual({
      kind: "ok",
      cost: SCREENSHOT_CALL_COST,
    });
  });

  it("charges one call for a plain read", () => {
    expect(mcpCallCost(toolCall("list_projects"))).toEqual({
      kind: "ok",
      cost: 1,
    });
  });
});
