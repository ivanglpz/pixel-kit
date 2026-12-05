import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimFreeSlug, claimSlug } from "./shareSlugs";
import { ShareSlug } from "./schemas/shareSlugs";
import type { MongoSession } from "./session";

const OWNER = "665f1c2b9a1e4b0012345678";
const OTHER = "665f1c2b9a1e4b0012345679";

vi.mock("./schemas/shareSlugs", () => ({
  ShareSlug: { findOne: vi.fn(), find: vi.fn(), create: vi.fn() },
}));

const session = {} as MongoSession;

function leanReturns(value: unknown) {
  const chain = {
    session: () => chain,
    select: () => chain,
    lean: async () => value,
  };
  return chain;
}

describe("claimSlug", () => {
  beforeEach(() => vi.clearAllMocks());

  it("claims a free slug", async () => {
    vi.mocked(ShareSlug.findOne).mockReturnValue(leanReturns(null) as never);
    const input = {
      kind: "organization",
      scope: "",
      slug: "acme",
      targetId: OWNER,
    } as const;
    expect(await claimSlug(session, input)).toEqual({ kind: "claimed" });
    expect(ShareSlug.create).toHaveBeenCalledOnce();
  });

  it("reuses a slug the same target already holds", async () => {
    vi.mocked(ShareSlug.findOne).mockReturnValue(
      leanReturns({ targetId: { toString: () => OWNER } }) as never,
    );
    const input = {
      kind: "organization",
      scope: "",
      slug: "acme",
      targetId: OWNER,
    } as const;
    expect(await claimSlug(session, input)).toEqual({ kind: "reused" });
    expect(ShareSlug.create).not.toHaveBeenCalled();
  });

  it("refuses a slug that belongs to another target", async () => {
    vi.mocked(ShareSlug.findOne).mockReturnValue(
      leanReturns({ targetId: { toString: () => OTHER } }) as never,
    );
    const input = {
      kind: "organization",
      scope: "",
      slug: "acme",
      targetId: OWNER,
    } as const;
    expect(await claimSlug(session, input)).toEqual({ kind: "taken" });
  });
});

describe("claimFreeSlug", () => {
  beforeEach(() => vi.clearAllMocks());

  const free = async () => false;

  it("numbers the slug when the base is taken", async () => {
    vi.mocked(ShareSlug.find).mockReturnValue(
      leanReturns([{ slug: "acme" }]) as never,
    );
    vi.mocked(ShareSlug.findOne).mockReturnValue(leanReturns(null) as never);
    const slug = await claimFreeSlug(
      session,
      { kind: "organization", scope: "", slugBase: "acme", targetId: OWNER },
      free,
    );
    expect(slug).toBe("acme-2");
  });

  it("skips a candidate that another target claimed meanwhile", async () => {
    vi.mocked(ShareSlug.find).mockReturnValue(leanReturns([]) as never);
    vi.mocked(ShareSlug.findOne)
      .mockReturnValueOnce(
        leanReturns({ targetId: { toString: () => OTHER } }) as never,
      )
      .mockReturnValue(leanReturns(null) as never);
    const slug = await claimFreeSlug(
      session,
      { kind: "organization", scope: "", slugBase: "acme", targetId: OWNER },
      free,
    );
    expect(slug).toBe("acme-2");
  });

  it("skips a slug a row holds without a claim", async () => {
    vi.mocked(ShareSlug.find).mockReturnValue(leanReturns([]) as never);
    vi.mocked(ShareSlug.findOne).mockReturnValue(leanReturns(null) as never);
    const slug = await claimFreeSlug(
      session,
      { kind: "organization", scope: "", slugBase: "acme", targetId: OWNER },
      async (candidate) => candidate === "acme",
    );
    expect(slug).toBe("acme-2");
  });
});

describe("claimFreeSlug with long names", () => {
  beforeEach(() => vi.clearAllMocks());

  const free = async () => false;

  it("looks up trimmed candidates of a long name", async () => {
    const base = "a".repeat(60);
    vi.mocked(ShareSlug.find).mockReturnValue(
      leanReturns([{ slug: `${"a".repeat(58)}-2` }, { slug: base }]) as never,
    );
    vi.mocked(ShareSlug.findOne).mockReturnValue(leanReturns(null) as never);
    const slug = await claimFreeSlug(
      session,
      { kind: "project", scope: OTHER, slugBase: base, targetId: OWNER },
      free,
    );
    expect(slug).toBe(`${"a".repeat(58)}-3`);
    const filter = JSON.stringify(vi.mocked(ShareSlug.find).mock.calls);
    expect(filter).toContain("a".repeat(54));
    expect(filter).not.toContain("a".repeat(55));
  });
});
