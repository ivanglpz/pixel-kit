import { describe, expect, it } from "vitest";
import type { OrganizationMember } from "./members";
import { describeInvitationExpiry, filterMembers } from "./members";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-11-28T12:00:00.000Z");

function member(fullName: string, email: string): OrganizationMember {
  return { userId: email, fullName, email, photoUrl: null, role: "editor" };
}

const MEMBERS = [
  member("Luis Pérez", "luis@acme.com"),
  member("Ana Ruiz", "ana@acme.com"),
];

function inDays(days: number): string {
  return new Date(NOW.getTime() + days * DAY_MS).toISOString();
}

describe("filterMembers", () => {
  it("finds by name without accents or case", () => {
    expect(filterMembers(MEMBERS, "PEREZ")).toEqual([MEMBERS[0]]);
  });

  it("finds by email", () => {
    expect(filterMembers(MEMBERS, "ana@")).toEqual([MEMBERS[1]]);
  });

  it("returns every member for an empty query", () => {
    expect(filterMembers(MEMBERS, "  ")).toBe(MEMBERS);
  });
});

describe("describeInvitationExpiry", () => {
  it("counts the days left", () => {
    expect(describeInvitationExpiry(inDays(5), NOW)).toBe("Expires in 5 days");
  });

  it("uses the singular for one day", () => {
    expect(describeInvitationExpiry(inDays(1), NOW)).toBe("Expires in 1 day");
  });

  it("marks an expired invitation", () => {
    expect(describeInvitationExpiry(inDays(-1), NOW)).toBe("Expired");
  });
});
