import { describe, expect, it } from "vitest";
import type { AgentContext } from "@/db/accessTokens";
import type { McpScope } from "@/domain/mcp-oauth";
import { requireDeletePermissionFor } from "./nodes";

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
