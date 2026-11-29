import { describe, expect, it } from "vitest";
import { parseLastOrganizationId } from "@/stores/lastOrganization";

describe("parseLastOrganizationId", () => {
  it("returns a stored organization id", () => {
    expect(parseLastOrganizationId("64b7f0c2a1b2c3d4e5f60718")).toBe(
      "64b7f0c2a1b2c3d4e5f60718",
    );
  });

  it.each([null, "", "not-an-object-id"])("returns null for %j", (raw) => {
    expect(parseLastOrganizationId(raw)).toBeNull();
  });
});
