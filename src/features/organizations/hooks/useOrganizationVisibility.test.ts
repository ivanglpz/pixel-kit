import { describe, expect, it } from "vitest";
import { VisibilityUpdateError } from "@/features/organizations/services/organizations";
import {
  toAvailableAt,
  toVisibilityUpdateErrorKind,
} from "./useOrganizationVisibility";

const WAIT = "2026-12-14T10:00:00.000Z";

describe("toVisibilityUpdateErrorKind", () => {
  it("keeps the reason of a rejected update, including the cooldown", () => {
    expect(
      toVisibilityUpdateErrorKind(
        new VisibilityUpdateError("slug-cooldown", WAIT),
      ),
    ).toBe("slug-cooldown");
  });

  it("falls back to failed for unknown reasons and other errors", () => {
    expect(
      toVisibilityUpdateErrorKind(new VisibilityUpdateError(null, null)),
    ).toBe("failed");
    expect(toVisibilityUpdateErrorKind(new Error("network"))).toBe("failed");
    expect(toVisibilityUpdateErrorKind(null)).toBeNull();
  });
});

describe("toAvailableAt", () => {
  it("reads when the next slug change is allowed", () => {
    expect(
      toAvailableAt(new VisibilityUpdateError("slug-cooldown", WAIT)),
    ).toBe(WAIT);
    expect(toAvailableAt(new Error("network"))).toBeNull();
  });
});
