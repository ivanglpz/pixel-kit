import { describe, expect, it } from "vitest";
import { printHtml, printReact } from "./print";
import type { Markup } from "./types";

function box(overrides: Partial<Markup>): Markup {
  return {
    tag: "div",
    attributes: [],
    declarations: [],
    body: { kind: "empty" },
    warnings: [],
    ...overrides,
  };
}

const TREE = box({
  attributes: [["data-layer", "Card"]],
  declarations: [
    ["position", "relative"],
    ["width", "10px"],
  ],
  body: {
    kind: "children",
    children: [
      box({ body: { kind: "text", text: "Hi" } }),
      box({ tag: "img", attributes: [["src", "/a.png"]] }),
    ],
  },
});

describe("printHtml", () => {
  it("writes nested tags with inline styles and closes void tags", () => {
    expect(printHtml(TREE)).toBe(
      [
        '<div data-layer="Card" style="position:relative;width:10px">',
        "  <div>Hi</div>",
        '  <img src="/a.png" />',
        "</div>",
        "",
      ].join("\n"),
    );
  });

  it("escapes attribute values and text", () => {
    const html = printHtml(
      box({
        attributes: [["alt", 'a"b<c']],
        body: { kind: "text", text: "1 < 2 & 3" },
      }),
    );

    expect(html).toBe('<div alt="a&quot;b&lt;c">1 &lt; 2 &amp; 3</div>\n');
  });
});

describe("printReact", () => {
  it("wraps the tree in a component and turns styles into classes", () => {
    expect(printReact(TREE, "Card")).toBe(
      [
        "export function Card() {",
        "  return (",
        '    <div data-layer="Card" className="relative w-[10px]">',
        "      <div>",
        "        Hi",
        "      </div>",
        '      <img src="/a.png" />',
        "    </div>",
        "  );",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("uses camelCase svg attributes and self-closes empty elements", () => {
    const code = printReact(
      box({
        tag: "polyline",
        attributes: [
          ["stroke-width", "2"],
          ["data-layer", "Line"],
        ],
      }),
      "Line",
    );

    expect(code).toContain('<polyline strokeWidth="2" data-layer="Line" />');
  });
});

describe("printReact attributes", () => {
  it("writes values that are not safe in a JSX string as expressions", () => {
    const code = printReact(
      box({
        attributes: [["alt", 'say "hi"']],
        body: { kind: "text", text: "{x}" },
      }),
      "Box",
    );

    expect(code).toContain('alt={"say \\"hi\\""}');
    expect(code).toContain('{"{x}"}');
  });

  it("puts each attribute on its own line when the tag is long", () => {
    const code = printReact(
      box({
        attributes: [["src", "https://example.com/" + "a".repeat(80) + ".png"]],
        tag: "img",
      }),
      "Img",
    );

    expect(code).toContain("<img\n");
    expect(code).toContain("/>");
  });
});
