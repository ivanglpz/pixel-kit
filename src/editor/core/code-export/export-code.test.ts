import { describe, expect, it } from "vitest";
import {
  canvasPage,
  documentOf,
  node,
  pageOf,
} from "@/editor/core/components/test-fixtures";
import { freshComponentIndex } from "@/editor/core/components/index-components";
import type { StoredNode } from "@/editor/core/document";
import { buildScene } from "@/editor/core/scene";
import { exportCode, type CodeExportOptions } from "./index";

const PAGE_ID = "page";
const ICON_PREFIX = "data:image/svg+xml;charset=utf-8,";
const PLAIN_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>';

function sceneOf(nodes: readonly StoredNode[]) {
  const doc = documentOf([canvasPage(PAGE_ID, nodes)]);
  return buildScene(pageOf(doc, PAGE_ID), null, freshComponentIndex(doc));
}

function run(
  nodes: readonly StoredNode[],
  options: Partial<CodeExportOptions> = {},
) {
  return exportCode(sceneOf(nodes), {
    format: "html",
    rootIds: null,
    componentName: "Design",
    ...options,
  });
}

const CARD: readonly StoredNode[] = [
  node("card", null, ["title"], {
    width: 200,
    height: 100,
    fillColor: "#112233",
    borderRadius: 8,
  }),
  node(
    "title",
    "card",
    [],
    { text: "hello", x: 10, y: 20, width: 100, height: 30, fontSize: 16 },
    "TEXT",
  ),
];

describe("exportCode: a single frame with text", () => {
  it("writes HTML with inline styles, root in flow and child absolute", () => {
    const result = run(CARD, { rootIds: ["card"] });

    expect(result?.code).toContain(
      '<div data-layer="card" style="position:relative;width:200px;height:100px;background-color:#112233;border-radius:8px">',
    );
    expect(result?.code).toContain("position:absolute;left:10px;top:20px");
    expect(result?.code).toContain(">hello</div>");
    expect(result?.layerCount).toBe(2);
  });

  it("writes a React component with Tailwind classes", () => {
    const result = run(CARD, { rootIds: ["card"], format: "react" });

    expect(result?.code).toContain("export function Design() {");
    expect(result?.code).toContain('data-layer="card"');
    expect(result?.code).toContain("relative w-[200px] h-[100px] bg-[#112233]");
    expect(result?.code).toContain("rounded-[8px]");
    expect(result?.code).toContain("absolute left-[10px] top-[20px]");
    expect(result?.code).not.toContain("style=");
  });

  it("uses a valid component name and falls back to Design", () => {
    const named = run(CARD, {
      rootIds: ["card"],
      format: "react",
      componentName: "Hero",
    });
    const invalid = run(CARD, {
      rootIds: ["card"],
      format: "react",
      componentName: "a();b",
    });

    expect(named?.code).toContain("export function Hero() {");
    expect(invalid?.code).toContain("export function Design() {");
  });
});

describe("exportCode: roots", () => {
  it("drops a selected layer whose parent is also selected", () => {
    const result = run(CARD, { rootIds: ["card", "title"] });

    expect(result?.layerCount).toBe(2);
    expect(result?.code.match(/data-layer="title"/g)).toHaveLength(1);
  });

  it("returns null when none of the ids exist", () => {
    expect(run(CARD, { rootIds: ["missing"] })).toBeNull();
    expect(run([])).toBeNull();
  });

  it("wraps the page with its color and positions roots by their offset", () => {
    const result = run([
      node("a", null, [], { x: 100, y: 50, width: 50, height: 40 }),
      node("b", null, [], { x: 200, y: 150, width: 30, height: 30 }),
    ]);

    expect(result?.code).toContain(
      'data-layer="Page" style="position:relative;width:130px;height:130px;background-color:#242424"',
    );
    expect(result?.code).toContain("position:absolute;left:0;top:0");
    expect(result?.code).toContain("position:absolute;left:100px;top:100px");
  });

  it("wraps several selected roots without the page color", () => {
    const result = run(
      [
        node("a", null, [], { x: 0, y: 0, width: 10, height: 10 }),
        node("b", null, [], { x: 20, y: 0, width: 10, height: 10 }),
      ],
      { rootIds: ["a", "b"] },
    );

    expect(result?.code).toContain('data-layer="Selection"');
    expect(result?.code).toContain("position:relative;width:30px;height:10px");
    expect(result?.code).not.toContain("#242424");
  });
});

