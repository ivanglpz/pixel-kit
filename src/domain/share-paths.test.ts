import { describe, expect, it } from "vitest";
import {
  organizationSharePath,
  projectSharePathOf,
  toProjectShareLink,
} from "./share-paths";

describe("share paths", () => {
  it("builds the organization and project urls", () => {
    expect(organizationSharePath("drafs")).toBe("/o/drafs");
    expect(
      projectSharePathOf({
        kind: "slug",
        organizationSlug: "drafs",
        projectSlug: "kawaicoffe",
      }),
    ).toBe("/o/drafs/project/kawaicoffe");
  });

  it("falls back to the id url while a slug is missing", () => {
    const link = toProjectShareLink({
      projectId: "665f1c2b9a1e4b0012345678",
      projectSlug: null,
      organizationSlug: "drafs",
    });
    expect(projectSharePathOf(link)).toBe("/project/665f1c2b9a1e4b0012345678");
  });
});
