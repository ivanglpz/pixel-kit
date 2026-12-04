import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { AgentContext } from "@/db/accessTokens";
import type { McpScope } from "@/domain/mcp-oauth";
import { defineTool } from "./define-tool";
import { isOrganizationAllowed } from "./project-context";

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
