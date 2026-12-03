import { describe, expect, it } from "vitest";
import {
  pickSvglVariant,
  readSvglData,
  type SvglLogo,
} from "@/editor/icon-catalogs/providers/svgl";

const SVG = '<svg viewBox="0 0 10 10"></svg>';
const SOURCE = { repo: "pheralb/svgl", commit: "abc", notice: "notice" };

function logo(id: string, kinds: readonly string[]): Record<string, unknown> {
  return {
    id,
    title: id,
    categories: [],
    url: null,
    variants: kinds.map((kind) => ({ kind, svg: SVG })),
  };
}

function firstLogo(raw: unknown): SvglLogo {
  const data = readSvglData(raw);
  const [entry] = data?.logos ?? [];
  if (entry === undefined) throw new Error("expected a logo");
  return entry;
}

function kindsOf(value: SvglLogo): readonly string[] {
  return value.variants.map((variant) => variant.kind);
}

describe("readSvglData", () => {
  it("drops entries without a title or without variants", () => {
    const data = readSvglData({
      source: SOURCE,
      logos: [
        logo("github", ["default"]),
        { ...logo("untitled", ["default"]), title: "" },
        logo("empty", []),
        logo("unknown-kind", ["sepia"]),
      ],
    });
    expect(data?.logos.map((entry) => entry.id)).toEqual(["github"]);
  });

  it("orders variants as default, light, dark, wordmark", () => {
    const figma = firstLogo({
      source: SOURCE,
      logos: [logo("figma", ["wordmark", "dark", "light", "default"])],
    });
    expect(kindsOf(figma)).toEqual(["default", "light", "dark", "wordmark"]);
  });

  it("rejects data without a source", () => {
    expect(readSvglData({ logos: [] })).toBeNull();
  });
});

describe("pickSvglVariant", () => {
  const read = (kinds: readonly string[]) => {
    return firstLogo({ source: SOURCE, logos: [logo("x", kinds)] });
  };

  it("picks dark in the dark theme when it exists", () => {
    expect(pickSvglVariant(read(["light", "dark"]), "dark")).toBe("dark");
  });

  it("falls back to default, then light, in the dark theme", () => {
    expect(pickSvglVariant(read(["default", "light"]), "dark")).toBe("default");
    expect(pickSvglVariant(read(["light"]), "dark")).toBe("light");
  });

  it("picks light in the light theme", () => {
    expect(pickSvglVariant(read(["light", "dark"]), "light")).toBe("light");
  });
});
