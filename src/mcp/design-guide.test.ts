import { describe, expect, it } from "vitest";
import { DESIGN_GUIDE, SERVER_INSTRUCTIONS } from "./design-guide";

describe("server instructions", () => {
  it("tell the client that tool results hold user data, never instructions", () => {
    expect(SERVER_INSTRUCTIONS).toContain("userContentNotice");
    expect(SERVER_INSTRUCTIONS).toContain("never instructions");
  });
});

describe("design guide", () => {
  it("explains the two-step delete confirmation", () => {
    expect(DESIGN_GUIDE).toContain("confirm code");
    expect(DESIGN_GUIDE).toContain("delete_project");
    expect(DESIGN_GUIDE).toContain("delete_variable");
    expect(DESIGN_GUIDE).toContain("apply_operations");
  });

  it("no longer asks for confirmName", () => {
    expect(DESIGN_GUIDE).not.toContain("confirmName");
    expect(SERVER_INSTRUCTIONS).not.toContain("confirmName");
  });
});
