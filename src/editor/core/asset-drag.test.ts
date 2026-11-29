import { describe, expect, it } from "vitest";
import {
  encodeAssetDrag,
  parseAssetDragPayload,
} from "@/editor/core/asset-drag";

const IMAGE = {
  src: "https://cdn.example.com/photo.png?v=1",
  width: 640,
  height: 480,
  name: "photo.png",
};

describe("encodeAssetDrag and parseAssetDragPayload", () => {
  it("round-trips an image reference", () => {
    expect(parseAssetDragPayload(encodeAssetDrag(IMAGE))).toEqual(IMAGE);
  });

  it("returns null for broken JSON", () => {
    expect(parseAssetDragPayload("{not json")).toBeNull();
  });

  it("returns null when a field is missing", () => {
    const withoutName = {
      src: IMAGE.src,
      width: IMAGE.width,
      height: IMAGE.height,
    };
    expect(parseAssetDragPayload(JSON.stringify(withoutName))).toBeNull();
    expect(
      parseAssetDragPayload(JSON.stringify({ ...IMAGE, src: "" })),
    ).toBeNull();
  });

  it("returns null for non-positive or non-numeric dimensions", () => {
    expect(
      parseAssetDragPayload(JSON.stringify({ ...IMAGE, width: 0 })),
    ).toBeNull();
    expect(
      parseAssetDragPayload(JSON.stringify({ ...IMAGE, height: -5 })),
    ).toBeNull();
    expect(
      parseAssetDragPayload(JSON.stringify({ ...IMAGE, width: "640" })),
    ).toBeNull();
  });

  it("returns null for payloads that are not objects", () => {
    expect(parseAssetDragPayload("null")).toBeNull();
    expect(parseAssetDragPayload("[]")).toBeNull();
  });
});
