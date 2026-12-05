import { describe, expect, it } from "vitest";
import type { ProjectRecord } from "./ports/records";
import { toProjectResponse, toProjectSummary } from "./projectResponse";

const RECORD: ProjectRecord = {
  id: "project-1",
  name: "Landing",
  slug: "landing",
  organizationId: "org-1",
  createdById: "user-1",
  previewUrl: null,
  coverPageId: "page-2",
  version: 1,
  rev: 3,
  lastChangeId: null,
  storage: "nodes",
  schemaVersion: null,
  currentPageId: "page-1",
  mode: "DESIGN_MODE",
  isPublic: true,
  guestImportId: null,
  prompt: "Calm landing for a tea shop",
  createdAt: null,
  updatedAt: null,
};

describe("project responses", () => {
  it("send the cover page in the summary", () => {
    expect(toProjectSummary(RECORD, "acme").coverPageId).toBe("page-2");
  });

  it("send the cover page in the full response", () => {
    expect(toProjectResponse(RECORD, "acme").coverPageId).toBe("page-2");
  });

  it("send the project slug and the organization slug", () => {
    expect(toProjectSummary(RECORD, "acme")).toMatchObject({
      slug: "landing",
      organizationSlug: "acme",
    });
  });

  it("send null slugs for projects that have none yet", () => {
    expect(toProjectSummary({ ...RECORD, slug: null }, null)).toMatchObject({
      slug: null,
      organizationSlug: null,
    });
  });

  it("send null when the cover is automatic", () => {
    expect(
      toProjectSummary({ ...RECORD, coverPageId: null }, "acme").coverPageId,
    ).toBeNull();
  });
});
