import { describe, expect, expectTypeOf, it } from "vitest";
import {
  NO_DETAILS_PATCH,
  type AgentAuditRecord,
  type NewAgentAuditRecord,
} from "./records";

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

describe("NO_DETAILS_PATCH", () => {
  it("changes nothing, cover page included", () => {
    expect(NO_DETAILS_PATCH).toEqual({
      name: null,
      previewUrl: null,
      coverPage: { kind: "keep" },
      isPublic: null,
      prompt: null,
    });
  });
});
