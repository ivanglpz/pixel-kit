import type { Matrix } from "../../core/matrix";
import { multiplyMatrix } from "../../core/matrix";
import {
  HANDLE_SIZE_PIXELS,
  handleAnchors,
} from "../../core/interaction/transform-handles";
import type {
  OverlayBox,
  OverlayBoxStyle,
  OverlayScene,
  OverlayStroke,
  OverlayTransformer,
} from "../../core/interaction/overlay-scene";
import type { Point, Viewport } from "../../core/types";
import type { SurfaceContext } from "../surface";

interface BoxPaint {
  readonly stroke: string;
  readonly fill: string | null;
  readonly width: number;
  readonly dash: readonly number[];
}

const PRIMARY = "#51a2ff";
const MARQUEE_FILL = "rgba(75, 172, 252, 0.1)";
const AGENT = "#a78bfa";
const AGENT_FILL = "rgba(167, 139, 250, 0.14)";
const LINE_WIDTH = 1.5;

const BOX_PAINTS: Readonly<Record<OverlayBoxStyle, BoxPaint>> = {
  selection: { stroke: PRIMARY, fill: null, width: LINE_WIDTH, dash: [] },
  "drop-target": {
    stroke: PRIMARY,
    fill: MARQUEE_FILL,
    width: 2,
    dash: [],
  },
  draft: { stroke: PRIMARY, fill: null, width: LINE_WIDTH, dash: [6, 4] },
  agent: {
    stroke: AGENT,
    fill: AGENT_FILL,
    width: LINE_WIDTH,
    dash: [],
  },
};

export function viewMatrix(viewport: Viewport, dpr: number): Matrix {
  return [
    viewport.scale.x * dpr,
    0,
    0,
    viewport.scale.y * dpr,
    viewport.position.x * dpr,
    viewport.position.y * dpr,
  ];
}

function applyMatrix(matrix: Matrix, point: Point): Point {
  const [a, b, c, d, e, f] = matrix;
  return {
    x: a * point.x + c * point.y + e,
    y: b * point.x + d * point.y + f,
  };
}

function traceCorners(ctx: SurfaceContext, corners: readonly Point[]) {
  ctx.beginPath();
  corners.forEach((corner, index) => {
    if (index === 0) ctx.moveTo(corner.x, corner.y);
    else ctx.lineTo(corner.x, corner.y);
  });
  ctx.closePath();
}

function paintCorners(
  ctx: SurfaceContext,
  corners: readonly Point[],
  paint: BoxPaint,
  dpr: number,
) {
  traceCorners(ctx, corners);
  if (paint.fill !== null) {
    ctx.fillStyle = paint.fill;
    ctx.fill();
  }
  ctx.strokeStyle = paint.stroke;
  ctx.lineWidth = paint.width * dpr;
  ctx.setLineDash(paint.dash.map((length) => length * dpr));
  ctx.stroke();
}

function drawBox(
  ctx: SurfaceContext,
  box: OverlayBox,
  view: Matrix,
  dpr: number,
) {
  const matrix = multiplyMatrix(view, box.world);
  const corners = [
    { x: 0, y: 0 },
    { x: box.width, y: 0 },
    { x: box.width, y: box.height },
    { x: 0, y: box.height },
  ].map((corner) => applyMatrix(matrix, corner));
  paintCorners(ctx, corners, BOX_PAINTS[box.style], dpr);
}

function drawStrokePath(
  ctx: SurfaceContext,
  stroke: OverlayStroke,
  view: Matrix,
) {
  if (stroke.points.length < 2) return;
  const points = stroke.points.flatMap((value, index) => {
    const y = stroke.points[index + 1];
    return index % 2 === 0 && y !== undefined
      ? [applyMatrix(view, { x: value, y })]
      : [];
  });
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  const [only] = points;
  if (points.length === 1 && only !== undefined) ctx.lineTo(only.x, only.y);
  ctx.setLineDash([]);
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.width * view[0];
  ctx.lineCap = stroke.lineCap;
  ctx.lineJoin = stroke.lineJoin;
  ctx.stroke();
}

