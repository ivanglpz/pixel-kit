import { describe, expect, it } from "vitest";
import {
  decodePublicGalleryCursor,
  encodePublicGalleryCursor,
} from "@/utils/publicGalleryCursor";

const ID = "65a1f0c2b3d4e5f601234567";

describe("public gallery cursor", () => {
  it("round-trips the last project of a page", () => {
    const cursor = encodePublicGalleryCursor({
      id: ID,
      updatedAt: "2026-11-29T10:00:00.000Z",
    });
    expect(decodePublicGalleryCursor(cursor)).toEqual({
      updatedAt: new Date("2026-11-29T10:00:00.000Z"),
      id: ID,
    });
  });

  it("has no cursor for a project without date", () => {
    expect(encodePublicGalleryCursor({ id: ID, updatedAt: null })).toBeNull();
  });

  it("rejects tampered cursors", () => {
    const rejected = [
      undefined,
      ["1.x"],
      "",
      "abc." + ID,
      "1." + ID + ".2",
      "1.{$gt:1}",
      "1.65A1F0C2B3D4E5F601234567",
    ];
    rejected.forEach((value) => {
      expect(decodePublicGalleryCursor(value)).toBeNull();
    });
  });
});
