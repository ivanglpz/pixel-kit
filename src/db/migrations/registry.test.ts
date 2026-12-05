import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIGRATIONS } from "./registry";
import { isMigrationName, sortMigrations } from "./runner";

const DIRECTORY = __dirname;

function migrationFiles(): readonly string[] {
  return readdirSync(DIRECTORY)
    .filter(
      (file) => /^\d{12}-.+\.ts$/.test(file) && !file.endsWith(".test.ts"),
    )
    .map((file) => file.replace(/\.ts$/, ""))
    .toSorted();
}

describe("migration registry", () => {
  it("lists every migration file, each named after its file", () => {
    expect(MIGRATIONS.map((item) => item.name).toSorted()).toEqual(
      migrationFiles(),
    );
  });

  it("uses valid, unique names", () => {
    expect(MIGRATIONS.every((item) => isMigrationName(item.name))).toBe(true);
    expect(() => sortMigrations(MIGRATIONS)).not.toThrow();
  });
});
