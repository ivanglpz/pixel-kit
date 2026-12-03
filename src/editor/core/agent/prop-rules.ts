import { FONT_ALIASES, FONT_CATALOG } from "../fonts/font-catalog.data";
import type { CatalogFontFamily } from "../fonts/types";
import { MAX_VARIABLE_NUMBER } from "../variables/parse";
import {
  ALIGN_ITEMS,
  FLEX_DIRECTIONS,
  FLEX_WRAPS,
  FONT_WEIGHTS,
  JUSTIFY_CONTENTS,
  TEXT_ALIGNS,
  VERTICAL_ALIGNS,
  type NodeProps,
} from "../types";

const MAX_COORDINATE = 100_000;
const MAX_SIZE = 100_000;
const MAX_TEXT_LENGTH = 20_000;
const MAX_NAME_LENGTH = 200;
const MAX_FONT_FAMILY_LENGTH = 100;
const MAX_STROKE = 1_000;
const MAX_BLUR = 1_000;
const MAX_RADIUS = MAX_VARIABLE_NUMBER;
const MAX_SPACING = MAX_VARIABLE_NUMBER;
const MAX_FONT_SIZE = 2_000;

export const AGENT_PROP_KEYS = [
  "label",
  "x",
  "y",
  "width",
  "height",
  "rotation",
  "opacity",
  "visible",
  "isLocked",
  "fillColor",
  "strokeColor",
  "strokeWidth",
  "dash",
  "shadowColor",
  "shadowBlur",
  "shadowOffsetX",
  "shadowOffsetY",
  "shadowOpacity",
  "borderRadius",
  "isAllBorderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomRightRadius",
  "borderBottomLeftRadius",
  "text",
  "fontFamily",
  "fontSize",
  "fontStyle",
  "fontWeight",
  "textDecoration",
  "align",
  "verticalAlign",
  "isLayout",
  "flexDirection",
  "justifyContent",
  "alignItems",
  "flexWrap",
  "gap",
  "fillContainerWidth",
  "fillContainerHeight",
  "minWidth",
  "minHeight",
  "maxWidth",
  "maxHeight",
  "isAllPadding",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
] as const satisfies readonly (keyof NodeProps)[];

export const CATALOG_FONT_FAMILIES: readonly CatalogFontFamily[] = [
  ...FONT_CATALOG.map((entry) => entry.family),
  ...FONT_ALIASES.map((alias) => alias.family),
];

export type AgentPropKey = (typeof AGENT_PROP_KEYS)[number];

export type AgentPropValue = NodeProps[AgentPropKey];

export type AgentProps = Pick<NodeProps, AgentPropKey>;

export interface NumberRule {
  readonly kind: "number";
  readonly min: number;
  readonly max: number;
  readonly description: string;
}

export interface BooleanRule {
  readonly kind: "boolean";
  readonly description: string;
}

export type StringRule =
  | { readonly kind: "color"; readonly description: string }
  | {
      readonly kind: "text";
      readonly maxLength: number;
      readonly description: string;
    }
  | {
      readonly kind: "enum";
      readonly values: readonly string[];
      readonly description: string;
      readonly issue: string | null;
    };

export type PropRule = NumberRule | BooleanRule | StringRule;

type RuleFor<Value> = Value extends number
  ? NumberRule
  : Value extends boolean
    ? BooleanRule
    : StringRule;

export type AgentPropRules = {
  readonly [Key in AgentPropKey]: RuleFor<NodeProps[Key]>;
};

function numberRule(min: number, max: number, description: string) {
  return { kind: "number", min, max, description } as const;
}

function booleanRule(description: string) {
  return { kind: "boolean", description } as const;
}

function colorRule(description: string) {
  return { kind: "color", description } as const;
}

function textRule(maxLength: number, description: string) {
  return { kind: "text", maxLength, description } as const;
}

function enumRule(
  values: readonly string[],
  description: string,
  issue: string | null,
) {
  return { kind: "enum", values, description, issue } as const;
}

