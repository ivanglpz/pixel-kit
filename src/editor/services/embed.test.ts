import { afterEach, describe, expect, it, vi } from "vitest";
import { EmbedFetchError, fetchEmbedPage } from "./embed";

function respond(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
}

async function failureOf(status: number) {
  respond(status, { error: "x" });
  const error = await fetchEmbedPage("t", new AbortController().signal).catch(
    (caught: unknown) => caught,
  );
  return error instanceof EmbedFetchError ? error.failure : null;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchEmbedPage", () => {
  it("returns the revision and the document", async () => {
    respond(200, { data: { rev: 2, document: { pages: [] } } });

    expect(await fetchEmbedPage("t", new AbortController().signal)).toEqual({
      rev: 2,
      document: { pages: [] },
    });
  });

  it("maps 410 to expired, 404 to invalid and the rest to failed", async () => {
    expect(await failureOf(410)).toBe("expired");
    expect(await failureOf(404)).toBe("invalid");
    expect(await failureOf(503)).toBe("failed");
  });

  it("fails on a body with the wrong shape", async () => {
    respond(200, { data: { rev: "2" } });

    await expect(
      fetchEmbedPage("t", new AbortController().signal),
    ).rejects.toMatchObject({ failure: "failed" });
  });

  it("puts the token in the path, encoded", async () => {
    respond(200, { data: { rev: 1, document: null } });

    await fetchEmbedPage("a/b", new AbortController().signal);

    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe("/api/embed/a%2Fb");
  });
});
