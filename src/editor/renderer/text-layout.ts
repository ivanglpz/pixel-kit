import type { TextAlign, VerticalAlign } from "../core/types";

export const LINE_HEIGHT = 1.45;

export type MeasureText = (text: string) => number;

export interface TextLayoutInput {
  readonly text: string;
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
  readonly align: TextAlign;
  readonly verticalAlign: VerticalAlign;
}

export interface TextLine {
  readonly text: string;
  readonly x: number;
  readonly y: number;
}

function fitLength(
  measure: MeasureText,
  line: string,
  maxWidth: number,
  low: number,
  high: number,
): number {
  if (low >= high) return low;
  const middle = Math.ceil((low + high) / 2);
  return measure(line.slice(0, middle)) <= maxWidth
    ? fitLength(measure, line, maxWidth, middle, high)
    : fitLength(measure, line, maxWidth, low, middle - 1);
}

function breakIndex(line: string, fitted: number): number {
  const nextChar = line.charAt(fitted);
  if (nextChar === " " || nextChar === "-") return fitted;
  const head = line.slice(0, fitted);
  const wordEnd = Math.max(head.lastIndexOf(" "), head.lastIndexOf("-")) + 1;
  return wordEnd > 0 ? wordEnd : fitted;
}

function wrapLine(
  measure: MeasureText,
  line: string,
  maxWidth: number,
): readonly string[] {
  if (measure(line) <= maxWidth) return [line];
  const fitted = fitLength(measure, line, maxWidth, 1, line.length);
  const cut = breakIndex(line, fitted);
  const head = line.slice(0, cut).trimEnd();
  const rest = line.slice(cut).trimStart();
  return rest === "" ? [head] : [head, ...wrapLine(measure, rest, maxWidth)];
}

function alignX(align: TextAlign, width: number, lineWidth: number): number {
  if (align === "center") return (width - lineWidth) / 2;
  if (align === "right") return width - lineWidth;
  return 0;
}

function alignY(
  verticalAlign: VerticalAlign,
  height: number,
  blockHeight: number,
): number {
  if (verticalAlign === "middle") return (height - blockHeight) / 2;
  if (verticalAlign === "bottom") return height - blockHeight;
  return 0;
}

export function layoutText(
  measure: MeasureText,
  input: TextLayoutInput,
): readonly TextLine[] {
  const lineHeight = input.fontSize * LINE_HEIGHT;
  const maxLines = Math.max(1, Math.floor(input.height / lineHeight));
  const lines = input.text
    .split("\n")
    .flatMap((paragraph) => wrapLine(measure, paragraph, input.width))
    .slice(0, maxLines);
  const top = alignY(
    input.verticalAlign,
    input.height,
    lines.length * lineHeight,
  );

  return lines.map((text, index) => ({
    text,
    x: alignX(input.align, input.width, measure(text)),
    y: top + lineHeight * index + lineHeight / 2,
  }));
}
