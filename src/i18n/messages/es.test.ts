import { describe, expect, it } from "vitest";
import { en } from "./en";
import { es } from "./es";

function keyPaths(value: unknown, prefix = ""): readonly string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix === "" ? key : `${prefix}.${key}`),
  );
}

describe("es messages", () => {
  it("has the same keys as the English source", () => {
    expect(keyPaths(es).toSorted()).toEqual(keyPaths(en).toSorted());
  });
});
