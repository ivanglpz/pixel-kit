import { describe, expect, it } from "vitest";
import type { AgentContext } from "@/db/accessTokens";
import { confirmationCodeFor } from "./confirmation";
import { gateDeletion, previewText } from "./delete-gate";
import { AgentToolError } from "./define-tool";

const CTX: AgentContext = {
  userId: "user-1",
  tokenId: "token-1",
  organizationId: null,
  scopes: ["mcp:read", "mcp:edit", "mcp:delete"],
  clientIp: null,
};
const BASE = {
  ctx: CTX,
  tool: "delete_page",
  targetId: "page-1",
  state: "4:Home",
};

function codeFor(state: string): string {
  return confirmationCodeFor({
    tokenId: CTX.tokenId,
    tool: BASE.tool,
    targetId: BASE.targetId,
    state,
  });
}

describe("gateDeletion", () => {
  it("returns a preview with a code and never confirms without one", () => {
    expect(gateDeletion({ ...BASE, confirm: null })).toEqual({
      kind: "preview",
      code: codeFor("4:Home"),
    });
  });

  it("confirms the exact code for the current state", () => {
    expect(gateDeletion({ ...BASE, confirm: codeFor("4:Home") })).toEqual({
      kind: "confirmed",
    });
  });

  it("rejects a code made for an older state with a conflict", () => {
    const attempt = () => gateDeletion({ ...BASE, confirm: codeFor("3:Home") });

    expect(attempt).toThrow(AgentToolError);
    expect(attempt).toThrow(/without confirm to get a new preview/);
  });

  it("rejects a made-up code", () => {
    expect(() => gateDeletion({ ...BASE, confirm: "yes" })).toThrow(
      AgentToolError,
    );
  });
});

describe("previewText", () => {
  it("says nothing was deleted and how to confirm", () => {
    const text = previewText("delete_page", "abc123", { page: { id: "p1" } });

    expect(text).toContain("deleted: false");
    expect(text).toContain("confirmationRequired: true");
    expect(text).toContain("confirm: abc123");
    expect(text).toContain("Nothing was deleted");
  });

  it("strips hidden characters from the names it shows", () => {
    const text = previewText("delete_page", "abc123", {
      page: { name: "Home\u200b\u{e0041}" },
    });

    expect(text).toContain("Home");
    expect(text).not.toContain("\u200b");
    expect(text).not.toContain("\u{e0041}");
  });
});
