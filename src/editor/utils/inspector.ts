import {
  NODE_KINDS,
  type NodeKind,
  type NodeProps,
  type Tool,
} from "../core/types";

export type InspectorMode = "page" | "draw" | "selection";

export type FillSource = "color" | "icon" | "image";

export interface InspectorSections {
  readonly layout: boolean;
  readonly typography: boolean;
  readonly stroke: boolean;
  readonly strokeDash: boolean;
  readonly fill: FillSource;
}

export const STROKE_STYLES = ["round", "pen", "flat"] as const;
export type StrokeStyle = (typeof STROKE_STYLES)[number];

type StrokeCaps = Pick<NodeProps, "lineJoin" | "lineCap">;

const STROKE_STYLE_CAPS: Readonly<Record<StrokeStyle, StrokeCaps>> = {
  round: { lineJoin: "round", lineCap: "round" },
  pen: { lineJoin: "miter", lineCap: "round" },
  flat: { lineJoin: "miter", lineCap: "butt" },
};

const RADIUS_KINDS: readonly NodeKind[] = ["FRAME", "IMAGE"];
const DASH_KINDS: readonly NodeKind[] = ["FRAME", "IMAGE", "DRAW"];

function isNodeKind(value: string): value is NodeKind {
  return NODE_KINDS.some((kind) => kind === value);
}

function areAllOfKind(
  kinds: readonly NodeKind[],
  allowed: readonly NodeKind[],
): boolean {
  return kinds.length > 0 && kinds.every((kind) => allowed.includes(kind));
}

function resolveFillSource(kinds: readonly NodeKind[]): FillSource {
  if (areAllOfKind(kinds, ["ICON"])) return "icon";
  if (areAllOfKind(kinds, ["IMAGE"])) return "image";
  return "color";
}

export function splitKindsKey(kindsKey: string): readonly NodeKind[] {
  return kindsKey.split(",").filter(isNodeKind);
}

export function hasCornerRadius(kinds: readonly NodeKind[]): boolean {
  return areAllOfKind(kinds, RADIUS_KINDS);
}

export function resolveInspectorMode(
  tool: Tool,
  selectedCount: number,
): InspectorMode {
  if (tool === "DRAW") return "draw";
  return selectedCount > 0 ? "selection" : "page";
}

export function inspectorSectionsFor(
  kinds: readonly NodeKind[],
): InspectorSections {
  return {
    layout: areAllOfKind(kinds, ["FRAME"]),
    typography: areAllOfKind(kinds, ["TEXT"]),
    stroke: kinds.length > 0 && !kinds.includes("TEXT"),
    strokeDash: areAllOfKind(kinds, DASH_KINDS),
    fill: resolveFillSource(kinds),
  };
}

export function strokeStyleOf(
  lineJoin: StrokeCaps["lineJoin"],
  lineCap: StrokeCaps["lineCap"],
): StrokeStyle | null {
  return (
    STROKE_STYLES.find((style) => {
      const caps = STROKE_STYLE_CAPS[style];
      return caps.lineJoin === lineJoin && caps.lineCap === lineCap;
    }) ?? null
  );
}

export function strokeCapsOf(style: StrokeStyle): StrokeCaps {
  return STROKE_STYLE_CAPS[style];
}
