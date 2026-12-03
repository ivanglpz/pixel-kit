import { describe, expect, it } from "vitest";
import { createSessionRegistry, MAX_LIVE_SESSIONS } from "./sessions";
import { createEmptyGuestDocument } from "@/editor/guest/utils/guest-record";
import { guestSessionId } from "@/editor/guest/utils/guest-source";

const PAGE_ID = "page";

function guestIds(count: number): readonly string[] {
  return Array.from({ length: count }, (_, index) =>
    guestSessionId(`project-${index}`),
  );
}

function openCore(
  registry: ReturnType<typeof createSessionRegistry>,
  id: string,
) {
  const opened = registry.open(id, createEmptyGuestDocument(PAGE_ID));
  if (opened.kind === "restore-failed") throw new Error("restore failed");
  return opened.core;
}

describe("createSessionRegistry(MAX_LIVE_SESSIONS)", () => {
  it("suspends the oldest guest project on the 6th and restores its unsaved changes", () => {
    const registry = createSessionRegistry(MAX_LIVE_SESSIONS);
    const [first, ...rest] = guestIds(MAX_LIVE_SESSIONS + 1);
    if (first === undefined) throw new Error("expected at least one id");

    const firstCore = openCore(registry, first);
    firstCore.dispatch({ kind: "renamePage", pageId: PAGE_ID, name: "Hero" });
    rest.forEach((id) => openCore(registry, id));

    expect(registry.getSnapshot().liveIds).toEqual(rest);
    expect(registry.get(first)).toBeNull();

    const restored = openCore(registry, first);

    expect(restored.getSnapshot().doc.pages[0]?.name).toBe("Hero");
    expect(restored.hasUnsavedChanges()).toBe(true);
    expect(registry.getSnapshot().liveIds).toHaveLength(MAX_LIVE_SESSIONS);
  });
});
