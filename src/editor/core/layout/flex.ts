import type {
  AlignItems,
  FlexDirection,
  FlexWrap,
  JustifyContent,
  NodeProps,
} from "../types";

export interface FlexContainer {
  readonly flexDirection: FlexDirection;
  readonly justifyContent: JustifyContent;
  readonly alignItems: AlignItems;
  readonly flexWrap: FlexWrap;
  readonly gap: number;
  readonly paddingTop: number;
  readonly paddingLeft: number;
  readonly effectiveWidth: number;
  readonly effectiveHeight: number;
}

export interface FlexChild {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly fillContainerWidth: boolean;
  readonly fillContainerHeight: boolean;
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly minHeight: number;
  readonly maxHeight: number;
}

export interface FlexPlacement {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface MainLayout {
  readonly startMain: number;
  readonly spacing: number;
}

interface LineAccumulator {
  readonly lines: readonly (readonly FlexChild[])[];
  readonly current: readonly FlexChild[];
  readonly size: number;
}

interface PlacementAccumulator {
  readonly crossOffset: number;
  readonly placements: readonly FlexPlacement[];
}

interface LineCursor {
  readonly main: number;
  readonly placements: readonly FlexPlacement[];
}

export function resolveFlexContainer(props: NodeProps): FlexContainer | null {
  if (props.width === 0 || props.height === 0) return null;

  const usesUniformPadding = !props.isAllPadding;
  const paddingTop = usesUniformPadding ? props.padding : props.paddingTop;
  const paddingRight = usesUniformPadding ? props.padding : props.paddingRight;
  const paddingBottom = usesUniformPadding
    ? props.padding
    : props.paddingBottom;
  const paddingLeft = usesUniformPadding ? props.padding : props.paddingLeft;

  return {
    flexDirection: props.flexDirection,
    justifyContent: props.justifyContent,
    alignItems: props.alignItems,
    flexWrap: props.flexWrap,
    gap: props.gap,
    paddingTop,
    paddingLeft,
    effectiveWidth: props.width - paddingLeft - paddingRight,
    effectiveHeight: props.height - paddingTop - paddingBottom,
  };
}

function groupIntoLines(
  children: readonly FlexChild[],
  container: FlexContainer,
): readonly (readonly FlexChild[])[] {
  if (container.flexWrap === "nowrap") return [children];

  const isRow = container.flexDirection === "row";
  const limit = isRow ? container.effectiveWidth : container.effectiveHeight;

  const grouped = children.reduce<LineAccumulator>(
    (acc, child) => {
      const childSize = isRow ? child.width : child.height;
      const gapSize = acc.current.length > 0 ? container.gap : 0;
      const nextSize = acc.size + childSize + gapSize;

      if (nextSize > limit && acc.current.length > 0) {
        return {
          lines: [...acc.lines, acc.current],
          current: [child],
          size: childSize,
        };
      }
      return {
        lines: acc.lines,
        current: [...acc.current, child],
        size: nextSize,
      };
    },
    { lines: [], current: [], size: 0 },
  );

  return grouped.current.length > 0
    ? [...grouped.lines, grouped.current]
    : grouped.lines;
}

function getMaxCrossSize(line: readonly FlexChild[], isRow: boolean): number {
  return line.reduce(
    (max, child) => Math.max(max, isRow ? child.height : child.width),
    0,
  );
}

function calculateInitialCrossOffset(
  lines: readonly (readonly FlexChild[])[],
  container: FlexContainer,
): number {
  if (container.flexWrap !== "wrap" || lines.length <= 1) return 0;

  const isRow = container.flexDirection === "row";
  const totalCrossSize = lines.reduce(
    (total, line, index) =>
      total + (getMaxCrossSize(line, isRow) + (index > 0 ? container.gap : 0)),
    0,
  );
  const availableSpace =
    (isRow ? container.effectiveHeight : container.effectiveWidth) -
    totalCrossSize;

  switch (container.alignItems) {
    case "center":
      return availableSpace / 2;
    case "flex-end":
      return availableSpace;
    case "flex-start":
      return 0;
  }
}

function calculateCrossPosition(
  child: FlexChild,
  container: FlexContainer,
  isWrapped: boolean,
  isRow: boolean,
): number {
  const alignItems = isWrapped ? "flex-start" : container.alignItems;
  const crossContainerSize = isRow
    ? container.effectiveHeight
    : container.effectiveWidth;
  const childSize = isRow ? child.height : child.width;

  switch (alignItems) {
    case "center":
      return (crossContainerSize - childSize) / 2;
    case "flex-end":
      return crossContainerSize - childSize;
    case "flex-start":
      return 0;
  }
}

function constrain(value: number, min: number, max: number): number {
  const atLeastMin = min > 0 ? Math.max(value, min) : value;
  return max > 0 ? Math.min(atLeastMin, max) : atLeastMin;
}

interface BaseSizeOptions {
  readonly fillsContainer: boolean;
  readonly ownSize: number;
  readonly sharedSize: number;
  readonly containerSize: number;
  readonly isSharedAxis: boolean;
}

function resolveBaseSize(options: BaseSizeOptions): number {
  if (!options.fillsContainer) return options.ownSize;
  return options.isSharedAxis ? options.sharedSize : options.containerSize;
}

function calculateChildDimensions(
  child: FlexChild,
  line: readonly FlexChild[],
  container: FlexContainer,
): { readonly width: number; readonly height: number } {
  const isRow = container.flexDirection === "row";
  const sharedWidth =
    (container.effectiveWidth - container.gap * (line.length - 1)) /
    line.length;
  const sharedHeight =
    (container.effectiveHeight - container.gap * (line.length - 1)) /
    line.length;

  const baseWidth = resolveBaseSize({
    fillsContainer: child.fillContainerWidth,
    ownSize: child.width,
    sharedSize: sharedWidth,
    containerSize: container.effectiveWidth,
    isSharedAxis: isRow,
  });
  const baseHeight = resolveBaseSize({
    fillsContainer: child.fillContainerHeight,
    ownSize: child.height,
    sharedSize: sharedHeight,
    containerSize: container.effectiveHeight,
    isSharedAxis: !isRow,
  });

  const width = constrain(baseWidth, child.minWidth, child.maxWidth);
  const height = constrain(baseHeight, child.minHeight, child.maxHeight);

  return { width, height };
}

interface MainMetrics {
  readonly count: number;
  readonly mainContainerSize: number;
  readonly contentSize: number;
  readonly totalSize: number;
}

function distributeMain(
  container: FlexContainer,
  metrics: MainMetrics,
): MainLayout {
  const { count, mainContainerSize, contentSize, totalSize } = metrics;
  switch (container.justifyContent) {
    case "center":
      return {
        startMain: (mainContainerSize - totalSize) / 2,
        spacing: container.gap,
      };
    case "flex-end":
      return {
        startMain: mainContainerSize - totalSize,
        spacing: container.gap,
      };
    case "space-between":
      return {
        startMain: 0,
        spacing:
          count > 1
            ? (mainContainerSize - contentSize) / (count - 1)
            : container.gap,
      };
    case "space-around": {
      const spacing = (mainContainerSize - contentSize) / count;
      return { startMain: spacing / 2, spacing };
    }
    case "flex-start":
      return { startMain: 0, spacing: container.gap };
  }
}

function computeMainLayout(
  line: readonly FlexChild[],
  container: FlexContainer,
): MainLayout {
  const isRow = container.flexDirection === "row";
  const mainContainerSize = isRow
    ? container.effectiveWidth
    : container.effectiveHeight;

  const contentSize = line.reduce(
    (total, child) => total + (isRow ? child.width : child.height),
    0,
  );
  const totalGap = Math.max(line.length - 1, 0) * container.gap;

  return distributeMain(container, {
    count: line.length,
    mainContainerSize,
    contentSize,
    totalSize: contentSize + totalGap,
  });
}

function placeLine(
  line: readonly FlexChild[],
  container: FlexContainer,
  crossOffset: number,
  isWrapped: boolean,
): readonly FlexPlacement[] {
  const isRow = container.flexDirection === "row";
  const { startMain, spacing } = computeMainLayout(line, container);

  const cursor = line.reduce<LineCursor>(
    (acc, child) => {
      const cross = calculateCrossPosition(child, container, isWrapped, isRow);
      const { width, height } = calculateChildDimensions(
        child,
        line,
        container,
      );
      const x = isRow
        ? acc.main + container.paddingLeft
        : cross + crossOffset + container.paddingLeft;
      const y = isRow
        ? cross + crossOffset + container.paddingTop
        : acc.main + container.paddingTop;

      return {
        main: acc.main + ((isRow ? width : height) + spacing),
        placements: [...acc.placements, { id: child.id, x, y, width, height }],
      };
    },
    { main: startMain, placements: [] },
  );

  return cursor.placements;
}

export function computeFlex(
  container: FlexContainer,
  children: readonly FlexChild[],
): readonly FlexPlacement[] {
  if (children.length === 0) return [];

  const isRow = container.flexDirection === "row";
  const lines = groupIntoLines(children, container);
  const isWrapped = lines.length > 1;

  const result = lines.reduce<PlacementAccumulator>(
    (acc, line, lineIndex) => ({
      crossOffset:
        acc.crossOffset +
        (getMaxCrossSize(line, isRow) +
          (lineIndex < lines.length - 1 ? container.gap : 0)),
      placements: [
        ...acc.placements,
        ...placeLine(line, container, acc.crossOffset, isWrapped),
      ],
    }),
    {
      crossOffset: calculateInitialCrossOffset(lines, container),
      placements: [],
    },
  );

  return result.placements;
}
