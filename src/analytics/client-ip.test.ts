import { describe, expect, it } from "vitest";
import { readClientIp } from "./client-ip";

describe("readClientIp", () => {
  it("takes the first address of x-forwarded-for", () => {
    expect(readClientIp({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1" })).toBe(
      "203.0.113.7",
    );
  });

  it("falls back to x-real-ip", () => {
    expect(readClientIp({ "x-real-ip": "198.51.100.4" })).toBe("198.51.100.4");
  });

  it("returns null without forwarding headers", () => {
    expect(readClientIp({ "x-forwarded-for": "" })).toBeNull();
  });
});
