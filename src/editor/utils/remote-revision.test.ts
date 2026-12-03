import { describe, expect, it } from "vitest";
import {
  decideRemoteRevision,
  isExternalChangeDialogOpen,
} from "@/editor/utils/remote-revision";

type DecisionInput = Parameters<typeof decideRemoteRevision>[0];
type DialogInput = Parameters<typeof isExternalChangeDialogOpen>[0];

const IDLE = { hasUnsavedChanges: false, isSaving: false };

const CLOSED = {
  wasOpen: false,
  decision: "none",
  hasConflict: false,
  hasUnsavedChanges: false,
  isChoicePending: false,
  hasChoiceFailed: false,
} as const;

const decide = (overrides: Partial<DecisionInput>) =>
  decideRemoteRevision({ ...IDLE, remoteRev: 5, localRev: 4, ...overrides });

const isOpen = (overrides: Partial<DialogInput>) =>
  isExternalChangeDialogOpen({ ...CLOSED, ...overrides });

describe("decideRemoteRevision without local changes", () => {
  it("ignores a remote rev that is equal or older", () => {
    expect(decide({ remoteRev: 4 })).toBe("none");
    expect(decide({ remoteRev: 3 })).toBe("none");
  });

  it("reloads a newer rev when there are no local changes", () => {
    expect(decide({})).toBe("reload");
  });

  it("does nothing until both revs are known", () => {
    expect(decide({ remoteRev: null })).toBe("none");
  });
});

describe("decideRemoteRevision with local changes", () => {
  it("asks when a newer rev arrives over local changes", () => {
    expect(decide({ hasUnsavedChanges: true })).toBe("ask");
  });

  it("waits while a save is in flight", () => {
    expect(decide({ hasUnsavedChanges: true, isSaving: true })).toBe("wait");
  });
});

describe("isExternalChangeDialogOpen when opening", () => {
  it("stays closed when an auto reload has nothing to protect", () => {
    expect(isOpen({ decision: "reload" })).toBe(false);
  });

  it("opens when a newer rev arrives over local changes", () => {
    expect(isOpen({ decision: "ask", hasUnsavedChanges: true })).toBe(true);
  });

  it("opens on a save conflict only while there are local changes", () => {
    expect(isOpen({ hasConflict: true, hasUnsavedChanges: true })).toBe(true);
    expect(isOpen({ hasConflict: true })).toBe(false);
  });
});

describe("isExternalChangeDialogOpen when already open", () => {
  it("stays open after a conflict when the changes are undone", () => {
    expect(isOpen({ wasOpen: true, hasConflict: true })).toBe(true);
    expect(isOpen({ wasOpen: true, decision: "reload" })).toBe(true);
  });

  it("stays open while a choice runs or after it fails", () => {
    expect(isOpen({ isChoicePending: true })).toBe(true);
    expect(isOpen({ hasChoiceFailed: true })).toBe(true);
  });

  it("closes once the choice is resolved", () => {
    expect(isOpen({ wasOpen: true })).toBe(false);
  });
});
