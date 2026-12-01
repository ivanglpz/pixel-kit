import { describe, expect, it } from "vitest";
import { guestEntryParam, readGuestEntry } from "./guest-entry";

describe("readGuestEntry", () => {
  it("marks a visit that came from a public gallery", () => {
    expect(readGuestEntry("gallery")).toBe("gallery");
  });

  it("treats anything else as a direct visit", () => {
    expect(readGuestEntry(undefined)).toBe("direct");
    expect(readGuestEntry("x")).toBe("direct");
    expect(readGuestEntry(["gallery"])).toBe("direct");
  });
});

describe("guestEntryParam", () => {
  it("only writes the param for the gallery entry", () => {
    expect(guestEntryParam("gallery")).toBe("gallery");
    expect(guestEntryParam("direct")).toBeNull();
  });
});
