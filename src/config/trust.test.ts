import { describe, expect, it } from "vitest";
import {
  buildSecurityTxt,
  SECURITY_CONTACT_PATH,
  SECURITY_TXT_PATH,
} from "./trust";

const INPUT = {
  siteUrl: "https://pixel-kit.example.com",
  email: "security@example.com",
  now: new Date("2026-12-03T00:00:00.000Z"),
} as const;

describe("buildSecurityTxt", () => {
  it("lists the contact, the policy and the canonical address", () => {
    const lines = buildSecurityTxt(INPUT).split("\n");

    expect(lines).toContain("Contact: mailto:security@example.com");
    expect(lines).toContain(
      `Canonical: https://pixel-kit.example.com${SECURITY_TXT_PATH}`,
    );
    expect(lines).toContain(
      `Policy: https://pixel-kit.example.com${SECURITY_CONTACT_PATH}`,
    );
  });

  it("expires one year after now, in ISO format", () => {
    expect(buildSecurityTxt(INPUT)).toContain(
      "Expires: 2027-12-03T00:00:00.000Z",
    );
  });

  it("ends with a newline", () => {
    expect(buildSecurityTxt(INPUT).endsWith("\n")).toBe(true);
  });
});
