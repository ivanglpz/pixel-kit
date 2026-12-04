import { describe, expect, it } from "vitest";
import type { AgentContext } from "@/db/accessTokens";
import type { McpScope } from "@/domain/mcp-oauth";
import {
  applyOperationsTool,
  getNodesTool,
  getPageTreeTool,
  requireDeletePermissionFor,
} from "./nodes";

const EXPECTED = [
  {
    tool: getPageTreeTool,
    name: "get_page_tree",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: getNodesTool,
    name: "get_nodes",
    access: "read",
    idempotent: true,
    returnsUserContent: true,
    openWorld: false,
  },
  {
    tool: applyOperationsTool,
    name: "apply_operations",
    access: "destructive",
    idempotent: false,
    returnsUserContent: true,
    openWorld: false,
  },
] as const;

describe("nodes tool metadata", () => {
  it("keeps name, access and hints", () => {
    const actual = EXPECTED.map((row) => ({
      name: row.tool.meta.name,
      access: row.tool.meta.access,
      idempotent: row.tool.meta.idempotent,
      returnsUserContent: row.tool.meta.returnsUserContent,
      openWorld: row.tool.meta.openWorld,
    }));

    expect(actual).toEqual(
      EXPECTED.map((row) => ({
        name: row.name,
        access: row.access,
        idempotent: row.idempotent,
        returnsUserContent: row.returnsUserContent,
        openWorld: row.openWorld,
      })),
    );
  });

  it("has a title and a description for the directories", () => {
    for (const row of EXPECTED) {
      expect(row.tool.meta.title.trim()).not.toBe("");
      expect(row.tool.meta.description.trim()).not.toBe("");
    }
  });

  it("explains the confirm code of its destructive paths", () => {
    const described = EXPECTED.filter((row) =>
      ["apply_operations"].includes(row.name),
    );

    expect(described.length).toBeGreaterThan(0);
    for (const row of described) {
      expect(row.tool.meta.description).toContain("confirm code");
    }
  });
});

function contextWith(scopes: readonly McpScope[]): AgentContext {
  return {
    userId: "u1",
    tokenId: "t1",
    organizationId: "o1",
    scopes,
    clientIp: null,
  };
}

const DELETE_OPERATION = { kind: "delete", targets: ["n1"] } as const;
const MOVE_OPERATION = {
  kind: "move",
  targets: ["n1"],
  dx: 1,
  dy: 1,
} as const;

describe("requireDeletePermissionFor", () => {
  it("refuses a batch that deletes without the delete scope", () => {
    expect(() =>
      requireDeletePermissionFor(contextWith(["mcp:read", "mcp:edit"]), [
        MOVE_OPERATION,
        DELETE_OPERATION,
      ]),
    ).toThrow(/delete permission/);
  });

  it("lets an edit-only connection apply batches without deletes", () => {
    expect(() =>
      requireDeletePermissionFor(contextWith(["mcp:read", "mcp:edit"]), [
        MOVE_OPERATION,
      ]),
    ).not.toThrow();
  });

  it("lets a connection with the delete scope delete", () => {
    expect(() =>
      requireDeletePermissionFor(
        contextWith(["mcp:read", "mcp:edit", "mcp:delete"]),
        [DELETE_OPERATION],
      ),
    ).not.toThrow();
  });
});
