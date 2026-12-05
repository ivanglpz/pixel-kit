import { describe, expect, it } from "vitest";
import { attempt, toastKeysFor } from "./useSaveOrganizationSettings";

const ok = { failed: false, value: null };
const failed = { failed: true, value: null };

describe("attempt", () => {
  it("keeps the value of a fulfilled request", async () => {
    expect(await attempt(Promise.resolve("saved"))).toEqual({
      failed: false,
      value: "saved",
    });
  });

  it("turns a rejected request into a failure instead of throwing", async () => {
    expect(await attempt(Promise.reject(new Error("boom")))).toEqual(failed);
  });
});

describe("toastKeysFor", () => {
  it("reports one success when every request that ran succeeded", () => {
    expect(toastKeysFor(ok, ok)).toEqual([
      { kind: "success", key: "organizationSettingsSaved" },
    ]);
  });

  it("names the gallery as failed when only the gallery request failed", () => {
    expect(toastKeysFor(ok, failed)).toEqual([
      { kind: "error", key: "organizationGalleryFailed" },
    ]);
  });

  it("names both when both failed", () => {
    expect(toastKeysFor(failed, failed)).toEqual([
      { kind: "error", key: "organizationNameFailed" },
      { kind: "error", key: "organizationGalleryFailed" },
    ]);
  });
});
