import { describe, expect, it } from "vitest";
import {
  AUTHOR_GITHUB_URL,
  AUTHOR_X_URL,
  ISSUES_URL,
  SELF_HOSTING_GUIDE_URL,
} from "./links";

describe("links", () => {
  it("keeps the repository links under one repository", () => {
    const repository = ISSUES_URL.replace(/\/issues$/, "");
    expect(SELF_HOSTING_GUIDE_URL).toBe(
      `${repository}/blob/main/SELF_HOSTING.md`,
    );
    expect(repository.startsWith(`${AUTHOR_GITHUB_URL}/`)).toBe(true);
  });

  it("uses secure URLs for every link", () => {
    [AUTHOR_GITHUB_URL, AUTHOR_X_URL, ISSUES_URL].forEach((url) => {
      expect(url.startsWith("https://")).toBe(true);
    });
  });
});
