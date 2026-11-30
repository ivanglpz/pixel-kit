import { describe, expect, it } from "vitest";
import { resolveGuestSource } from "@/editor/utils/guestSource";

const PROJECT_ID = "65f1a2b3c4d5e6f7a8b9c0d1";

describe("resolveGuestSource", () => {
  it("returns remix for a valid ObjectId", () => {
    expect(resolveGuestSource(PROJECT_ID)).toEqual({
      kind: "remix",
      projectId: PROJECT_ID,
    });
  });

  it("returns the template for an invalid id, an array or nothing", () => {
    expect(resolveGuestSource("not-an-id")).toEqual({ kind: "template" });
    expect(resolveGuestSource([PROJECT_ID])).toEqual({ kind: "template" });
    expect(resolveGuestSource(undefined)).toEqual({ kind: "template" });
  });
});
