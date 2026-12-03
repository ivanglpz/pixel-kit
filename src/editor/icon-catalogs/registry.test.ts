import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isRecord } from "@/editor/document";
import { ICON_CATALOGS } from "@/editor/icon-catalogs/catalog-lookup";
import {
  ALLOWED_LICENSES,
  isLicenseAllowed,
} from "@/editor/icon-catalogs/registry";

const ROOT = process.cwd();
const ICONIFY_PACKAGE = /^@iconify-json\/(.+)$/;

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

function installedLicense(prefix: string): string | null {
  const info = readJson(
    join(ROOT, "node_modules", "@iconify-json", prefix, "info.json"),
  );
  if (!isRecord(info) || !isRecord(info.license)) return null;
  return typeof info.license.spdx === "string" ? info.license.spdx : null;
}

function dependencyPrefixes(): readonly string[] {
  const manifest = readJson(join(ROOT, "package.json"));
  if (!isRecord(manifest) || !isRecord(manifest.dependencies)) return [];
  return Object.keys(manifest.dependencies).flatMap((name) => {
    const match = ICONIFY_PACKAGE.exec(name);
    const prefix = match?.[1];
    return prefix === undefined ? [] : [prefix];
  });
}

const ICONIFY_CATALOGS = ICON_CATALOGS.filter(
  (catalog) => catalog.providerId === "iconify-json",
);

describe("ICON_CATALOGS", () => {
  it("has unique ids", () => {
    const ids = ICON_CATALOGS.map((catalog) => catalog.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only declares allowed licenses", () => {
    ICON_CATALOGS.forEach((catalog) => {
      expect(isLicenseAllowed(catalog.license), catalog.id).toBe(true);
    });
  });

  it.each(ICONIFY_CATALOGS.map((catalog) => [catalog.id, catalog] as const))(
    "%s declares the license of the installed package",
    (id, catalog) => {
      const spdx = installedLicense(id);
      expect(spdx).toBe(catalog.license.spdx);
      expect(ALLOWED_LICENSES).toContain(spdx);
    },
  );

  it("has one catalog per @iconify-json dependency and vice versa", () => {
    const catalogIds = ICONIFY_CATALOGS.map((catalog) => catalog.id).toSorted();
    expect(dependencyPrefixes().toSorted()).toEqual(catalogIds);
  });
});
