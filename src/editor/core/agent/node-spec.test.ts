import { describe, expect, it } from "vitest";
import { parseNodeSpec } from "@/editor/core/agent/node-spec";
import { DEFAULT_NODE_PROPS } from "@/editor/core/factory";

describe("parseNodeSpec", () => {
  it("rejects an unknown kind", () => {
    expect(parseNodeSpec({ kind: "DRAW" }, "node")).toMatchObject({
      kind: "invalid",
      path: "node.kind",
    });
  });

  it("rejects props outside the allow list", () => {
    expect(
      parseNodeSpec({ kind: "FRAME", props: { sourceShapeId: "abc" } }, "node"),
    ).toMatchObject({ kind: "invalid", path: "node.props.sourceShapeId" });
    expect(
      parseNodeSpec({ kind: "FRAME", props: { copyX: 4 } }, "node"),
    ).toMatchObject({ kind: "invalid", path: "node.props.copyX" });
  });

  it("rejects values outside the rule range", () => {
    expect(
      parseNodeSpec({ kind: "FRAME", props: { opacity: 2 } }, "node"),
    ).toMatchObject({ kind: "invalid", path: "node.props.opacity" });
    expect(
      parseNodeSpec({ kind: "FRAME", props: { width: -1 } }, "node"),
    ).toMatchObject({ kind: "invalid", path: "node.props.width" });
  });

  it("rejects children inside a TEXT", () => {
    expect(
      parseNodeSpec(
        {
          kind: "TEXT",
          props: { text: "Hello" },
          children: [{ kind: "FRAME" }],
        },
        "node",
      ),
    ).toMatchObject({ kind: "invalid", path: "node.children" });
  });

  it("fills what is missing with the default props", () => {
    const result = parseNodeSpec(
      {
        kind: "FRAME",
        name: "Hero",
        props: { width: 320, isLayout: true },
        children: [{ kind: "TEXT", props: { text: "Title" } }],
      },
      "node",
    );
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.draft.props).toEqual({
      ...DEFAULT_NODE_PROPS,
      width: 320,
      isLayout: true,
      label: "Hero",
    });
    expect(result.draft.children[0].props.text).toBe("Title");
    expect(result.draft.children[0].props.fontSize).toBe(
      DEFAULT_NODE_PROPS.fontSize,
    );
  });

  it("rejects an IMAGE without assetId and an ICON without icon", () => {
    expect(parseNodeSpec({ kind: "IMAGE" }, "node")).toMatchObject({
      kind: "invalid",
      path: "node.image",
    });
    expect(parseNodeSpec({ kind: "IMAGE", image: {} }, "node")).toMatchObject({
      kind: "invalid",
      path: "node.image",
    });
    expect(parseNodeSpec({ kind: "ICON" }, "node")).toMatchObject({
      kind: "invalid",
      path: "node.icon",
    });
  });
});
