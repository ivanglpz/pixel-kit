import { describe, expect, it } from "vitest";
import {
  checkConfirmation,
  confirmationCodeFor,
  confirmationHint,
  type ConfirmationTarget,
} from "./confirmation";

const TARGET: ConfirmationTarget = {
  tokenId: "token-1",
  tool: "delete_project",
  targetId: "project-1",
  state: "7:Landing",
};

describe("confirmationCodeFor", () => {
  it("returns the same short code for the same target and state", () => {
    const code = confirmationCodeFor(TARGET);

    expect(code).toBe(confirmationCodeFor({ ...TARGET }));
    expect(code).toMatch(/^[0-9a-f]{16}$/);
  });

  it("changes when the state, the target, the tool or the token changes", () => {
    const code = confirmationCodeFor(TARGET);
    const others = [
      confirmationCodeFor({ ...TARGET, state: "8:Landing" }),
      confirmationCodeFor({ ...TARGET, targetId: "project-2" }),
      confirmationCodeFor({ ...TARGET, tool: "delete_page" }),
      confirmationCodeFor({ ...TARGET, tokenId: "token-2" }),
    ];

    expect(others.filter((other) => other === code)).toEqual([]);
  });

  it("does not confuse fields that concatenate to the same text", () => {
    const first = confirmationCodeFor({
      ...TARGET,
      targetId: "a",
      state: "bc",
    });
    const second = confirmationCodeFor({
      ...TARGET,
      targetId: "ab",
      state: "c",
    });

    expect(first).not.toBe(second);
  });
});

describe("checkConfirmation", () => {
  const expected = confirmationCodeFor(TARGET);

  it("asks for a preview and never deletes when confirm is missing", () => {
    expect(checkConfirmation(null, expected)).toBe("preview");
  });

  it("confirms only the exact code", () => {
    expect(checkConfirmation(expected, expected)).toBe("confirmed");
    expect(checkConfirmation("Landing", expected)).toBe("mismatch");
    expect(checkConfirmation("", expected)).toBe("mismatch");
  });

  it("rejects a code made for an older state", () => {
    const stale = confirmationCodeFor({ ...TARGET, state: "6:Landing" });

    expect(checkConfirmation(stale, expected)).toBe("mismatch");
  });
});

describe("confirmationHint", () => {
  it("names the tool and the code to send back", () => {
    expect(confirmationHint("delete_page", "abc123")).toContain(
      'call delete_page again with the same arguments and confirm "abc123"',
    );
  });
});
