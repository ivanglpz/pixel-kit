import { afterEach, describe, expect, it, vi } from "vitest";
import { jwtSecret, projectTemplateId } from "./env";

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

describe("projectTemplateId", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the configured template id", () => {
    vi.stubEnv("PROJECT_TEMPLATE", "template-id");
    expect(projectTemplateId()).toBe("template-id");
  });

  it("returns null when the template is not configured", () => {
    vi.stubEnv("PROJECT_TEMPLATE", "");
    expect(projectTemplateId()).toBeNull();
  });
});
