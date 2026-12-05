import { afterEach, describe, expect, it, vi } from "vitest";
import { track } from "@/analytics/client";
import type { AgentEditSummary } from "@/domain/agent-edit";
import { pickVisibleEdit, toBarState } from "./useAgentEditBar";

vi.mock("@/analytics/client", () => ({ track: vi.fn() }));

const CREATED = Date.parse("2026-12-04T10:00:00.000Z");

const SUMMARY: AgentEditSummary = {
  rev: 5,
  fromRev: 4,
  tool: "apply_operations",
  pageId: "page",
  changedIds: ["a", "b"],
  createdAt: new Date(CREATED).toISOString(),
  canUndo: true,
};

const EDIT = { summary: SUMMARY, undo: null };
const PROJECT = { summary: { rev: 5 } } as never;
const NOT_HIDDEN = () => false;

afterEach(() => vi.clearAllMocks());

describe("pickVisibleEdit", () => {
  it("shows the live phase first and the done phase after", () => {
    expect(pickVisibleEdit(EDIT, PROJECT, CREATED + 1000, NOT_HIDDEN)).toEqual({
      summary: SUMMARY,
      phase: "live",
    });
    expect(
      pickVisibleEdit(EDIT, PROJECT, CREATED + 60_000, NOT_HIDDEN)?.phase,
    ).toBe("done");
  });

  it("shows nothing before the clock ticks or without an edit", () => {
    expect(pickVisibleEdit(EDIT, PROJECT, null, NOT_HIDDEN)).toBeNull();
    expect(pickVisibleEdit(undefined, PROJECT, CREATED, NOT_HIDDEN)).toBeNull();
    expect(
      pickVisibleEdit(
        { summary: null, undo: null },
        PROJECT,
        CREATED,
        NOT_HIDDEN,
      ),
    ).toBeNull();
  });

  it("hides the bar once the project moved past the call", () => {
    const moved = { summary: { rev: 6 } } as never;

    expect(pickVisibleEdit(EDIT, moved, CREATED, NOT_HIDDEN)).toBeNull();
    expect(pickVisibleEdit(EDIT, undefined, CREATED, NOT_HIDDEN)).toBeNull();
  });

  it("hides an expired or dismissed edit", () => {
    const expired = CREATED + 60 * 60 * 1000;

    expect(pickVisibleEdit(EDIT, PROJECT, expired, NOT_HIDDEN)).toBeNull();
    expect(
      pickVisibleEdit(EDIT, PROJECT, CREATED, (rev) => rev === 5),
    ).toBeNull();
  });
});

function actions(isPending: boolean) {
  const mutate = vi.fn();
  const dismiss = vi.fn();
  return {
    mutate,
    dismiss,
    value: {
      canUndo: true,
      undo: { isPending, mutate } as never,
      dismiss,
    },
  };
}

describe("toBarState", () => {
  it("counts the changed layers and allows the undo only on a saved doc", () => {
    const { value } = actions(false);

    const bar = toBarState({ summary: SUMMARY, phase: "done" }, value);
    const locked = toBarState(
      { summary: SUMMARY, phase: "done" },
      { ...value, canUndo: false },
    );

    expect(bar).toMatchObject({ rev: 5, changedCount: 2, canUndo: true });
    expect(locked.canUndo).toBe(false);
  });
});

describe("toBarState actions", () => {
  it("tracks and runs the undo, then dismisses the bar when it works", () => {
    const { value, mutate, dismiss } = actions(false);

    toBarState({ summary: SUMMARY, phase: "done" }, value).onUndo();

    expect(track).toHaveBeenCalledWith("agent_edit_undo_clicked", {
      tool: "apply_operations",
    });
    const [, options] = mutate.mock.calls[0] ?? [];
    options.onSuccess();
    expect(dismiss).toHaveBeenCalledWith(5);
  });

  it("ignores a second undo click while one is running", () => {
    const { value, mutate } = actions(true);

    toBarState({ summary: SUMMARY, phase: "done" }, value).onUndo();

    expect(mutate).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("tracks the dismissal", () => {
    const { value, dismiss } = actions(false);

    toBarState({ summary: SUMMARY, phase: "live" }, value).onDismiss();

    expect(track).toHaveBeenCalledWith("agent_edit_dismissed", {
      tool: "apply_operations",
    });
    expect(dismiss).toHaveBeenCalledWith(5);
  });
});
