import { describe, expect, it } from "vitest";
import type { MemberRef, OrganizationRole } from "./organization-permissions";
import {
  canDeleteProjectsByAgent,
  canManageMembers,
  canManageOrganizationSettings,
  canManageProjects,
  decideMemberRemoval,
  decideRoleChange,
  normalizeRole,
} from "./organization-permissions";

function member(userId: string, role: OrganizationRole): MemberRef {
  return { userId, role };
}

const OWNER = member("owner-id", "owner");
const ADMIN = member("admin-id", "admin");
const OTHER_ADMIN = member("other-admin-id", "admin");
const EDITOR = member("editor-id", "editor");
const VIEWER = member("viewer-id", "viewer");

describe("normalizeRole", () => {
  it.each(["owner", "admin", "editor", "viewer"])("keeps %s", (role) => {
    expect(normalizeRole(role)).toBe(role);
  });

  it("maps member to editor", () => {
    expect(normalizeRole("member")).toBe("editor");
  });

  it.each(["developer", "designer", "commenter"])(
    "maps %s to viewer",
    (role) => {
      expect(normalizeRole(role)).toBe("viewer");
    },
  );

  it.each(["superuser", "", null, undefined, 42])(
    "maps the unknown value %j to viewer",
    (role) => {
      expect(normalizeRole(role)).toBe("viewer");
    },
  );
});

describe("canManageProjects and canManageMembers", () => {
  it.each([
    ["owner", true, true],
    ["admin", true, true],
    ["editor", true, false],
    ["viewer", false, false],
  ] as const)(
    "%s manages projects: %s, members: %s",
    (role, projects, members) => {
      expect(canManageProjects(role)).toBe(projects);
      expect(canManageMembers(role)).toBe(members);
    },
  );

  it("denies both without a role", () => {
    expect(canManageProjects(null)).toBe(false);
    expect(canManageMembers(null)).toBe(false);
  });
});

describe("canManageOrganizationSettings", () => {
  it.each([
    ["owner", true],
    ["admin", true],
    ["editor", false],
    ["viewer", false],
  ] as const)("%s manages settings: %s", (role, expected) => {
    expect(canManageOrganizationSettings(role)).toBe(expected);
  });

  it("denies without a role", () => {
    expect(canManageOrganizationSettings(null)).toBe(false);
  });
});

describe("canDeleteProjectsByAgent", () => {
  it.each([
    ["owner", true],
    ["admin", true],
    ["editor", false],
    ["viewer", false],
  ] as const)("%s deletes projects through an agent: %s", (role, allowed) => {
    expect(canDeleteProjectsByAgent(role)).toBe(allowed);
  });

  it("denies without a role", () => {
    expect(canDeleteProjectsByAgent(null)).toBe(false);
  });
});

describe("decideRoleChange and decideMemberRemoval", () => {
  it("locks the owner", () => {
    expect(decideRoleChange(ADMIN, OWNER, "viewer")).toEqual({
      kind: "denied",
      reason: "owner-locked",
    });
    expect(decideMemberRemoval(ADMIN, OWNER)).toEqual({
      kind: "denied",
      reason: "owner-locked",
    });
  });

  it("denies acting on yourself", () => {
    expect(decideRoleChange(ADMIN, ADMIN, "viewer")).toEqual({
      kind: "denied",
      reason: "self",
    });
    expect(decideMemberRemoval(OWNER, OWNER)).toEqual({
      kind: "denied",
      reason: "self",
    });
  });

  it.each([EDITOR, VIEWER])("denies $role acting on others", (actor) => {
    expect(decideRoleChange(actor, OTHER_ADMIN, "viewer")).toEqual({
      kind: "denied",
      reason: "not-manager",
    });
    expect(decideMemberRemoval(actor, OTHER_ADMIN)).toEqual({
      kind: "denied",
      reason: "not-manager",
    });
  });

});

describe("decideRoleChange and decideMemberRemoval roles", () => {
  it.each(["owner", "member", "superuser"])(
    "denies giving the role %s",
    (role) => {
      expect(decideRoleChange(OWNER, EDITOR, role)).toEqual({
        kind: "denied",
        reason: "role-not-allowed",
      });
    },
  );

  it("lets an admin change another admin to viewer", () => {
    expect(decideRoleChange(ADMIN, OTHER_ADMIN, "viewer")).toEqual({
      kind: "allowed",
      role: "viewer",
    });
  });

  it("lets an admin remove another admin", () => {
    expect(decideMemberRemoval(ADMIN, OTHER_ADMIN)).toEqual({
      kind: "allowed",
    });
  });
});
