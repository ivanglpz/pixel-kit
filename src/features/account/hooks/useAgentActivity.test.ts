import { describe, expect, it } from "vitest";
import { AGENT_ACTIVITY_QUERY_KEY } from "./useAgentActivity";

describe("useAgentActivity", () => {
  it("keeps a stable query key for invalidation", () => {
    expect(AGENT_ACTIVITY_QUERY_KEY).toBe("agent-activity");
  });
});
