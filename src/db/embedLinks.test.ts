import { afterEach, describe, expect, it, vi } from "vitest";
import { EMBED_LINK_TTL_SECONDS } from "@/config/embed";
import { issueEmbedLink, planEmbedLink, readEmbedToken } from "./embedLinks";

vi.mock("@/config/env", () => ({ jwtSecret: () => "test-secret" }));

const START = new Date("2026-12-06T12:00:00Z");
const PROJECT_ID = "0123456789abcdef01234567";

afterEach(() => {
  vi.useRealTimers();
});

describe("issueEmbedLink and readEmbedToken", () => {
  it("signs a link that reads back to the same project and page", () => {
    vi.useFakeTimers({ now: START });

    const link = issueEmbedLink(PROJECT_ID, "page-1");
    const read = readEmbedToken(link.token);

    expect(read.kind).toBe("valid");
    expect(read.kind === "valid" ? read.scope : null).toMatchObject({
      projectId: PROJECT_ID,
      pageId: "page-1",
    });
    expect(link.expiresAt).toBe(
      START.getTime() + EMBED_LINK_TTL_SECONDS * 1000,
    );
  });

  it("expires after the lifetime", () => {
    vi.useFakeTimers({ now: START });
    const link = issueEmbedLink(PROJECT_ID, "page-1");

    vi.setSystemTime(link.expiresAt + 1000);

    expect(readEmbedToken(link.token).kind).toBe("expired");
  });
});

describe("planEmbedLink", () => {
  it("is invalid without a token or with a broken one", () => {
    expect(planEmbedLink(null)).toEqual({ kind: "invalid" });
    expect(planEmbedLink("garbage")).toEqual({ kind: "invalid" });
  });

  it("is ready for a live link and expired after the lifetime", () => {
    vi.useFakeTimers({ now: START });
    const link = issueEmbedLink(PROJECT_ID, "page-1");

    expect(planEmbedLink(link.token)).toEqual({
      kind: "ready",
      token: link.token,
    });

    vi.setSystemTime(link.expiresAt + 1000);

    expect(planEmbedLink(link.token)).toEqual({ kind: "expired" });
  });
});
