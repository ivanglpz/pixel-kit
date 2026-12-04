import { describe, expectTypeOf, it } from "vitest";
import type { AgentAuditRecord, NewAgentAuditRecord } from "./records";

describe("agent audit records", () => {
  it("a new record is a record without its id", () => {
    expectTypeOf<NewAgentAuditRecord>().not.toHaveProperty("id");
    expectTypeOf<AgentAuditRecord>().toHaveProperty("id");
  });

  it("holds no arguments or results of the call", () => {
    expectTypeOf<AgentAuditRecord>().not.toHaveProperty("arguments");
    expectTypeOf<AgentAuditRecord>().not.toHaveProperty("result");
  });
});
