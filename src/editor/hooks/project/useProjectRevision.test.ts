import { describe, expect, it } from "vitest";
import {
  AGENT_EDIT_FAST_WINDOW_MS,
  AGENT_EDIT_POLL_FAST_MS,
} from "@/domain/agent-edit";
import { PROJECT_REVISION_POLL_MS } from "@/editor/constants/cache";
import { revisionPollInterval } from "./useProjectRevision";

const NOW = Date.parse("2026-12-04T10:00:00.000Z");

function resultCreatedAt(createdAt: number) {
  return {
    undo: null,
    summary: {
      rev: 5,
      fromRev: 4,
      tool: "apply_operations",
      pageId: "page",
      changedIds: ["a"],
      createdAt: new Date(createdAt).toISOString(),
      canUndo: true,
    },
  };
}

describe("revisionPollInterval", () => {
  it("polls fast while the agent edited recently", () => {
    expect(revisionPollInterval(resultCreatedAt(NOW - 1000), NOW)).toBe(
      AGENT_EDIT_POLL_FAST_MS,
    );
  });

  it("goes back to the idle poll after the fast window", () => {
    const old = resultCreatedAt(NOW - AGENT_EDIT_FAST_WINDOW_MS - 1);

    expect(revisionPollInterval(old, NOW)).toBe(PROJECT_REVISION_POLL_MS);
  });

  it("polls idle when the agent never edited", () => {
    expect(revisionPollInterval(undefined, NOW)).toBe(PROJECT_REVISION_POLL_MS);
    expect(revisionPollInterval({ summary: null, undo: null }, NOW)).toBe(
      PROJECT_REVISION_POLL_MS,
    );
  });
});
