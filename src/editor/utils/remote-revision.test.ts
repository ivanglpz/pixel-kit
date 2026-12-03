import { describe, expect, it } from "vitest";
import {
  decideRemoteRevision,
  isExternalChangeDialogOpen,
} from "@/editor/utils/remote-revision";

const IDLE = { hasUnsavedChanges: false, isSaving: false };

describe("decideRemoteRevision", () => {
  it("ignores a remote rev that is equal or older", () => {
    expect(decideRemoteRevision({ ...IDLE, remoteRev: 4, localRev: 4 })).toBe(
      "none",
    );
    expect(decideRemoteRevision({ ...IDLE, remoteRev: 3, localRev: 4 })).toBe(
      "none",
    );
  });

  it("reloads a newer rev when there are no local changes", () => {
    expect(decideRemoteRevision({ ...IDLE, remoteRev: 5, localRev: 4 })).toBe(
      "reload",
    );
  });

  it("asks when a newer rev arrives over local changes", () => {
    expect(
      decideRemoteRevision({
        remoteRev: 5,
        localRev: 4,
        hasUnsavedChanges: true,
        isSaving: false,
      }),
    ).toBe("ask");
  });

  it("waits while a save is in flight", () => {
    expect(
      decideRemoteRevision({
        remoteRev: 5,
        localRev: 4,
        hasUnsavedChanges: true,
        isSaving: true,
      }),
    ).toBe("wait");
  });

  it("does nothing until both revs are known", () => {
    expect(
      decideRemoteRevision({ ...IDLE, remoteRev: null, localRev: 4 }),
    ).toBe("none");
  });
});

const CLOSED = {
  wasOpen: false,
  decision: "none",
  hasConflict: false,
  hasUnsavedChanges: false,
  isChoicePending: false,
  hasChoiceFailed: false,
} as const;

describe("isExternalChangeDialogOpen", () => {
  it("stays closed when an auto reload has nothing to protect", () => {
    expect(isExternalChangeDialogOpen({ ...CLOSED, decision: "reload" })).toBe(
      false,
    );
  });

  it("opens when a newer rev arrives over local changes", () => {
    expect(
      isExternalChangeDialogOpen({
        ...CLOSED,
        decision: "ask",
        hasUnsavedChanges: true,
      }),
    ).toBe(true);
  });

  it("opens on a save conflict only while there are local changes", () => {
    expect(
      isExternalChangeDialogOpen({
        ...CLOSED,
        hasConflict: true,
        hasUnsavedChanges: true,
      }),
    ).toBe(true);
    expect(isExternalChangeDialogOpen({ ...CLOSED, hasConflict: true })).toBe(
      false,
    );
  });
});

describe("isExternalChangeDialogOpen while open", () => {
  it("stays open after a conflict when the changes are undone", () => {
    expect(
      isExternalChangeDialogOpen({
        ...CLOSED,
        wasOpen: true,
        hasConflict: true,
      }),
    ).toBe(true);
    expect(
      isExternalChangeDialogOpen({
        ...CLOSED,
        wasOpen: true,
        decision: "reload",
      }),
    ).toBe(true);
  });

  it("stays open while a choice runs or after it fails", () => {
    expect(
      isExternalChangeDialogOpen({ ...CLOSED, isChoicePending: true }),
    ).toBe(true);
    expect(
      isExternalChangeDialogOpen({ ...CLOSED, hasChoiceFailed: true }),
    ).toBe(true);
  });

  it("closes once the choice is resolved", () => {
    expect(isExternalChangeDialogOpen({ ...CLOSED, wasOpen: true })).toBe(
      false,
    );
  });
});
