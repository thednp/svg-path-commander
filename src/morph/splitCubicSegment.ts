import type { CubicCoordinates } from "../types.ts";

/**
 * Split a cubic Bézier into two cubics at parameter t [0–1].
 *
 * @param x1 - Start point X
 * @param y1 - Start point Y
 * @param x2 - First control point X
 * @param y2 - First control point Y
 * @param x3 - Second control point X
 * @param y3 - Second control point Y
 * @param x4 - End point X
 * @param y4 - End point Y
 * @param t - Parameter in range [0, 1] at which to split
 * @returns Array of two cubic segments, each as [x1,y1, x2,y2, x3,y3, x4,y4]
 */
export function splitCubicSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  x4: number,
  y4: number,
  t: number,
): [CubicCoordinates, CubicCoordinates] {
  const lerp = (a: number, b: number): number => a + (b - a) * t;
  const px01 = lerp(x1, x2);
  const py01 = lerp(y1, y2);
  const px12 = lerp(x2, x3);
  const py12 = lerp(y2, y3);
  const px23 = lerp(x3, x4);
  const py23 = lerp(y3, y4);

  const cx0 = lerp(px01, px12);
  const cy0 = lerp(py01, py12);
  const cx1 = lerp(px12, px23);
  const cy1 = lerp(py12, py23);

  const px = lerp(cx0, cx1);
  const py = lerp(cy0, cy1);

  return [
    [x1, y1, px01, py01, cx0, cy0, px, py],
    [px, py, cx1, cy1, px23, py23, x4, y4],
  ];
}
