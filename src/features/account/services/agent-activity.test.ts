import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/axios";
import { fetchAgentActivity } from "./agent-activity";

vi.mock("@/services/axios", () => ({ api: { get: vi.fn() } }));

const ENTRY = {
  id: "e1",
  tool: "get_project",
  toolTitle: "Get project",
  access: "read",
  outcome: "ok",
  errorCode: null,
  organizationName: "Acme",
  projectName: null,
  durationMs: 12,
  createdAt: "2026-12-01T10:00:00.000Z",
};

function respondWith(data: unknown): void {
  vi.mocked(api.get).mockResolvedValue({ data });
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("fetchAgentActivity", () => {
  it("asks for the first page without a cursor", async () => {
    respondWith({ data: { entries: [ENTRY], nextCursor: "e1" } });
    const signal = new AbortController().signal;

    const page = await fetchAgentActivity(null, signal);

    expect(vi.mocked(api.get).mock.calls[0]?.[1]).toMatchObject({
      params: {},
      signal,
    });
    expect(page).toEqual({ entries: [ENTRY], nextCursor: "e1" });
  });

  it("sends the cursor of the next page", async () => {
    respondWith({ data: { entries: [], nextCursor: null } });

    await fetchAgentActivity("e1", new AbortController().signal);

    expect(vi.mocked(api.get).mock.calls[0]?.[1]).toMatchObject({
      params: { cursor: "e1" },
    });
  });

  it("rejects a response with an unexpected shape", async () => {
    respondWith({ data: { entries: [{ ...ENTRY, access: "root" }] } });

    await expect(
      fetchAgentActivity(null, new AbortController().signal),
    ).rejects.toThrow("unexpected shape");
  });

  it("rejects a body without data", async () => {
    respondWith("oops");

    await expect(
      fetchAgentActivity(null, new AbortController().signal),
    ).rejects.toThrow("unexpected shape");
  });
});
