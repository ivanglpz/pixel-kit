import { describe, expect, it } from "vitest";
import {
  AGENT_EDIT_BAR_MS,
  AGENT_EDIT_FAST_WINDOW_MS,
  AGENT_EDIT_LIVE_MS,
  agentEditClockDelays,
  agentEditPhase,
  isAgentEditActive,
  parseAgentEditSummary,
  type AgentEditSummary,
} from "./agent-edit";

const CREATED = "2026-12-04T10:00:00.000Z";
const AT = Date.parse(CREATED);

const SUMMARY: AgentEditSummary = {
  rev: 7,
  fromRev: 6,
  tool: "apply_operations",
  pageId: "page",
  changedIds: ["a", "b"],
  createdAt: CREATED,
  canUndo: true,
};

describe("agentEditPhase", () => {
  it("is live first, then done, then expired", () => {
    expect(agentEditPhase(SUMMARY, AT + 1000)).toBe("live");
    expect(agentEditPhase(SUMMARY, AT + AGENT_EDIT_LIVE_MS)).toBe("done");
    expect(agentEditPhase(SUMMARY, AT + AGENT_EDIT_BAR_MS - 1)).toBe("done");
    expect(agentEditPhase(SUMMARY, AT + AGENT_EDIT_BAR_MS)).toBe("expired");
  });
});

describe("isAgentEditActive", () => {
  it("is active only shortly after the last agent call", () => {
    expect(isAgentEditActive(SUMMARY, AT + 1000)).toBe(true);
    expect(isAgentEditActive(SUMMARY, AT + AGENT_EDIT_FAST_WINDOW_MS)).toBe(
      false,
    );
    expect(isAgentEditActive(null, AT)).toBe(false);
    expect(isAgentEditActive(undefined, AT)).toBe(false);
  });
});

describe("parseAgentEditSummary", () => {
  it("accepts a well-formed summary", () => {
    expect(parseAgentEditSummary({ ...SUMMARY })).toEqual(SUMMARY);
    expect(parseAgentEditSummary({ ...SUMMARY, pageId: null })?.pageId).toBe(
      null,
    );
  });

  it("rejects missing or mistyped fields", () => {
    expect(parseAgentEditSummary(null)).toBeNull();
    expect(parseAgentEditSummary({ ...SUMMARY, rev: "7" })).toBeNull();
    expect(parseAgentEditSummary({ ...SUMMARY, changedIds: [1] })).toBeNull();
    expect(
      parseAgentEditSummary({ ...SUMMARY, createdAt: "later" }),
    ).toBeNull();
    expect(parseAgentEditSummary({ ...SUMMARY, canUndo: 1 })).toBeNull();
  });
});

describe("agentEditClockDelays", () => {
  it("ticks right away so a fresh edit shows its live phase", () => {
    const [first, live, bar] = agentEditClockDelays(SUMMARY, AT);

    expect(first).toBe(0);
    expect(live).toBeGreaterThan(AGENT_EDIT_LIVE_MS);
    expect(bar).toBeGreaterThan(AGENT_EDIT_BAR_MS);
  });

  it("never schedules a negative delay for an old edit", () => {
    const delays = agentEditClockDelays(SUMMARY, AT + AGENT_EDIT_BAR_MS * 2);

    expect(delays.every((delay) => delay >= 0)).toBe(true);
  });
});
