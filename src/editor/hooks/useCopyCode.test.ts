import { describe, expect, it, vi } from "vitest";
import type { CodeExport } from "../core/code-export";
import { copyCodeToClipboard } from "./useCopyCode";

const EXPORTED: CodeExport = {
  code: "<div />",
  format: "html",
  layerCount: 3,
  fonts: [],
  warnings: ["a", "b"],
  missingIds: [],
};

describe("copyCodeToClipboard", () => {
  it("writes the code and reports layers and warnings", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    const outcome = await copyCodeToClipboard(EXPORTED, writeText);

    expect(outcome).toEqual({ kind: "copied", layers: 3, warnings: 2 });
    expect(writeText).toHaveBeenCalledWith("<div />");
  });

  it("reports empty and never touches the clipboard when there is no code", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    const outcome = await copyCodeToClipboard(null, writeText);

    expect(outcome).toEqual({ kind: "empty" });
    expect(writeText).not.toHaveBeenCalled();
  });

  it("reports a clipboard failure", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));

    const outcome = await copyCodeToClipboard(EXPORTED, writeText);

    expect(outcome).toEqual({ kind: "clipboard" });
  });
});
