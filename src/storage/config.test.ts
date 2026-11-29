import { describe, expect, it } from "vitest";
import { describeUnknownProvider, readStorageProviderId } from "./config";

describe("readStorageProviderId", () => {
  it("defaults to cloudinary when the variable is missing", () => {
    expect(readStorageProviderId(undefined)).toEqual({
      kind: "known",
      id: "cloudinary",
    });
  });

  it("reads cloudinary", () => {
    expect(readStorageProviderId("cloudinary")).toEqual({
      kind: "known",
      id: "cloudinary",
    });
  });

  it("reports an unknown provider instead of falling back", () => {
    expect(readStorageProviderId("s3")).toEqual({
      kind: "unknown",
      value: "s3",
    });
    expect(describeUnknownProvider("s3")).toBe(
      'Unknown STORAGE_PROVIDER "s3". Use one of: cloudinary.',
    );
  });
});
