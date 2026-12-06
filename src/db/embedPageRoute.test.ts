import type { NextApiRequest, NextApiResponse } from "next";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readEmbedToken } from "./embedLinks";
import { findEmbedPage } from "./embedPages";
import { embedPageRoute as handler } from "./embedPageRoute";

vi.mock("./embedLinks", () => ({ readEmbedToken: vi.fn() }));
vi.mock("./embedPages", () => ({ findEmbedPage: vi.fn() }));
vi.mock("@/utils/report-error", () => ({ reportError: vi.fn() }));

function reply() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const setHeader = vi.fn();
  return { json, status, setHeader };
}

async function get(token: unknown) {
  const res = reply();
  await handler(
    { method: "GET", query: { token } } as unknown as NextApiRequest,
    res as unknown as NextApiResponse,
  );
  return res;
}

beforeEach(() => {
  vi.mocked(readEmbedToken).mockReset();
  vi.mocked(findEmbedPage).mockReset();
});

describe("GET /api/embed/[token]", () => {
  it("is never cached", async () => {
    vi.mocked(readEmbedToken).mockReturnValue({ kind: "invalid" });

    const res = await get("t");

    expect(res.setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      expect.stringContaining("no-store"),
    );
  });

  it("answers 404 for a missing or invalid token and 410 for an expired one", async () => {
    expect((await get(undefined)).status).toHaveBeenCalledWith(404);

    vi.mocked(readEmbedToken).mockReturnValue({ kind: "invalid" });
    expect((await get("t")).status).toHaveBeenCalledWith(404);

    vi.mocked(readEmbedToken).mockReturnValue({ kind: "expired" });
    expect((await get("t")).status).toHaveBeenCalledWith(410);
  });
});

describe("GET /api/embed/[token] page reads", () => {
  it("maps the page read to its status", async () => {
    vi.mocked(readEmbedToken).mockReturnValue({
      kind: "valid",
      scope: { projectId: "p", pageId: "g" },
    } as never);

    vi.mocked(findEmbedPage).mockResolvedValue({ kind: "not-found" });
    expect((await get("t")).status).toHaveBeenCalledWith(404);

    vi.mocked(findEmbedPage).mockResolvedValue({ kind: "unreadable" });
    expect((await get("t")).status).toHaveBeenCalledWith(500);

    vi.mocked(findEmbedPage).mockResolvedValue({ kind: "unstable" });
    const unstable = await get("t");
    expect(unstable.status).toHaveBeenCalledWith(503);
    expect(unstable.setHeader).toHaveBeenCalledWith("Retry-After", "1");
  });

  it("returns the revision and the document", async () => {
    vi.mocked(readEmbedToken).mockReturnValue({
      kind: "valid",
      scope: { projectId: "p", pageId: "g" },
    } as never);
    vi.mocked(findEmbedPage).mockResolvedValue({
      kind: "ok",
      page: { rev: 4, document: { pages: [] } },
    } as never);

    const res = await get("t");

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      data: { rev: 4, document: { pages: [] } },
    });
  });
});
