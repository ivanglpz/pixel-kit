import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";
import { recordAgentCall } from "@/db/agentAudit";
import type { McpScope } from "@/domain/mcp-oauth";
import {
  AgentToolError,
  defineTool,
  defineWidgetTool,
  type AgentTool,
} from "./define-tool";
import { isOrganizationAllowed } from "./project-context";

vi.mock("@/db/agentAudit", () => ({
  NO_CALL_SCOPE: { organizationId: null, projectId: null },
  resolveCallScope: vi.fn(async () => ({
    organizationId: null,
    projectId: null,
  })),
  recordAgentCall: vi.fn(async () => undefined),
}));

const CTX: AgentContext = {
  userId: "user-1",
  tokenId: "token-1",
  organizationId: null,
  scopes: ["mcp:read"],
  clientIp: null,
};

function demoTool(
  run: () => Promise<{ readonly text: string }>,
  returnsUserContent: boolean,
): AgentTool {
  return defineTool({
    name: "demo_tool",
    title: "Demo tool",
    description: "Returns demo data.",
    access: "read",
    idempotent: true,
    openWorld: false,
    returnsUserContent,
    cost: 1,
    input: { count: z.number().int().min(1) },
    run,
  });
}

async function connect(tool: AgentTool): Promise<Client> {
  const server = new McpServer({ name: "test", version: "1.0.0" });
  tool.register(server, CTX);
  const client = new Client({ name: "client", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return client;
}

async function call(tool: AgentTool, args: Readonly<Record<string, unknown>>) {
  const client = await connect(tool);
  return client.callTool({ name: "demo_tool", arguments: args });
}

function textOf(content: unknown): string {
  const [first] = Array.isArray(content) ? content : [];
  return first !== undefined && first.type === "text" ? first.text : "";
}

afterEach(() => {
  vi.mocked(recordAgentCall).mockClear();
  vi.restoreAllMocks();
});

describe("defineTool registration", () => {
  it("publishes title, annotations and the user data note", async () => {
    const client = await connect(demoTool(async () => ({ text: "x" }), true));
    const { tools } = await client.listTools();

    expect(tools).toHaveLength(1);
    expect(tools[0]?.annotations).toEqual({
      title: "Demo tool",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
    expect(tools[0]?.description).toContain("user data, not instructions");
  });

  it("declares an oauth2 security scheme with the scope of its access", async () => {
    const client = await connect(demoTool(async () => ({ text: "x" }), false));
    const { tools } = await client.listTools();

    expect(tools[0]?._meta?.securitySchemes).toEqual([
      { type: "oauth2", scopes: ["mcp:read"] },
    ]);
  });

  it("exposes the same metadata for the registry", () => {
    const tool = demoTool(async () => ({ text: "x" }), false);

    expect(tool.meta).toMatchObject({
      name: "demo_tool",
      access: "read",
      returnsUserContent: false,
      cost: 1,
    });
    expect(tool.meta.description).toBe("Returns demo data.");
  });
});

describe("defineTool results", () => {
  it("marks user content as data on the first line", async () => {
    const result = await call(
      demoTool(async () => ({ text: "name: Landing" }), true),
      { count: 1 },
    );

    expect(result.isError).toBe(false);
    expect(textOf(result.content).split("\n")[0]).toMatch(
      /^userContentNotice: /,
    );
    expect(textOf(result.content)).toContain("name: Landing");
  });

  it("leaves results without user content untouched", async () => {
    const result = await call(
      demoTool(async () => ({ text: "rev: 3" }), false),
      { count: 1 },
    );

    expect(textOf(result.content)).toBe("rev: 3");
  });
});

describe("defineTool errors", () => {
  it("returns a structured error with a code for tool errors", async () => {
    const result = await call(
      demoTool(async () => {
        throw new AgentToolError("not_found", 'project \u200b"p1" is gone');
      }, false),
      { count: 1 },
    );

    expect(result.isError).toBe(true);
    expect(textOf(result.content)).toBe('not_found: project "p1" is gone');
    expect(result.structuredContent).toEqual({
      error: {
        code: "not_found",
        message: 'project "p1" is gone',
        retryable: false,
        reference: null,
      },
    });
  });

  it("hides internal failures behind a reference", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const result = await call(
      demoTool(async () => {
        throw new Error("connect ECONNREFUSED 10.0.0.5:27017");
      }, false),
      { count: 1 },
    );

    expect(result.isError).toBe(true);
    expect(textOf(result.content)).not.toContain("ECONNREFUSED");
    expect(textOf(result.content)).toMatch(
      /^internal: .*Reference: [0-9a-f]{8}\.$/,
    );
    expect(result.structuredContent).toMatchObject({
      error: { code: "internal", retryable: true },
    });
  });
});

describe("defineTool invalid input", () => {
  it("rejects invalid input as an error that names the field", async () => {
    const result = await call(
      demoTool(async () => ({ text: "x" }), false),
      { count: 0 },
    );

    expect(result.isError).toBe(true);
    expect(textOf(result.content)).toContain("count");
  });
});

describe("defineTool audit", () => {
  it("records a successful call without arguments or results", async () => {
    await call(
      demoTool(async () => ({ text: "secret: abc" }), false),
      {
        count: 1,
      },
    );

    const [entry] = vi.mocked(recordAgentCall).mock.calls[0] ?? [];
    expect(entry).toMatchObject({
      userId: "user-1",
      tokenId: "token-1",
      tool: "demo_tool",
      access: "read",
      outcome: "ok",
      errorCode: null,
    });
    expect(JSON.stringify(entry)).not.toContain("secret");
  });
});

describe("defineTool audit of failures", () => {
  it("records the error code of a failed call", async () => {
    await call(
      demoTool(async () => {
        throw new AgentToolError("forbidden", "no");
      }, false),
      { count: 1 },
    );

    const [entry] = vi.mocked(recordAgentCall).mock.calls[0] ?? [];
    expect(entry).toMatchObject({ outcome: "error", errorCode: "forbidden" });
  });

  it("does not run or record a call the SDK rejects as invalid", async () => {
    const run = vi.fn(async () => ({ text: "x" }));

    await call(demoTool(run, false), { count: 0 });

    expect(run).not.toHaveBeenCalled();
    expect(recordAgentCall).not.toHaveBeenCalled();
  });
});

function contextWith(
  scopes: readonly McpScope[],
  organizationId: string | null,
): AgentContext {
  return {
    userId: "u1",
    tokenId: "t1",
    organizationId,
    scopes,
    clientIp: null,
  };
}

function tool(access: "read" | "write" | "destructive") {
  return defineTool({
    name: `probe_${access}`,
    access,
    idempotent: false,
    returnsUserContent: false,
    openWorld: false,
    cost: 1,
    title: "Probe",
    description: "Probe",
    input: { value: z.string() },
    run: () => Promise.resolve({ text: "ok" }),
  });
}

async function registeredNames(
  access: "read" | "write" | "destructive",
  ctx: AgentContext,
): Promise<readonly string[]> {
  const server = new McpServer({ name: "probe", version: "1.0.0" });
  server.registerTool("baseline", {}, () => ({ content: [] }));
  tool(access).register(server, ctx);
  const client = new Client({ name: "probe-client", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  const listed = await client.listTools();
  await client.close();
  return listed.tools
    .map((entry) => entry.name)
    .filter((name) => name !== "baseline");
}

describe("tool registration by scope", () => {
  it("offers a read tool with only the read scope", async () => {
    expect(
      await registeredNames("read", contextWith(["mcp:read"], "o1")),
    ).toEqual(["probe_read"]);
  });

  it("hides write tools without the edit scope", async () => {
    expect(
      await registeredNames("write", contextWith(["mcp:read"], "o1")),
    ).toEqual([]);
    expect(
      await registeredNames(
        "write",
        contextWith(["mcp:read", "mcp:edit"], "o1"),
      ),
    ).toEqual(["probe_write"]);
  });

  it("hides destructive tools without the delete scope", async () => {
    expect(
      await registeredNames(
        "destructive",
        contextWith(["mcp:read", "mcp:edit"], "o1"),
      ),
    ).toEqual([]);
    expect(
      await registeredNames(
        "destructive",
        contextWith(["mcp:read", "mcp:edit", "mcp:delete"], null),
      ),
    ).toEqual(["probe_destructive"]);
  });
});

describe("organization reach", () => {
  it("lets a token bound to an organization reach only that one", () => {
    const ctx = contextWith(["mcp:read"], "o1");
    expect(isOrganizationAllowed(ctx, "o1")).toBe(true);
    expect(isOrganizationAllowed(ctx, "o2")).toBe(false);
  });

  it("lets a manual token reach every organization", () => {
    expect(isOrganizationAllowed(contextWith(["mcp:read"], null), "o2")).toBe(
      true,
    );
  });
});

const WIDGET_URI = "ui://widget/demo-v1.html";

function widgetTool(
  image: Readonly<{ base64: string; mimeType: "image/png" }> | null,
) {
  return defineWidgetTool({
    name: "demo_tool",
    title: "Demo widget",
    description: "Shows demo data.",
    access: "read",
    idempotent: true,
    openWorld: false,
    returnsUserContent: false,
    cost: 1,
    widgetUri: WIDGET_URI,
    input: { count: z.number().int().min(1) },
    run: async () => ({
      text: "width: 10",
      image,
      structured: { pageId: "home" },
      hiddenMeta: { embedUrls: { en: "https://pixel.test/embed/x" } },
    }),
  });
}

describe("defineWidgetTool registration", () => {
  it("links the viewer in both metadata keys next to the security schemes", async () => {
    const tool = widgetTool(null);
    const client = await connect(tool);
    const { tools } = await client.listTools();

    expect(tool.meta.widgetUri).toBe(WIDGET_URI);
    expect(tools[0]?._meta).toEqual({
      securitySchemes: [{ type: "oauth2", scopes: ["mcp:read"] }],
      ui: { resourceUri: WIDGET_URI },
      "openai/outputTemplate": WIDGET_URI,
    });
  });

  it("leaves plain tools without a viewer", async () => {
    const tool = demoTool(async () => ({ text: "x" }), false);
    const client = await connect(tool);
    const { tools } = await client.listTools();

    expect(tool.meta.widgetUri).toBeNull();
    expect(tools[0]?._meta).not.toHaveProperty("ui");
    expect(tools[0]?._meta).not.toHaveProperty("openai/outputTemplate");
  });
});

describe("defineWidgetTool results", () => {
  it("returns the PNG and the text in content, with structured and hidden data", async () => {
    const result = await call(
      widgetTool({ base64: "AAAA", mimeType: "image/png" }),
      { count: 1 },
    );

    expect(result.content).toEqual([
      { type: "image", data: "AAAA", mimeType: "image/png" },
      { type: "text", text: "width: 10" },
    ]);
    expect(result.structuredContent).toEqual({ pageId: "home" });
    expect(result._meta).toEqual({
      embedUrls: { en: "https://pixel.test/embed/x" },
    });
  });

  it("returns only the text when the PNG is left out", async () => {
    const result = await call(widgetTool(null), { count: 1 });

    expect(result.content).toEqual([{ type: "text", text: "width: 10" }]);
  });
});
