import type { JSX } from "react";
import { IShapeTool } from "../states/tool";
import { ShapeDraw } from "./drawn.shape";
import { SHAPE_FRAME } from "./frame.shape";
import { SHAPE_ICON } from "./icon.shape";
import { ShapeImage } from "./image.shape";
import { ShapeText } from "./text.shape";
import { IShapeEvents } from "./type.shape";

export type IMapperElements = {
  [key in IShapeTool]: (item: IShapeEvents) => JSX.Element | null;
};

export const Shapes: IMapperElements = {
  FRAME: SHAPE_FRAME,
  TEXT: ShapeText,
  IMAGE: ShapeImage,
  DRAW: ShapeDraw,
  ICON: SHAPE_ICON,
};
