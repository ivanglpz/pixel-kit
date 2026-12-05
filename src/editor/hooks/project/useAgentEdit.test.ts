import { describe, expect, it, vi } from "vitest";
import { AGENT_EDIT_QUERY_KEY, refreshAgentEdit } from "./useAgentEdit";

describe("refreshAgentEdit", () => {
  it("invalidates only the summary of that project", async () => {
    const invalidateQueries = vi.fn(async () => undefined);

    await refreshAgentEdit({ invalidateQueries }, "p1");

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: [AGENT_EDIT_QUERY_KEY, "p1"],
    });
  });
});
