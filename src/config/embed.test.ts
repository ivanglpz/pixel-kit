import { describe, expect, it } from "vitest";
import { frameAncestorsDirective } from "./embed";

describe("frameAncestorsDirective", () => {
  it("allows only the site itself when no origin is listed", () => {
    expect(frameAncestorsDirective([])).toBe("frame-ancestors 'self'");
  });

  it("adds every listed origin after self", () => {
    expect(
      frameAncestorsDirective([
        "https://chatgpt.com",
        "https://*.oaiusercontent.com",
      ]),
    ).toBe(
      "frame-ancestors 'self' https://chatgpt.com https://*.oaiusercontent.com",
    );
  });

  it("drops what is not an https host or an https wildcard host", () => {
    expect(
      frameAncestorsDirective([
        "http://chatgpt.com",
        "https://chatgpt.com/path",
        "https://",
        "chatgpt.com",
        "*",
        "https://*",
        "https://evil.com; script-src *",
        "https://a.com https://b.com",
        "https://ok.example.com",
      ]),
    ).toBe("frame-ancestors 'self' https://ok.example.com");
  });

  it("lists a repeated origin once", () => {
    expect(frameAncestorsDirective(["https://a.com", "https://a.com"])).toBe(
      "frame-ancestors 'self' https://a.com",
    );
  });
});
