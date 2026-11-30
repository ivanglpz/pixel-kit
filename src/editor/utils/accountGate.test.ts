import { describe, expect, it } from "vitest";
import { GATE_ACTIONS, gateReasonFor } from "@/editor/utils/accountGate";

describe("gateReasonFor", () => {
  it("asks for an account for export, share, upload and newProject in guest mode", () => {
    expect(gateReasonFor("guest", "export")).toBe("export");
    expect(gateReasonFor("guest", "share")).toBe("share");
    expect(gateReasonFor("guest", "upload")).toBe("upload");
    expect(gateReasonFor("guest", "newProject")).toBe("newProject");
  });

  it("never asks for an account in cloud mode", () => {
    expect(
      GATE_ACTIONS.map((action) => gateReasonFor("cloud", action)),
    ).toEqual(GATE_ACTIONS.map(() => null));
  });
});
