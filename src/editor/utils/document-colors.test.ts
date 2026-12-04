import { describe, expect, it } from "vitest";
import { collectDocumentColors } from "./document-colors";
import { makeNode, makePage } from "../core/variables/test-fixtures";

const PAGE = makePage("one", [
  makeNode("a", null, [], { fillColor: "#FF0000", strokeWidth: 0 }),
  makeNode("b", null, [], {
    fillColor: "#ff0000",
    strokeWidth: 2,
    strokeColor: "#00ff00",
  }),
  makeNode("c", null, [], {
    fillColor: "transparent",
    strokeWidth: 0,
    strokeColor: "#0000ff",
  }),
  makeNode("d", null, [], { fillColor: "#00ff0080", strokeWidth: 0 }),
]);

describe("collectDocumentColors", () => {
  it("counts normalized fills and visible strokes, most used first", () => {
    const colors = collectDocumentColors([PAGE], 10);
    expect(colors[0]).toBe("#ff0000");
    expect(colors).toContain("#00ff00");
    expect(colors).toContain("#00ff0080");
    expect(colors).toContain("#242424");
  });

  it("skips transparent fills and strokes with no width", () => {
    const colors = collectDocumentColors([PAGE], 10);
    expect(colors).not.toContain("transparent");
    expect(colors).not.toContain("#0000ff");
  });

  it("respects the limit", () => {
    expect(collectDocumentColors([PAGE], 2)).toHaveLength(2);
  });
});
