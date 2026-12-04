import { describe, expect, it } from "vitest";
import { formatColorLabel, parseColorInput, parseHexColor } from "./color";

describe("parseHexColor", () => {
  it("expands short digits and keeps alpha", () => {
    expect(parseHexColor("#ABC")).toBe("#aabbcc");
    expect(parseHexColor("abcd")).toBe("#aabbccdd");
    expect(parseHexColor("#11223344")).toBe("#11223344");
  });

  it("rejects bad lengths", () => {
    expect(parseHexColor("#12345")).toBeNull();
    expect(parseHexColor("#1234567")).toBeNull();
  });
});

describe("parseColorInput", () => {
  it("maps none words to transparent", () => {
    expect(parseColorInput(" None ")).toBe("transparent");
  });
});

describe("formatColorLabel", () => {
  it("shows alpha digits when present", () => {
    expect(formatColorLabel("#11223344")).toBe("11223344");
    expect(formatColorLabel("transparent")).toBe("None");
  });
});
