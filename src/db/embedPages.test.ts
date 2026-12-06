import { beforeEach, describe, expect, it, vi } from "vitest";
import { signEmbedToken, verifyEmbedToken } from "./embedLinkCodec";
import { findEmbedPage } from "./embedPages";
import { findProjectPage, readProjectRevision } from "./projectPages";

vi.mock("./projectPages", () => ({
  findProjectPage: vi.fn(),
  readProjectRevision: vi.fn(),
}));

const KEY = new Uint8Array(32).fill(7);
const NOW = Date.UTC(2026, 11, 6);
const PROJECT_ID = "0123456789abcdef01234567";

function scopeFor(projectId: string) {
  const { token } = signEmbedToken(
    { projectId, pageId: "page-1" },
    { key: KEY, now: NOW, ttlSeconds: 900 },
  );
  const read = verifyEmbedToken(token, { key: KEY, now: NOW });
  if (read.kind !== "valid") throw new Error("the token must be valid");
  return read.scope;
}

beforeEach(() => {
  vi.mocked(findProjectPage).mockReset();
  vi.mocked(readProjectRevision).mockReset();
});

describe("findEmbedPage", () => {
  it("is not found for an id that is not an entity id", async () => {
    expect(await findEmbedPage(scopeFor("not-an-id"))).toEqual({
      kind: "not-found",
    });
    expect(readProjectRevision).not.toHaveBeenCalled();
  });

  it("is not found when the project is gone", async () => {
    vi.mocked(readProjectRevision).mockResolvedValue(null);

    expect(await findEmbedPage(scopeFor(PROJECT_ID))).toEqual({
      kind: "not-found",
    });
  });

  it("reads the private page at the current revision", async () => {
    vi.mocked(readProjectRevision).mockResolvedValue({ rev: 3 } as never);
    vi.mocked(findProjectPage).mockResolvedValue({ kind: "ok" } as never);

    expect(await findEmbedPage(scopeFor(PROJECT_ID))).toEqual({ kind: "ok" });
    expect(vi.mocked(findProjectPage).mock.calls[0]?.slice(0, 4)).toEqual([
      "private",
      PROJECT_ID,
      "page-1",
      3,
    ]);
  });

  it("retries once when the project moved and then gives up", async () => {
    vi.mocked(readProjectRevision).mockResolvedValue({ rev: 3 } as never);
    vi.mocked(findProjectPage)
      .mockResolvedValueOnce({ kind: "moved", rev: 4 } as never)
      .mockResolvedValueOnce({ kind: "ok" } as never);

    expect(await findEmbedPage(scopeFor(PROJECT_ID))).toEqual({ kind: "ok" });

    vi.mocked(findProjectPage).mockReset();
    vi.mocked(findProjectPage).mockResolvedValue({
      kind: "moved",
      rev: 5,
    } as never);

    expect(await findEmbedPage(scopeFor(PROJECT_ID))).toEqual({
      kind: "unstable",
    });
  });
});
