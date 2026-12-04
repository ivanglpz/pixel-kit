import { describe, expect, it } from "vitest";
import { toProjectPagesPayload } from "./project-document";

function body(summary: Readonly<Record<string, unknown>>) {
  return {
    data: { rev: 2, currentPageId: null, pages: [], summary },
  };
}

const SUMMARY = {
  _id: "project-1",
  name: "Landing",
  isPublic: true,
  organization: "org-1",
  rev: 2,
};

describe("toProjectPagesPayload cover page", () => {
  it("reads the cover page of the project", () => {
    const payload = toProjectPagesPayload(
      body({ ...SUMMARY, coverPageId: "page-2" }),
    );

    expect(payload.summary.coverPageId).toBe("page-2");
  });

  it("treats a missing cover page as automatic", () => {
    expect(toProjectPagesPayload(body(SUMMARY)).summary.coverPageId).toBeNull();
  });
});
