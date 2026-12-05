import { describe, expect, it } from "vitest";
import { parseIconSvg } from "./svg";

const PREFIX = "data:image/svg+xml;charset=utf-8,";

function dataUri(svg: string): string {
  return PREFIX + encodeURIComponent(svg);
}

const PLAIN_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>';

const PATH_MARKUP = {
  tag: "path",
  attributes: [["d", "M5 12h14"]],
  declarations: [],
  body: { kind: "empty" },
  warnings: [],
};

describe("parseIconSvg", () => {
  it("turns a plain icon into a markup tree", () => {
    const markup = parseIconSvg(dataUri(PLAIN_ICON));

    expect(markup?.tag).toBe("svg");
    expect(markup?.attributes).toContainEqual(["viewBox", "0 0 24 24"]);
    expect(markup?.body).toEqual({
      kind: "children",
      children: [PATH_MARKUP],
    });
  });

  it("refuses scripts, event handlers and unknown tags", () => {
    expect(
      parseIconSvg(dataUri("<svg><script>alert(1)</script></svg>")),
    ).toBeNull();
    expect(
      parseIconSvg(dataUri('<svg onload="alert(1)"><path d="M0 0"/></svg>')),
    ).toBeNull();
    expect(
      parseIconSvg(dataUri('<svg><foreignObject x="0"/></svg>')),
    ).toBeNull();
  });

  it("refuses sources that are not an svg data uri", () => {
    expect(parseIconSvg("https://example.com/icon.svg")).toBeNull();
    expect(parseIconSvg(`${PREFIX}%E0%A4%A`)).toBeNull();
  });

  it("refuses unbalanced markup", () => {
    expect(parseIconSvg(dataUri('<svg><path d="M0 0"></svg>'))).toBeNull();
  });
});
