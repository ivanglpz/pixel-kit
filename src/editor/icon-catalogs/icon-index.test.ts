import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isRecord } from "@/editor/document";
import { ICON_CATALOGS } from "@/editor/icon-catalogs/catalog-lookup";
import { readIconIndex } from "@/editor/icon-catalogs/search";

const ROOT = process.cwd();
const DATA_DIR = join(ROOT, "src", "editor", "icon-catalogs", "data");

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

function iconifyPackage(prefix: string) {
  const base = join(ROOT, "node_modules", "@iconify-json", prefix);
  const manifest = readJson(join(base, "package.json"));
  const info = readJson(join(base, "info.json"));
  return {
    version:
      isRecord(manifest) && typeof manifest.version === "string"
        ? manifest.version
        : null,
    total: isRecord(info) && typeof info.total === "number" ? info.total : null,
  };
}

function svglSource() {
  const data = readJson(join(DATA_DIR, "svgl.json"));
  if (!isRecord(data) || !isRecord(data.source) || !Array.isArray(data.logos)) {
    return null;
  }
  return { commit: data.source.commit, total: data.logos.length };
}

const index = readIconIndex(readJson(join(DATA_DIR, "icon-index.json")));

function entryFor(catalogId: string) {
  return index?.catalogs.find((entry) => entry.id === catalogId) ?? null;
}

describe("icon-index.json", () => {
  it("is a valid index", () => {
    expect(index).not.toBeNull();
  });

  it.each(ICON_CATALOGS.map((catalog) => [catalog.id] as const))(
    "has an entry for %s",
    (catalogId) => {
      expect(entryFor(catalogId)).not.toBeNull();
    },
  );

  it.each(
    ICON_CATALOGS.filter(
      (catalog) => catalog.providerId === "iconify-json",
    ).map((catalog) => [catalog.id] as const),
  )("matches the installed version and total of %s", (catalogId) => {
    const entry = entryFor(catalogId);
    const installed = iconifyPackage(catalogId);
    expect(entry?.version).toBe(installed.version);
    expect(entry?.total).toBe(installed.total);
    expect(entry?.names.length).toBe(installed.total);
  });

  it("matches the vendored svgl data", () => {
    const entry = entryFor("svgl");
    const source = svglSource();
    expect(source).not.toBeNull();
    expect(entry?.version).toBe(source?.commit);
    expect(entry?.total).toBe(source?.total);
  });
});
