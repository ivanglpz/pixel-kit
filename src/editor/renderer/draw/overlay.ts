import type { Matrix } from "../../core/matrix";
import { multiplyMatrix } from "../../core/matrix";
import type {
  OverlayBox,
  OverlayBoxStyle,
  OverlayScene,
  OverlayStroke,
} from "../../core/interaction/overlay";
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
const LINE_WIDTH = 1.5;

const BOX_PAINTS: Readonly<Record<OverlayBoxStyle, BoxPaint>> = {
  selection: { stroke: PRIMARY, fill: null, width: LINE_WIDTH, dash: [] },
  "drop-target": {
    stroke: PRIMARY,
    fill: MARQUEE_FILL,
    width: 2,
    dash: [],
  },
  ghost: {
    stroke: "rgba(81, 162, 255, 0.7)",
    fill: MARQUEE_FILL,
    width: LINE_WIDTH,
    dash: [],
  },
  draft: { stroke: PRIMARY, fill: null, width: LINE_WIDTH, dash: [6, 4] },
};

function viewMatrix(viewport: Viewport, dpr: number): Matrix {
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
  const points = stroke.points.flatMap((value, index) =>
    index % 2 === 0
      ? [applyMatrix(view, { x: value, y: stroke.points[index + 1] })]
      : [],
  );
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  if (points.length === 1) ctx.lineTo(points[0].x, points[0].y);
  ctx.setLineDash([]);
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.width * view[0];
  ctx.lineCap = stroke.lineCap;
  ctx.lineJoin = stroke.lineJoin;
  ctx.stroke();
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
