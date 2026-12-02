import { afterEach, describe, expect, it, vi } from "vitest";
import { jwtSecret } from "./env";

describe("jwtSecret", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the configured secret", () => {
    vi.stubEnv("JWT_SECRET", "value-secret");
    expect(jwtSecret()).toBe("value-secret");
  });

  it("throws a clear error when the secret is missing", () => {
    vi.stubEnv("JWT_SECRET", "");
    expect(() => jwtSecret()).toThrow("JWT_SECRET");
  });
});
