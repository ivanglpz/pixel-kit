import { describe, expect, it } from "vitest";
import type { ProjectRecord } from "./ports/records";
import { toProjectResponse, toProjectSummary } from "./projectResponse";

const RECORD: ProjectRecord = {
  id: "project-1",
  name: "Landing",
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
  createdAt: null,
  updatedAt: null,
};

describe("project responses", () => {
  it("send the cover page in the summary", () => {
    expect(toProjectSummary(RECORD).coverPageId).toBe("page-2");
  });

  it("send the cover page in the full response", () => {
    expect(toProjectResponse(RECORD).coverPageId).toBe("page-2");
  });

  it("send null when the cover is automatic", () => {
    expect(
      toProjectSummary({ ...RECORD, coverPageId: null }).coverPageId,
    ).toBeNull();
  });
});
