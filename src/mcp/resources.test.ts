import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { describe, expect, it } from "vitest";
import { registerResources } from "./resources";
import { DESIGN_WIDGET_URI, WIDGET_MIME_TYPE } from "./widget/design-widget";

async function connect(): Promise<Client> {
  const server = new McpServer({ name: "test", version: "1.0.0" });
  registerResources(server);
  const client = new Client({ name: "client", version: "1.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return client;
}

describe("design viewer resource", () => {
  it("is listed with the widget mime type", async () => {
    const { resources } = await (await connect()).listResources();

    expect(
      resources.find((item) => item.uri === DESIGN_WIDGET_URI),
    ).toMatchObject({ mimeType: WIDGET_MIME_TYPE });
  });

  it("serves the HTML with the viewer metadata", async () => {
    const { contents } = await (
      await connect()
    ).readResource({ uri: DESIGN_WIDGET_URI });
    const [first] = contents;

    expect(first).toMatchObject({ mimeType: WIDGET_MIME_TYPE });
    expect(first !== undefined && "text" in first ? first.text : "").toContain(
      "<iframe",
    );
    expect(first?._meta).toHaveProperty("ui");
  });
});
