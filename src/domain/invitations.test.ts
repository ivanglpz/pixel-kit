import { describe, expect, it } from "vitest";
import { validateInvitation } from "./invitations";

describe("validateInvitation", () => {
  it("trims and lowercases the email", () => {
    expect(
      validateInvitation({ email: " Ana@Example.com ", role: "viewer" }),
    ).toEqual({ kind: "valid", email: "ana@example.com", role: "viewer" });
  });

  it.each(["ana.mail.com", "ana @example.com", "", 42, null])(
    "rejects %j as invalid-email",
    (email) => {
      expect(validateInvitation({ email, role: "editor" })).toEqual({
        kind: "invalid",
        reason: "invalid-email",
      });
    },
  );

  it.each(["owner", "member"])("rejects the role %s", (role) => {
    expect(validateInvitation({ email: "ana@example.com", role })).toEqual({
      kind: "invalid",
      reason: "role-not-allowed",
    });
  });

  it("defaults to editor without a role", () => {
    expect(
      validateInvitation({ email: "ana@example.com", role: undefined }),
    ).toEqual({ kind: "valid", email: "ana@example.com", role: "editor" });
  });
});
