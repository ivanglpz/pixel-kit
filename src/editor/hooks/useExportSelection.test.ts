import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadBlob } from "@/editor/hooks/useExportSelection";

describe("downloadBlob", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("clicks a temporary link with the file name and revokes the url", () => {
    vi.useFakeTimers();
    const click = vi.fn();
    const remove = vi.fn();
    const setAttribute = vi.fn();
    const link = {
      setAttribute,
      click,
      remove,
    };
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("document", {
      createElement: () => link,
      body: { appendChild: vi.fn() },
    });
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:export",
      revokeObjectURL,
    });

    downloadBlob(new Blob(["png"]), "shape-1.png");

    expect(setAttribute).toHaveBeenCalledWith("download", "shape-1.png");
    expect(setAttribute).toHaveBeenCalledWith("href", "blob:export");
    expect(click).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:export");
  });
});