function paintHandle(
  ctx: SurfaceContext,
  center: Point,
  axisX: Point,
  axisY: Point,
  isRound: boolean,
  dpr: number,
) {
  const half = (HANDLE_SIZE_PIXELS / 2) * dpr;
  ctx.beginPath();
  if (isRound) {
    ctx.arc(center.x, center.y, half, 0, Math.PI * 2);
  } else {
    traceCorners(ctx, [
      {
        x: center.x - (axisX.x + axisY.x) * half,
        y: center.y - (axisX.y + axisY.y) * half,
      },
      {
        x: center.x + (axisX.x - axisY.x) * half,
        y: center.y + (axisX.y - axisY.y) * half,
      },
      {
        x: center.x + (axisX.x + axisY.x) * half,
        y: center.y + (axisX.y + axisY.y) * half,
      },
      {
        x: center.x - (axisX.x - axisY.x) * half,
        y: center.y - (axisX.y - axisY.y) * half,
      },
    ]);
  }
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = PRIMARY;
  ctx.lineWidth = LINE_WIDTH * dpr;
  ctx.setLineDash([]);
  ctx.stroke();
}

function drawRotateStem(
  ctx: SurfaceContext,
  matrix: Matrix,
  origin: Point,
  target: Point,
  dpr: number,
) {
  const from = applyMatrix(matrix, origin);
  const to = applyMatrix(matrix, target);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = PRIMARY;
  ctx.lineWidth = LINE_WIDTH * dpr;
  ctx.setLineDash([]);
  ctx.stroke();
}

function drawTransformer(
  ctx: SurfaceContext,
  transformer: OverlayTransformer,
  view: Matrix,
  scale: number,
  dpr: number,
) {
  const matrix = multiplyMatrix(view, transformer.world);
  const { width, height } = transformer;
  drawBox(
    ctx,
    { style: "selection", world: transformer.world, width, height },
    view,
    dpr,
  );
  const [a, b, c, d] = matrix;
  const axisX = { x: a / Math.hypot(a, b), y: b / Math.hypot(a, b) };
  const axisY = { x: c / Math.hypot(c, d), y: d / Math.hypot(c, d) };
  const anchors = handleAnchors(width, height, transformer.canRotate, scale);
  const rotate = anchors.find((anchor) => anchor.handle === "rotate");
  if (rotate !== undefined) {
    drawRotateStem(ctx, matrix, { x: width / 2, y: 0 }, rotate, dpr);
  }
  anchors.forEach((anchor) =>
    paintHandle(
      ctx,
      applyMatrix(matrix, anchor),
      axisX,
      axisY,
      anchor.handle === "rotate",
      dpr,
    ),
  );
}

export function drawOverlay(
  ctx: SurfaceContext,
  overlay: OverlayScene,
  viewport: Viewport,
  dpr: number,
) {
  const view = viewMatrix(viewport, dpr);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  if (overlay.stroke !== null) drawStrokePath(ctx, overlay.stroke, view);
  overlay.boxes.forEach((box) => drawBox(ctx, box, view, dpr));
  if (overlay.transformer !== null) {
    drawTransformer(ctx, overlay.transformer, view, viewport.scale.x, dpr);
  }
  if (overlay.marquee === null) return;
  const { x, y, width, height } = overlay.marquee;
  const from = applyMatrix(view, { x, y });
  const to = applyMatrix(view, { x: x + width, y: y + height });
  paintCorners(
    ctx,
    [from, { x: to.x, y: from.y }, to, { x: from.x, y: to.y }],
    { stroke: PRIMARY, fill: MARQUEE_FILL, width: LINE_WIDTH, dash: [] },
    dpr,
  );
}
