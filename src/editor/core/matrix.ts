export type Matrix = readonly [number, number, number, number, number, number];

export const IDENTITY_MATRIX: Matrix = [1, 0, 0, 1, 0, 0];

export function multiplyMatrix(parent: Matrix, child: Matrix): Matrix {
  const [a1, b1, c1, d1, e1, f1] = parent;
  const [a2, b2, c2, d2, e2, f2] = child;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

export function localMatrix(x: number, y: number, degrees: number): Matrix {
  const radians = (degrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return [cos, sin, -sin, cos, x, y];
}

export function invertMatrix(matrix: Matrix): Matrix | null {
  const [a, b, c, d, e, f] = matrix;
  const determinant = a * d - b * c;
  if (determinant === 0) return null;
  return [
    d / determinant,
    -b / determinant,
    -c / determinant,
    a / determinant,
    (c * f - d * e) / determinant,
    (b * e - a * f) / determinant,
  ];
}

export function transformVector(
  matrix: Matrix,
  dx: number,
  dy: number,
): { readonly x: number; readonly y: number } {
  const [a, b, c, d] = matrix;
  return { x: a * dx + c * dy, y: b * dx + d * dy };
}

export function transformPoint(
  matrix: Matrix,
  x: number,
  y: number,
): { readonly x: number; readonly y: number } {
  const [a, b, c, d, e, f] = matrix;
  return { x: a * x + c * y + e, y: b * x + d * y + f };
}

const PLACEMENT_PRECISION = 1e6;

export function roundPlacement(value: number): number {
  return Math.round(value * PLACEMENT_PRECISION) / PLACEMENT_PRECISION;
}

export interface Placement {
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
}

export function placementOf(matrix: Matrix): Placement {
  const [a, b, , , e, f] = matrix;
  return {
    x: roundPlacement(e),
    y: roundPlacement(f),
    rotation: roundPlacement((Math.atan2(b, a) * 180) / Math.PI),
  };
}
