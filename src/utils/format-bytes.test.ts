import { describe, expect, it } from "vitest";
import { formatBytes } from "@/utils/format-bytes";

describe("formatBytes", () => {
  it("formats zero as bytes", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  it("formats sizes under 1 KB in bytes", () => {
    expect(formatBytes(512)).toBe("512 B");
  });

  it("formats kilobytes without decimals", () => {
    expect(formatBytes(245760)).toBe("240 KB");
  });

  it("formats megabytes with one decimal", () => {
    expect(formatBytes(1258291)).toBe("1.2 MB");
  });

  it("drops a trailing .0", () => {
    expect(formatBytes(1048576)).toBe("1 MB");
  });

  it("treats negative and non-finite values as zero", () => {
    expect(formatBytes(-10)).toBe("0 B");
    expect(formatBytes(Number.NaN)).toBe("0 B");
  });
});
