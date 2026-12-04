import { describe, expect, it } from "vitest";
import type { OrganizationRecord } from "@/db/ports/records";
import { toSlugChange } from "./organizations";

const NOW = new Date("2026-12-04T10:00:00.000Z");

const current: OrganizationRecord = {
  id: "o1",
  name: "Acme",
  members: [],
  isPublic: true,
  slug: "acme",
  slugChangeCount: 1,
  slugChangedAt: null,
  description: null,
  websiteUrl: null,
};

describe("toSlugChange", () => {
  it("counts a change and stamps its time", () => {
    expect(toSlugChange(current, "acme-labs", NOW)).toEqual({
      fields: { slugChangeCount: 2, slugChangedAt: NOW },
    });
  });

  it("writes nothing when the slug stays the same", () => {
    expect(toSlugChange(current, "acme", NOW)).toEqual({ fields: {} });
  });

  it("does not count the first slug an organization gets", () => {
    expect(toSlugChange({ ...current, slug: null }, "acme", NOW)).toEqual({
      fields: {},
    });
  });
});