export const AGENT_PROP_RULES: AgentPropRules = {
  label: textRule(MAX_NAME_LENGTH, "Layer name shown in the layers panel"),
  x: numberRule(
    -MAX_COORDINATE,
    MAX_COORDINATE,
    "X relative to the parent (or the page for root nodes)",
  ),
  y: numberRule(
    -MAX_COORDINATE,
    MAX_COORDINATE,
    "Y relative to the parent (or the page for root nodes)",
  ),
  width: numberRule(0, MAX_SIZE, "Width in px"),
  height: numberRule(0, MAX_SIZE, "Height in px"),
  rotation: numberRule(-360, 360, "Rotation in degrees"),
  opacity: numberRule(0, 1, "Opacity from 0 to 1"),
  visible: booleanRule("Whether the layer is drawn"),
  isLocked: booleanRule("Locked layers can't be selected on the canvas"),
  fillColor: colorRule(
    "Fill color (#rrggbb, #rrggbbaa or a CSS color); on an ICON it sets the icon color unless strokeColor is given",
  ),
  strokeColor: colorRule("Border color; on an ICON, the icon color"),
  strokeWidth: numberRule(0, MAX_STROKE, "Border width in px; 0 hides it"),
  dash: numberRule(0, MAX_STROKE, "Dash length of the border; 0 is solid"),
  shadowColor: colorRule("Shadow color"),
  shadowBlur: numberRule(0, MAX_BLUR, "Shadow blur in px"),
  shadowOffsetX: numberRule(-MAX_BLUR, MAX_BLUR, "Shadow X offset in px"),
  shadowOffsetY: numberRule(-MAX_BLUR, MAX_BLUR, "Shadow Y offset in px"),
  shadowOpacity: numberRule(0, 1, "Shadow opacity; 0 hides the shadow"),
  borderRadius: numberRule(0, MAX_RADIUS, "Corner radius for all corners"),
  isAllBorderRadius: booleanRule(
    "When true, each corner uses its own radius instead of borderRadius",
  ),
  borderTopLeftRadius: numberRule(0, MAX_RADIUS, "Top-left corner radius"),
  borderTopRightRadius: numberRule(0, MAX_RADIUS, "Top-right corner radius"),
  borderBottomRightRadius: numberRule(
    0,
    MAX_RADIUS,
    "Bottom-right corner radius",
  ),
  borderBottomLeftRadius: numberRule(
    0,
    MAX_RADIUS,
    "Bottom-left corner radius",
  ),
  text: textRule(MAX_TEXT_LENGTH, "Content of a TEXT node"),
  fontFamily: enumRule(
    CATALOG_FONT_FAMILIES,
    "Font family of a TEXT node; find one with search_fonts",
    "must be a font family from the catalog; use a family from search_fonts",
  ),
  fontSize: numberRule(1, MAX_FONT_SIZE, "Font size in px"),
  fontStyle: textRule(MAX_FONT_FAMILY_LENGTH, "Font style, e.g. normal"),
  fontWeight: enumRule(FONT_WEIGHTS, "Font weight", null),
  textDecoration: enumRule(
    ["none", "underline", "line-through"],
    "Text decoration",
    null,
  ),
  align: enumRule(TEXT_ALIGNS, "Horizontal text alignment", null),
  verticalAlign: enumRule(VERTICAL_ALIGNS, "Vertical text alignment", null),
  isLayout: booleanRule(
    "Auto layout: the frame places its children by direction, gap and padding",
  ),
  flexDirection: enumRule(FLEX_DIRECTIONS, "Auto layout direction", null),
  justifyContent: enumRule(
    JUSTIFY_CONTENTS,
    "Auto layout distribution along the direction",
    null,
  ),
  alignItems: enumRule(
    ALIGN_ITEMS,
    "Auto layout alignment across the direction",
    null,
  ),
  flexWrap: enumRule(FLEX_WRAPS, "Auto layout wrapping", null),
  gap: numberRule(0, MAX_SPACING, "Space between auto layout children"),
  fillContainerWidth: booleanRule(
    "Inside an auto layout parent, stretch to the parent's width",
  ),
  fillContainerHeight: booleanRule(
    "Inside an auto layout parent, stretch to the parent's height",
  ),
  minWidth: numberRule(0, MAX_SIZE, "Minimum width; 0 means none"),
  minHeight: numberRule(0, MAX_SIZE, "Minimum height; 0 means none"),
  maxWidth: numberRule(0, MAX_SIZE, "Maximum width; 0 means none"),
  maxHeight: numberRule(0, MAX_SIZE, "Maximum height; 0 means none"),
  isAllPadding: booleanRule(
    "When true, each side uses its own padding instead of padding",
  ),
  padding: numberRule(0, MAX_SPACING, "Padding for all sides"),
  paddingTop: numberRule(0, MAX_SPACING, "Top padding"),
  paddingRight: numberRule(0, MAX_SPACING, "Right padding"),
  paddingBottom: numberRule(0, MAX_SPACING, "Bottom padding"),
  paddingLeft: numberRule(0, MAX_SPACING, "Left padding"),
};

