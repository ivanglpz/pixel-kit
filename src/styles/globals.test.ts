import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  fileURLToPath(new URL("./globals.css", import.meta.url)),
  "utf8",
);

describe("globals.css", () => {
  it("toma el tema de la clase .dark y no del sistema operativo", () => {
    expect(css).not.toMatch(/prefers-color-scheme/);
  });
});
