import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentContext } from "@/db/accessTokens";
import { rasterizePage } from "@/editor/server-raster";
import { MAX_WIDGET_PAGES, showDesignTool } from "./show-design";

vi.mock("@/db/agentAudit", () => ({
  NO_CALL_SCOPE: { organizationId: null, projectId: null },
  resolveCallScope: vi.fn(async () => ({
    organizationId: null,
    projectId: null,
  })),
  recordAgentCall: vi.fn(async () => undefined),
}));

vi.mock("@/db/embedLinks", () => ({
  issueEmbedLink: vi.fn(() => ({
    token: "v1.payload.signature",
    expiresAt: 1_900_000,
  })),
}));

vi.mock("@/editor/server-raster", () => ({
  freshComponentIndex: vi.fn(() => ({})),
  rasterizePage: vi.fn(),
}));

vi.mock("../project-context", () => ({
  requireProject: vi.fn(),
  requirePage: vi.fn(),
}));

const CTX: AgentContext = {
  userId: "user-1",
  tokenId: "token-1",
  organizationId: null,
  scopes: ["mcp:read"],
  clientIp: null,
};

function pagesOf(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `page-${index}`,
    name: `Page ${index}`,
  }));
}

async function arrange(pageCount: number) {
  const { requirePage, requireProject } = await import("../project-context");
  const pages = pagesOf(pageCount);
  vi.mocked(requireProject).mockResolvedValue({
    access: { projectId: "project-1" },
    doc: { pages },
    rev: 7,
    name: "Landing",
  } as never);
  vi.mocked(requirePage).mockReturnValue(pages[0] as never);
}

function rasterPng() {
  vi.mocked(rasterizePage).mockResolvedValue({
    kind: "png",
    png: Buffer.from("png"),
    width: 100,
    height: 50,
    bounds: { x: 0, y: 0, width: 100, height: 50 },
    warnings: [],
  } as never);
}

async function run() {
  const server = new McpServer({ name: "test", version: "1.0.0" });
  showDesignTool.register(server, CTX);
  const client = new Client({ name: "client", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return client.callTool({
    name: "show_design",
    arguments: { projectId: "project-1", pageId: "page-0" },
  });
}

beforeEach(() => {
  vi.mocked(rasterizePage).mockReset();
});

describe("show_design", () => {
  it("keeps the signed link only in the hidden metadata", async () => {
    await arrange(2);
    rasterPng();

    const result = await run();

    expect(JSON.stringify(result._meta)).toContain("v1.payload.signature");
    expect(JSON.stringify(result.structuredContent)).not.toContain(
      "v1.payload.signature",
    );
    expect(JSON.stringify(result.content)).not.toContain(
      "v1.payload.signature",
    );
    expect(result._meta).toMatchObject({ expiresAt: 1_900_000 });
  });

  it("returns the PNG fallback and the page data for the model", async () => {
    await arrange(2);
    rasterPng();

    const result = await run();

    expect(result.content).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "image" })]),
    );
    expect(result.structuredContent).toEqual({
      projectId: "project-1",
      projectName: "Landing",
      pageId: "page-0",
      rev: 7,
      pages: pagesOf(2),
      truncated: false,
    });
  });
});

describe("show_design limits", () => {
  it("lists at most the page limit and says it was cut", async () => {
    await arrange(MAX_WIDGET_PAGES + 5);
    rasterPng();

    const result = await run();
    const structured = result.structuredContent as {
      pages: unknown[];
      truncated: boolean;
    };

    expect(structured.pages).toHaveLength(MAX_WIDGET_PAGES);
    expect(structured.truncated).toBe(true);
  });

  it("reports not_found for a page without visible layers", async () => {
    await arrange(1);
    vi.mocked(rasterizePage).mockResolvedValue({ kind: "empty" } as never);

    const result = await run();

    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain("not_found");
  });

  it("is a read, idempotent, closed-world tool", () => {
    expect(showDesignTool.meta).toMatchObject({
      access: "read",
      idempotent: true,
      openWorld: false,
    });
  });
});
