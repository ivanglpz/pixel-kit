import { describe, expect, it } from "vitest";
import { AGENT_EDIT_RETENTION_SECONDS } from "@/domain/agent-edit";
import { AgentEdit } from "./agentEdits";

describe("AgentEdit schema", () => {
  it("keeps one row per project", () => {
    const unique = AgentEdit.schema
      .indexes()
      .find(([fields]) => "projectId" in fields);

    expect(unique?.[0]).toEqual({ projectId: 1 });
    expect(unique?.[1].unique).toBe(true);
  });

  it("expires edits after the retention period", () => {
    const ttl = AgentEdit.schema
      .indexes()
      .find(([, options]) => options.expireAfterSeconds !== undefined);

    expect(ttl?.[0]).toEqual({ createdAt: 1 });
    expect(ttl?.[1].expireAfterSeconds).toBe(AGENT_EDIT_RETENTION_SECONDS);
  });
});
