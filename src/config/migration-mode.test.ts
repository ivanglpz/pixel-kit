import { describe, expect, it } from "vitest";
import { resolveMigrationMode } from "./services";

describe("resolveMigrationMode", () => {
  it("runs migrations at startup unless they are switched off", () => {
    expect(resolveMigrationMode({})).toBe("startup");
    expect(resolveMigrationMode({ MIGRATE_ON_START: "true" })).toBe("startup");
    expect(resolveMigrationMode({ MIGRATE_ON_START: "" })).toBe("startup");
  });

  it("switches off with false, 0, off or no in any case", () => {
    ["false", "0", "off", "NO", " False "].forEach((value) =>
      expect(resolveMigrationMode({ MIGRATE_ON_START: value })).toBe("off"),
    );
  });
});
