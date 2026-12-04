import { describe, expect, it } from "vitest";
import { AGENT_AUDIT_RETENTION_SECONDS } from "@/domain/agent-audit";
import { AgentAudit } from "./agentAudit";

describe("AgentAudit schema", () => {
  it("expires entries after the retention period", () => {
    const ttl = AgentAudit.schema
      .indexes()
      .find(([, options]) => options.expireAfterSeconds !== undefined);

    expect(ttl?.[0]).toEqual({ createdAt: 1 });
    expect(ttl?.[1].expireAfterSeconds).toBe(AGENT_AUDIT_RETENTION_SECONDS);
  });

  it("lists a user's calls newest first", () => {
    const keys = AgentAudit.schema.indexes().map(([fields]) => fields);

    expect(keys).toContainEqual({ userId: 1, _id: -1 });
  });
});
