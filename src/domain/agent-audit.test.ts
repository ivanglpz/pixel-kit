import { describe, expect, it } from "vitest";
import {
  AGENT_AUDIT_RETENTION_SECONDS,
  isAgentCallOutcome,
  isAgentToolAccess,
  pageOf,
} from "./agent-audit";

const ROWS = [{ id: "c" }, { id: "b" }, { id: "a" }];

describe("pageOf", () => {
  it("returns a cursor when there is one more row than the page size", () => {
    expect(pageOf(ROWS, 2)).toEqual({
      items: [{ id: "c" }, { id: "b" }],
      nextCursor: "b",
    });
  });

  it("has no cursor on the last page", () => {
    expect(pageOf(ROWS, 3)).toEqual({ items: ROWS, nextCursor: null });
    expect(pageOf([], 3)).toEqual({ items: [], nextCursor: null });
  });
});

describe("audit vocabulary", () => {
  it("recognizes only known accesses and outcomes", () => {
    expect(isAgentToolAccess("destructive")).toBe(true);
    expect(isAgentToolAccess("admin")).toBe(false);
    expect(isAgentCallOutcome("ok")).toBe(true);
    expect(isAgentCallOutcome("denied")).toBe(false);
  });

  it("keeps the history for 90 days", () => {
    expect(AGENT_AUDIT_RETENTION_SECONDS).toBe(90 * 24 * 60 * 60);
  });
});
