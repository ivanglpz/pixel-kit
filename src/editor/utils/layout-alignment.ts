import type { AlignItems, FlexDirection, JustifyContent } from "../core/types";

const AXIS_ALIGNMENTS: readonly AlignItems[] = [
  "flex-start",
  "center",
  "flex-end",
];
const VERTICAL_NAMES = ["top", "middle", "bottom"] as const;
const HORIZONTAL_NAMES = ["left", "center", "right"] as const;

export interface AlignmentCell {
  readonly justify: JustifyContent;
  readonly align: AlignItems;
}

export interface AlignmentState {
  readonly flexDirection: FlexDirection;
  readonly justifyContent: JustifyContent | null;
  readonly alignItems: AlignItems | null;
}

function axisAt(index: number): AlignItems {
  return AXIS_ALIGNMENTS[index] ?? "flex-start";
}

export function resolveAlignmentCell(
  flexDirection: FlexDirection,
  row: number,
  col: number,
): AlignmentCell {
  const isRow = flexDirection === "row";
  return {
    justify: axisAt(isRow ? col : row),
    align: axisAt(isRow ? row : col),
  };
}

export function isAlignmentCellActive(
  state: AlignmentState,
  row: number,
  col: number,
): boolean {
  const cell = resolveAlignmentCell(state.flexDirection, row, col);
  if (state.justifyContent === "space-between") {
    return cell.align === state.alignItems;
  }
  return (
    state.justifyContent === cell.justify && state.alignItems === cell.align
  );
}

export type AlignmentCellKey =
  `${(typeof VERTICAL_NAMES)[number]}-${(typeof HORIZONTAL_NAMES)[number]}`;

export function alignmentCellKey(row: number, col: number): AlignmentCellKey {
  const vertical = VERTICAL_NAMES[row] ?? "top";
  const horizontal = HORIZONTAL_NAMES[col] ?? "left";
  return `${vertical}-${horizontal}`;
}
