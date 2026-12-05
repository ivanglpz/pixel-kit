import { describe, expect, it } from "vitest";
import { AGENT_EDIT_POLL_FAST_MS } from "@/domain/agent-edit";
import { AGENT_EDIT_RETRY_COUNT, PROJECT_REVISION_POLL_MS } from "./cache";

describe("cache policy", () => {
  it("polls faster while the agent works than when idle", () => {
    expect(AGENT_EDIT_POLL_FAST_MS).toBeLessThan(PROJECT_REVISION_POLL_MS);
  });

  it("retries the agent edit summary a bounded number of times", () => {
    expect(AGENT_EDIT_RETRY_COUNT).toBeGreaterThan(0);
  });
});
