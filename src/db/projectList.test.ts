import { describe, expect, it, vi } from "vitest";
import { listOrganizationProjects } from "./projectList";

vi.mock("./shareLinks", () => ({
  readOrganizationSlug: vi.fn(async () => "acme"),
}));
vi.mock("./projectResponse", () => ({
  toProjectResponse: vi.fn(
    (project: object, organizationSlug: string | null) => ({
      ...project,
      organizationSlug,
    }),
  ),
}));
vi.mock("./ports/database", () => ({
  getDatabase: vi.fn(async () => ({
    projects: { listByOrganization: vi.fn(async () => [{ id: "p1" }]) },
  })),
}));

describe("listOrganizationProjects", () => {
  it("sends every project with the organization slug", async () => {
    expect(await listOrganizationProjects("o1")).toEqual([
      { id: "p1", organizationSlug: "acme" },
    ]);
  });
});