describe("exportCode: styles", () => {
  it("writes rotation about the top-left corner", () => {
    const nodes = [node("r", null, [], { rotation: 45 })];

    expect(run(nodes, { rootIds: ["r"] })?.code).toContain(
      "transform-origin:top left;transform:rotate(45deg)",
    );
    expect(run(nodes, { rootIds: ["r"], format: "react" })?.code).toContain(
      "origin-top-left rotate-[45deg]",
    );
  });

  it("writes opacity only below one, plus border and shadow", () => {
    const result = run(
      [
        node("s", null, [], {
          opacity: 0.5,
          strokeWidth: 2,
          strokeColor: "#ff0000",
          shadowColor: "#000000",
          shadowOpacity: 1,
          shadowBlur: 4,
          shadowOffsetY: 2,
        }),
      ],
      { rootIds: ["s"] },
    );

    expect(result?.code).toContain("opacity:0.5");
    expect(result?.code).toContain(
      "box-sizing:border-box;border-width:2px;border-style:solid;border-color:#ff0000",
    );
    expect(result?.code).toContain("box-shadow:0 2px 4px");
  });

  it("drops colors that are not plain colors", () => {
    const result = run(
      [node("x", null, [], { fillColor: "red;background:url(https://evil)" })],
      { rootIds: ["x"] },
    );

    expect(result?.code).not.toContain("url(");
    expect(result?.code).not.toContain("background-color");
  });
});

describe("exportCode: text", () => {
  const TEXT = (text: string, fontFamily = "Inter") =>
    node("t", null, [], { text, fontFamily, fontSize: 18 }, "TEXT");

  it("escapes markup in HTML", () => {
    const result = run([TEXT('<b>&"x"')], { rootIds: ["t"] });

    expect(result?.code).toContain("&lt;b&gt;&amp;&quot;x&quot;</div>");
  });

  it("keeps special text as a JS string in React", () => {
    const result = run([TEXT("a {b} <c>\nline")], {
      rootIds: ["t"],
      format: "react",
    });

    expect(result?.code).toContain('{"a {b} <c>\\nline"}');
    expect(result?.code).toContain("whitespace-pre-wrap");
  });

  it("lists each font once with its weights", () => {
    const result = run(
      [
        TEXT("one"),
        node(
          "u",
          null,
          [],
          { text: "two", fontFamily: "Inter", fontWeight: "bold" },
          "TEXT",
        ),
      ],
      { rootIds: ["t", "u"] },
    );

    expect(result?.fonts).toHaveLength(1);
    expect(result?.fonts[0]?.family).toBe("Inter");
    expect(result?.fonts[0]?.weights.length).toBeGreaterThanOrEqual(1);
  });

  it("strips characters that break out of the font family", () => {
    const result = run([TEXT("x", 'Evil";}')], { rootIds: ["t"] });

    expect(result?.code).toContain("font-family:'Evil', sans-serif");
  });
});

describe("exportCode: images", () => {
  const IMAGE = (src: string) =>
    node(
      "photo",
      null,
      [],
      { image: { src, width: 10, height: 10, name: "p.png" } },
      "IMAGE",
    );

  it("writes an img with object-fit cover", () => {
    const result = run([IMAGE("https://example.com/a.png")], {
      rootIds: ["photo"],
    });

    expect(result?.code).toContain(
      'data-layer="photo" src="https://example.com/a.png" alt="photo"',
    );
    expect(result?.code).toContain("object-fit:cover");
    expect(result?.warnings).toEqual([]);
  });

  it("exports an image without source as a gray box and warns", () => {
    const result = run([IMAGE("")], { rootIds: ["photo"] });

    expect(result?.code).not.toContain("<img");
    expect(result?.code).toContain("background-color:#d4d4d8");
    expect(result?.warnings).toHaveLength(1);
  });
});

describe("exportCode: icons", () => {
  const ICON = (svg: string) =>
    node(
      "icon",
      null,
      [],
      {
        strokeColor: "#ff0000",
        strokeWidth: 2,
        image: { src: svg, width: 24, height: 24, name: "i.svg" },
      },
      "ICON",
    );

  it("inlines a plain svg icon with its color", () => {
    const result = run([ICON(ICON_PREFIX + encodeURIComponent(PLAIN_ICON))], {
      rootIds: ["icon"],
    });

    expect(result?.code).toContain('<svg data-layer="icon"');
    expect(result?.code).toContain('stroke="#ff0000"');
    expect(result?.code).toContain('<path d="M5 12h14" />');
    expect(result?.code).not.toContain("<img");
  });

  it("falls back to an img for svg that is not on the whitelist", () => {
    const evil =
      ICON_PREFIX + encodeURIComponent("<svg><script>x</script></svg>");
    const result = run([ICON(evil)], { rootIds: ["icon"] });

    expect(result?.code).toContain("<img");
    expect(result?.code).not.toContain("<script");
    expect(result?.warnings).toHaveLength(1);
  });
});

describe("exportCode: drawings", () => {
  it("writes a drawing as a polyline", () => {
    const result = run(
      [
        node(
          "line",
          null,
          [],
          {
            points: [0, 0, 10, 10, 20, 0],
            strokeColor: "#00ff00",
            strokeWidth: 2,
          },
          "DRAW",
        ),
      ],
      { rootIds: ["line"] },
    );

    expect(result?.code).toContain('points="0,0 10,10 20,0"');
    expect(result?.code).toContain('stroke="#00ff00"');
    expect(result?.code).toContain("<polyline");
  });
});
