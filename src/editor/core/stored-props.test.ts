import { describe, expect, it } from "vitest";
import { parseNodeProps } from "@/editor/core/schema";
import {
  compactNodeProps,
  expandNodeProps,
  STORED_NODE_DEFAULTS_V1,
} from "@/editor/core/stored-props";
import type { NodeKind, NodeProps } from "@/editor/core/types";

const FROZEN_V1 = {
  label: "Default Text",
  isComponent: false,
  sourceShapeId: null,
  x: 0,
  y: 0,
  copyX: 0,
  copyY: 0,
  offsetX: 0,
  offsetY: 0,
  offsetCopyX: 0,
  offsetCopyY: 0,
  rotation: 0,
  width: 100,
  height: 100,
  points: [],
  image: {
    src: "/placeholder.svg",
    width: 1200,
    height: 1200,
    name: "default.png",
  },
  visible: true,
  isLocked: false,
  opacity: 1,
  fillColor: "#ffffff",
  strokeColor: "#ffffff",
  strokeWidth: 0,
  lineCap: "round",
  lineJoin: "round",
  dash: 0,
  shadowColor: "#ffffff",
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  shadowOpacity: 0,
  text: "Hello World",
  fontFamily: "Roboto",
  fontSize: 24,
  fontStyle: "Roboto",
  fontWeight: "normal",
  textDecoration: "none",
  align: "left",
  verticalAlign: "top",
  isLayout: false,
  flexDirection: "row",
  justifyContent: "flex-start",
  alignItems: "flex-start",
  flexWrap: "nowrap",
  gap: 0,
  fillContainerWidth: false,
  fillContainerHeight: false,
  borderRadius: 0,
  isAllBorderRadius: false,
  borderTopLeftRadius: 0,
  borderTopRightRadius: 0,
  borderBottomRightRadius: 0,
  borderBottomLeftRadius: 0,
  minWidth: 0,
  minHeight: 0,
  maxWidth: 0,
  maxHeight: 0,
  isAllPadding: false,
  paddingTop: 0,
  paddingRight: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  padding: 0,
  bindings: [],
  component: null,
  instance: null,
};

const PROPS_BY_KIND: Readonly<Record<NodeKind, NodeProps>> = {
  FRAME: parseNodeProps({
    label: "Card",
    x: 120,
    y: -40,
    width: 360,
    height: 240,
    fillColor: "#1e1e1e",
    isLayout: true,
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    isAllPadding: true,
    padding: 24,
    shadowColor: "#000000",
    shadowBlur: 8,
    shadowOpacity: 0.25,
    bindings: [{ prop: "fillColor", variableId: "surface" }],
  }),
  TEXT: parseNodeProps({
    label: "Title",
    x: 24,
    y: 24,
    width: 200,
    height: 32,
    text: "Hola mundo",
    fontFamily: "Inter",
    fontSize: 18,
    fontWeight: "bold",
    align: "center",
    fillColor: "#fafafa",
    fillContainerWidth: true,
  }),
  IMAGE: parseNodeProps({
    label: "Photo",
    width: 640,
    height: 480,
    opacity: 0.8,
    image: {
      src: "https://res.cloudinary.com/demo/image/upload/photo.png",
      width: 640,
      height: 480,
      name: "photo.png",
    },
  }),
  ICON: parseNodeProps({
    label: "Icon",
    width: 24,
    height: 24,
    rotation: 45,
    image: {
      src: "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E",
      width: 1200,
      height: 1200,
      name: "default.png",
    },
  }),
  DRAW: parseNodeProps({
    label: "Stroke",
    points: [0, 0, 12.5, 30, 48, 4],
    strokeColor: "#ff3366",
    strokeWidth: 4,
    lineCap: "butt",
    lineJoin: "miter",
    dash: 2,
    isLocked: true,
    visible: false,
  }),
  INSTANCE: parseNodeProps({
    label: "Button",
    x: 40,
    y: 80,
    width: 120,
    height: 40,
    instance: {
      componentId: "button",
      overrides: [{ path: "label", prop: "text", value: "Enviar" }],
    },
  }),
};

const KINDS: readonly NodeKind[] = [
  "FRAME",
  "TEXT",
  "IMAGE",
  "ICON",
  "DRAW",
  "INSTANCE",
];

function throughJson(value: unknown): Readonly<Record<string, unknown>> {
  return JSON.parse(JSON.stringify(value));
}

describe("STORED_NODE_DEFAULTS_V1", () => {
  it("stays equal to its frozen literal", () => {
    expect(STORED_NODE_DEFAULTS_V1).toEqual(FROZEN_V1);
    expect(Object.isFrozen(STORED_NODE_DEFAULTS_V1)).toBe(true);
    expect(Object.isFrozen(STORED_NODE_DEFAULTS_V1.image)).toBe(true);
  });
});

describe("compactNodeProps / expandNodeProps", () => {
  it.each(KINDS)("round-trips the props of a %s exactly", (kind) => {
    const props = PROPS_BY_KIND[kind];

    expect(expandNodeProps(compactNodeProps(props))).toEqual(props);
    expect(expandNodeProps(throughJson(compactNodeProps(props)))).toEqual(
      props,
    );
  });

  it("compacts the default props to an empty object", () => {
    expect(compactNodeProps(STORED_NODE_DEFAULTS_V1)).toEqual({});
    expect(expandNodeProps({})).toEqual(STORED_NODE_DEFAULTS_V1);
  });

  it("keeps only the keys that differ from the defaults", () => {
    const props = parseNodeProps({ x: 10, fillColor: "#000000" });

    expect(compactNodeProps(props)).toEqual({ x: 10, fillColor: "#000000" });
  });

  it("omits image only when it equals the whole default and keeps it whole otherwise", () => {
    const sameImage = parseNodeProps({ image: { ...FROZEN_V1.image } });
    const otherSrc = parseNodeProps({
      image: { ...FROZEN_V1.image, src: "/photo.png" },
    });

    expect(compactNodeProps(sameImage)).toEqual({});
    expect(compactNodeProps(otherSrc)).toEqual({
      image: { ...FROZEN_V1.image, src: "/photo.png" },
    });
  });

  it("omits points and bindings only when they are empty like the default", () => {
    const empty = parseNodeProps({ points: [], bindings: [] });
    const filled = parseNodeProps({
      points: [1, 2],
      bindings: [{ prop: "gap", variableId: "space" }],
    });

    expect(compactNodeProps(empty)).toEqual({});
    expect(compactNodeProps(filled)).toEqual({
      points: [1, 2],
      bindings: [{ prop: "gap", variableId: "space" }],
    });
  });
});
