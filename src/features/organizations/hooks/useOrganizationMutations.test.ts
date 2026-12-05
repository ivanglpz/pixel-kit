import { describe, expect, it } from "vitest";
import { OrganizationNameRejectedError } from "@/features/organizations/services/organizations";
import { toCreateOrganizationErrorKind } from "./useOrganizationMutations";

describe("toCreateOrganizationErrorKind", () => {
  it("flags a rejected name so the field can show its message", () => {
    expect(
      toCreateOrganizationErrorKind(new OrganizationNameRejectedError()),
    ).toBe("invalid-name");
  });

  it("falls back to failed for other errors and none for success", () => {
    expect(toCreateOrganizationErrorKind(new Error("network"))).toBe("failed");
    expect(toCreateOrganizationErrorKind(null)).toBeNull();
  });
});