type PickedProps<Key extends keyof AgentProps> = Pick<AgentProps, Key>;

function pickFrameProps(
  props: NodeProps,
): PickedProps<
  | "label"
  | "x"
  | "y"
  | "width"
  | "height"
  | "rotation"
  | "opacity"
  | "visible"
  | "isLocked"
> {
  return {
    label: props.label,
    x: props.x,
    y: props.y,
    width: props.width,
    height: props.height,
    rotation: props.rotation,
    opacity: props.opacity,
    visible: props.visible,
    isLocked: props.isLocked,
  };
}

function pickPaintProps(
  props: NodeProps,
): PickedProps<
  | "fillColor"
  | "strokeColor"
  | "strokeWidth"
  | "dash"
  | "shadowColor"
  | "shadowBlur"
  | "shadowOffsetX"
  | "shadowOffsetY"
  | "shadowOpacity"
> {
  return {
    fillColor: props.fillColor,
    strokeColor: props.strokeColor,
    strokeWidth: props.strokeWidth,
    dash: props.dash,
    shadowColor: props.shadowColor,
    shadowBlur: props.shadowBlur,
    shadowOffsetX: props.shadowOffsetX,
    shadowOffsetY: props.shadowOffsetY,
    shadowOpacity: props.shadowOpacity,
  };
}

function pickRadiusProps(
  props: NodeProps,
): PickedProps<
  | "borderRadius"
  | "isAllBorderRadius"
  | "borderTopLeftRadius"
  | "borderTopRightRadius"
  | "borderBottomRightRadius"
  | "borderBottomLeftRadius"
> {
  return {
    borderRadius: props.borderRadius,
    isAllBorderRadius: props.isAllBorderRadius,
    borderTopLeftRadius: props.borderTopLeftRadius,
    borderTopRightRadius: props.borderTopRightRadius,
    borderBottomRightRadius: props.borderBottomRightRadius,
    borderBottomLeftRadius: props.borderBottomLeftRadius,
  };
}

function pickTextProps(
  props: NodeProps,
): PickedProps<
  | "text"
  | "fontFamily"
  | "fontSize"
  | "fontStyle"
  | "fontWeight"
  | "textDecoration"
  | "align"
  | "verticalAlign"
> {
  return {
    text: props.text,
    fontFamily: props.fontFamily,
    fontSize: props.fontSize,
    fontStyle: props.fontStyle,
    fontWeight: props.fontWeight,
    textDecoration: props.textDecoration,
    align: props.align,
    verticalAlign: props.verticalAlign,
  };
}

function pickLayoutProps(
  props: NodeProps,
): PickedProps<
  | "isLayout"
  | "flexDirection"
  | "justifyContent"
  | "alignItems"
  | "flexWrap"
  | "gap"
  | "fillContainerWidth"
  | "fillContainerHeight"
> {
  return {
    isLayout: props.isLayout,
    flexDirection: props.flexDirection,
    justifyContent: props.justifyContent,
    alignItems: props.alignItems,
    flexWrap: props.flexWrap,
    gap: props.gap,
    fillContainerWidth: props.fillContainerWidth,
    fillContainerHeight: props.fillContainerHeight,
  };
}

function pickSpacingProps(
  props: NodeProps,
): PickedProps<
  | "minWidth"
  | "minHeight"
  | "maxWidth"
  | "maxHeight"
  | "isAllPadding"
  | "padding"
  | "paddingTop"
  | "paddingRight"
  | "paddingBottom"
  | "paddingLeft"
> {
  return {
    minWidth: props.minWidth,
    minHeight: props.minHeight,
    maxWidth: props.maxWidth,
    maxHeight: props.maxHeight,
    isAllPadding: props.isAllPadding,
    padding: props.padding,
    paddingTop: props.paddingTop,
    paddingRight: props.paddingRight,
    paddingBottom: props.paddingBottom,
    paddingLeft: props.paddingLeft,
  };
}

export function pickAgentProps(props: NodeProps): AgentProps {
  return {
    ...pickFrameProps(props),
    ...pickPaintProps(props),
    ...pickRadiusProps(props),
    ...pickTextProps(props),
    ...pickLayoutProps(props),
    ...pickSpacingProps(props),
  } satisfies AgentProps;
}
