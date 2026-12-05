import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { pageRowsToDocumentState } from "@/editor/bridge/pure-core";
import { patchProjectCaches } from "./project-cache";
import { PROJECT_QUERY_KEY, type ProjectDetail } from "./useProject";

const DETAIL: ProjectDetail = {
  summary: {
    _id: "project-1",
    name: "Landing",
    slug: null,
    organizationSlug: null,
    isPublic: false,
    organization: "org-1",
    rev: 1,
    coverPageId: null,
    prompt: "",
  },
  doc: pageRowsToDocumentState([], null),
  droppedCount: 0,
};

function seededClient(): QueryClient {
  const client = new QueryClient();
  client.setQueryData([PROJECT_QUERY_KEY, "project-1"], DETAIL);
  return client;
}

describe("patchProjectCaches", () => {
  it("stores the cover page in the project summary", () => {
    const client = seededClient();

    patchProjectCaches(client, "project-1", { coverPageId: "page-2" });

    expect(
      client.getQueryData<ProjectDetail>([PROJECT_QUERY_KEY, "project-1"])
        ?.summary.coverPageId,
    ).toBe("page-2");
  });

  it("keeps the rest of the summary", () => {
    const client = seededClient();

    patchProjectCaches(client, "project-1", { name: "Renamed" });

    expect(
      client.getQueryData<ProjectDetail>([PROJECT_QUERY_KEY, "project-1"])
        ?.summary,
    ).toEqual({ ...DETAIL.summary, name: "Renamed" });
  });
});
