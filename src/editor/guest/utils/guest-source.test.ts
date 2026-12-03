import { describe, expect, it } from "vitest";
import { guestSessionId, resolveGuestRoute } from "./guest-source";

const REMIX_ID = "65f1a2b3c4d5e6f7a8b9c0d1";
const GUEST_ID = "3f6c1a52-8d4b-4c1e-9a7f-2b5d6e8f0a13";

describe("resolveGuestRoute", () => {
  it("opens the local project for ?project=<uuid>", () => {
    expect(resolveGuestRoute(GUEST_ID, undefined, undefined)).toEqual({
      kind: "project",
      projectId: GUEST_ID,
      entry: "direct",
    });
  });

  it("creates a new local project for ?remix=<id>", () => {
    expect(resolveGuestRoute(undefined, REMIX_ID, undefined)).toEqual({
      kind: "create",
      source: { kind: "remix", projectId: REMIX_ID },
      entry: "direct",
    });
  });

  it("keeps the gallery entry on the copy and on the opened project", () => {
    expect(resolveGuestRoute(undefined, REMIX_ID, "gallery")).toEqual({
      kind: "create",
      source: { kind: "remix", projectId: REMIX_ID },
      entry: "gallery",
    });
    expect(resolveGuestRoute(GUEST_ID, undefined, "gallery")).toEqual({
      kind: "project",
      projectId: GUEST_ID,
      entry: "gallery",
    });
  });
});

describe("resolveGuestRoute fallback", () => {
  it("shows the list for nothing or an invalid id", () => {
    expect(resolveGuestRoute(undefined, undefined, undefined)).toEqual({
      kind: "list",
    });
    expect(resolveGuestRoute("not-a-uuid", undefined, "gallery")).toEqual({
      kind: "list",
    });
    expect(resolveGuestRoute([GUEST_ID], ["x"], undefined)).toEqual({
      kind: "list",
    });
    expect(resolveGuestRoute(undefined, "not-an-id", undefined)).toEqual({
      kind: "list",
    });
  });
});

describe("guestSessionId", () => {
  it("prefixes the id so it never collides with a cloud project", () => {
    expect(guestSessionId(GUEST_ID)).toBe(`guest:${GUEST_ID}`);
  });
});
